// Optional UI tests. The tutor is stubbed so these never spend API credits.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {readerServer} from '../server.mjs';
import {gameId,scenarios} from '../public/games/rl-scenarios.mjs';
import {demoMessage} from '../public/assets/availability.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const server=readerServer().listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
try {
  const context=await browser.newContext({viewport:{width:1344,height:895},permissions:['clipboard-read','clipboard-write']});
  const page=await context.newPage();
  const errors=[],sent=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  let down=false;
  await page.route('**/api/tutor',async route=>{
    const req=route.request();
    if(req.method()==='GET') return route.fulfill({json:{available:true}});
    const body=req.postDataJSON();
    sent.push(body);
    if(down) return route.fulfill({status:503,json:{error:demoMessage}});
    const reply=body.context.kind==='definition'?
      'The posterior is your revised distribution over plausible models after accounting for the outcomes you have seen.':
      'Each arm has its own success probability. With independent priors, a success on arm 1 adds one to its first shape. Its predicted success rate rises from 50% to about 67%. Arm 2 stays at 50%.';
    await route.fulfill({json:{reply}});
  });
  async function shot(name) {
    if(process.env.SCREENSHOTS==='1') await page.screenshot({path:'docs/'+name+'.png',animations:'disabled'});
  }
  const open=async(index,mode)=>{
    const s=scenarios[index];
    await page.goto(origin+'/#'+gameId+'/'+s.scenarioId,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-eq="'+s.equations[0].id+'"]',{state:'attached'});
    assert.equal(await page.inputValue('#roundSelect'),s.scenarioId);
    if(mode) await page.click('#'+mode);
  };
  // Use the actual gestures and the same dropdown a reader uses outside the tour.
  await open(0);
  await page.waitForSelector('#tourHighlight[open]');
  const glyph=i=>page.locator('#tourExample [data-index="'+i+'"]');
  const center=async locator=>{
    const {x,y,width,height}=await locator.boundingBox();
    return [x+width/2,y+height/2];
  };
  await glyph(0).click();
  assert.equal(await page.locator('#tourExample [aria-pressed="true"]').count(),2);
  await page.mouse.move(...await center(glyph(0)));
  await page.mouse.down();
  await page.mouse.move(...await center(glyph(2)),{steps:8});
  await page.mouse.up();
  assert.equal(await page.locator('#tourExample .origin').count(),3);
  assert.match(await page.innerText('#tourFeedback'),/x \+ y/);
  await shot('tour');
  await page.click('#tourNext');
  assert.ok(await page.isVisible('#tourScenarios'));
  assert.equal(await page.evaluate(()=>document.activeElement.id),'roundSelect');
  await page.click('#tourBack');
  await page.click('#tourNext');
  await page.selectOption('#roundSelect',scenarios[5].scenarioId);
  await page.waitForSelector('[data-eq="'+scenarios[5].equations[0].id+'"]',{state:'attached'});
  assert.equal(await page.inputValue('#roundSelect'),scenarios[5].scenarioId);
  assert.ok(await page.isHidden('#tourScenarios'));
  assert.ok(await page.isHidden('#tourHighlight'));
  await page.click('#tourStart');
  await page.click('#tourSkip');
  await page.reload({waitUntil:'networkidle'});
  assert.ok(await page.isHidden('#tourHighlight'));
  await page.click('#tourStart');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#tourHighlight'));
  assert.equal(sent.length,0);
  // A real lesson drag still asks the tutor, even after a practice drag.
  const terms=page.locator('#equations math').first().locator('[data-symbol]');
  await page.mouse.move(...await center(terms.nth(0)));
  await page.mouse.down();
  await page.mouse.move(...await center(terms.nth(2)),{steps:8});
  await page.mouse.up();
  await page.waitForSelector('[data-add-note=selection]:visible');
  assert.equal(sent.at(-1).context.kind,'selection');
  assert.equal(sent.at(-1).context.selection.keys.length,3);
  for(let i=0;i<scenarios.length;i++) {
    await open(i,'abstract');
    assert.equal(await page.locator('#roundSelect option').count(),9);
    assert.equal(await page.locator('nav a').count(),1);
    assert.equal(await page.locator('#equations article').count(),scenarios[i].equations.length);
    await page.click('#concrete');
    assert.ok(await page.locator('#worked math').count());
    assert.ok(await page.isHidden('#symbolic'));
  }
  await open(5,'concrete');
  await page.click('.landmark-link[data-alias=goal]');
  assert.equal(await page.getAttribute('#read-goal','aria-pressed'),'true');
  assert.equal(await page.getAttribute('p [data-key=goal]','aria-pressed'),'true');
  await page.locator('p [data-key=state]').first().click();
  assert.equal(await page.getAttribute('.landmark-link[data-alias=state]','aria-pressed'),'true');
  await page.click('#read-goal');
  await page.locator('#board').evaluate(n=>n.scrollTop=0);
  await shot('linked-trail');
  await open(7,'concrete');
  await page.click('[data-pick=recipePans]');
  assert.equal(await page.textContent('.bandit-scores [data-alias=chosen]'),'11.2%');
  await shot('context');
  await open(8,'abstract');
  await page.locator('[data-eq="bs-state"] .math-term').first().click();
  await page.locator('#board').evaluate(n=>n.scrollTop=0);
  await shot('equations');
  await page.click('#defineToggle');
  await page.locator('[data-eq="bs-state"] .math-term').nth(1).evaluate(n=>n.scrollIntoView({block:'center'}));
  const box=await page.locator('[data-eq="bs-state"] .math-term').nth(1).boundingBox();
  await page.mouse.click(box.x+14,box.y+box.height/2);
  await page.waitForSelector('[data-add-note=definition]:visible');
  assert.equal(sent.at(-1).context.kind,'definition');
  assert.equal(sent.at(-1).context.term,'posterior');
  await page.locator('#board').evaluate(n=>n.scrollTop=0);
  await shot('dictionary');
  await page.click('#defineToggle');
  // Follow the actual README link with Abstract saved for this scenario.
  const readme=await readFile(new URL('../README.md',import.meta.url),'utf8');
  const experiment=new URL(readme.match(/Run an experiment\..*?\]\((https:[^)]+)\)/)[1]);
  assert.equal(experiment.hash,'#'+gameId+'/belief-state-mdps/concrete');
  await page.goto(origin+'/'+experiment.hash);
  await page.waitForSelector('[data-observe="11"]');
  assert.equal(await page.getAttribute('#concrete','aria-pressed'),'true');
  await page.click('#abstract');
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await page.getAttribute('#abstract','aria-pressed'),'true');
  assert.ok(await page.isHidden('#tourHighlight'));
  // A new tab shares the saved lesson, but should still offer both steps.
  const returning=await context.newPage();
  returning.setDefaultTimeout(5000);
  await returning.goto(origin+'/'+experiment.hash);
  await returning.waitForSelector('#tourHighlight[open]');
  await returning.click('#tourNext');
  assert.ok(await returning.isVisible('#tourScenarios'));
  await returning.click('#tourDone');
  assert.equal(await returning.inputValue('#roundSelect'),'belief-state-mdps');
  assert.ok(await returning.isVisible('[data-observe="11"]'));
  await returning.close();
  await page.goto('about:blank');
  await page.goto(origin+'/'+experiment.hash);
  await page.click('[data-observe="11"]');
  await page.click('.belief-card [data-alias="mean-1"]');
  await page.fill('#question','Why did only the blue curve change?');
  await page.click('#sol');
  await page.waitForSelector('[data-add-note=reply]:visible');
  assert.equal(sent.at(-1).context.source.id,'murphy-2025-126');
  await page.locator('#inspector').evaluate(n=>n.scrollTop=n.scrollHeight);
  await shot('tutor');
  await page.click('[data-add-note=reply]');
  await page.waitForSelector('.note-preview:visible');
  assert.match(await page.innerText('#notesPanel'),/Why did only the blue curve change/);
  await page.locator('#inspector').evaluate(n=>n.scrollTop=n.scrollHeight);
  await shot('notes');
  await page.reload({waitUntil:'networkidle'});
  assert.match(await page.innerText('#notesPanel'),/independent priors/);
  await open(6,'concrete');
  assert.ok(!(await page.textContent('#notesPanel')).includes('independent priors'));
  await page.click('[data-play=test]');
  await shot('wind');
  down=true;
  await page.fill('#question','Can you explain this?');
  await page.click('#astra');
  await page.waitForFunction(()=>document.querySelector('#reply').textContent.includes('unavailable'));
  assert.equal(await page.textContent('#reply'),demoMessage);
  await page.click('[data-play=bridge]');
  assert.match(await page.innerText('.wind-status'),/Bridge taken/);
  await page.setViewportSize({width:375,height:812});
  await page.click('#tourStart');
  await page.click('#tourNext');
  const tip=await page.locator('#tourScenarios').boundingBox();
  assert.ok(tip.x>=0 && tip.x+tip.width<=375);
  await page.click('#tourDone');
  assert.ok(await page.isHidden('#tourScenarios'));
  for(let i=0;i<scenarios.length;i++) {
    await open(i);
    for(const mode of ['abstract','concrete']) {
      await page.click('#'+mode);
      await page.waitForFunction(()=>document.body.scrollWidth<=innerWidth+1);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Quick tour, all nine scenarios, mobile layouts, semantic links, notes, tutor, dictionary and demo fallback passed.');
} finally {
  await browser.close();
  server.close();
}
