import assert from 'node:assert/strict';

// Dispatch real touch contacts. Mouse events at a phone viewport miss touch
// target adjustment, scrolling, pointer cancellation and suppressed clicks.
export async function checkMobile(browser,origin) {
  const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  const client=await page.context().newCDPSession(page);
  const requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4000);
  await page.route('**/api/tutor',route=>{
    if (route.request().method()==='GET') return route.fulfill({json:{available:true}});
    requests.push(route.request().postDataJSON().context.selection);
    return route.fulfill({json:{reply:'The selected expression was received.'}});
  });
  const tour=i=>page.locator('#tourExample [data-index="'+i+'"]');
  const first=i=>page.locator('#equations math').first().locator('[data-symbol]').nth(i);
  const point=async (locator,dy=0)=>{
    const b=await locator.boundingBox();
    return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2+dy)};
  };
  async function drag(from,to,endOffset=0,startOffset=0,cancel=false) {
    const [a,b]=await Promise.all([point(from,startOffset),point(to,endOffset)]);
    for (let i=0;i<=6;i++) {
      const x=a.x+(b.x-a.x)*i/6,y=a.y+(b.y-a.y)*i/6;
      await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
        touchPoints:[{x,y,radiusX:6,radiusY:6}]});
    }
    await client.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
  }
  async function selection(from,to,indices,endOffset=0,startOffset=0) {
    const n=requests.length;
    await drag(from,to,endOffset,startOffset);
    await page.waitForFunction(()=>document.querySelectorAll('#tourFeedback[aria-busy=true],#meaning[aria-busy=true]').length===0);
    assert.equal(requests.length,n+1,'One tutor request per completed drag');
    const [{from:left,to:right}]=requests[n].chunks;
    assert.deepEqual([left,right],indices,'The selected range should include both endpoints');
  }
  try {
    await page.goto(origin);
    await tour(7).tap();
    assert.match(await page.innerText('#tourMeaning'),/weighted average/);
    await page.tap('#tourNext');
    await selection(tour(7),tour(13),[7,13],-26);
    assert.equal(requests.at(-1).latex,String.raw`\mathbb{E}[G_t\mid\pi]`);
    await selection(tour(13),tour(10),[10,13]);
    await page.tap('#tourNext');
    await page.waitForSelector('#tourScenarios');
    await page.tap('#tourDone');
    await selection(first(0),first(5),[0,5],-17);
    assert.equal(requests.at(-1).latex,String.raw`V_\pi(s_0)`);
    await selection(first(9),first(12),[9,12],-6,-6);
    await selection(first(5),first(0),[0,5],12);
    const count=requests.length;
    await drag(first(1),first(7),0,0,true);
    assert.equal(requests.length,count);
    assert.equal(await page.innerText('#meaning'),'The selected expression was received.');
    assert.equal(await page.locator('#equations math').first().locator('.origin').count(),6);
    await first(6).tap();
    assert.equal(await first(6).evaluate(n=>n.classList.contains('origin')),true);
    assert.equal(requests.length,count);
    await page.tap('#mobileSelection');
    await page.waitForFunction(()=>document.querySelector('#meaning').getBoundingClientRect().top<innerHeight);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
