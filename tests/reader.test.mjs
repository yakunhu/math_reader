import assert from 'node:assert/strict';
import {test} from 'node:test';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {readerServer} from '../server.mjs';
import {gameId,scenarios} from '../public/games/rl-scenarios.mjs';
import {parseLatex} from '../public/assets/math-analyzer.mjs';
import {demoMessage} from '../public/assets/availability.mjs';

test('nine standalone scenarios with local calculations and public references',()=>{
  assert.equal(scenarios.length,9);
  for(const s of scenarios){
    assert.ok(s.source.url.startsWith('https://arxiv.org/pdf/2412.05265v5#page='));
    assert.ok(s.equations.length && s.reference && s.example);
    for(const eq of s.equations) assert.ok(parseLatex(eq.latex).tokens.length);
    const values={...s.defaults};
    s.createEpisode?.(values);
    assert.ok(s.evaluate(values));
    for(const row of s.workedLines(values)){
      assert.equal(row.roles.length,parseLatex(row.latex).tokens.length);
    }
  }
  const a=scenarios.at(-2),b=scenarios.at(-1);
  assert.equal(a.evaluate({...a.defaults,recipe:'Pans'}).chosen,.112);
  assert.deepEqual(b.evaluate({...b.defaults,trials:['11','11','20']}).arms.map(a=>a.mean),[.75,.4]);
});

test('public skill includes its template, recipes and portable front matter',async()=>{
  const doc=await readFile('skills/games/SKILL.md','utf8');
  assert.match(doc,/^---\r?\nname: games\r?\ndescription: [^\r\n]{1,1024}\r?\n---/);
  assert.ok(doc.includes('### Math Analyzer'));
  assert.ok((await readFile('skills/games/assets/arcade-shell.html','utf8')).includes('scenario-title'));
  assert.ok((await readFile('skills/games/references/recipes.md','utf8')).includes('## Math Analyzer'));
});

test('server isolates files, limits public requests and handles exhausted or unavailable AI without leaking details',async t=>{
  const server=readerServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port;
  const real=globalThis.fetch;
  let mode='ok',sent;
  process.env.VERCEL='1';
  delete process.env.OPENAI_API_KEY;
  delete process.env.ChatGPT_API_Key;
  delete process.env.MATH_READER_AI;
  let authorization;
  t.mock.method(globalThis,'fetch',async (endpoint,options)=>{
    assert.equal(endpoint,'https://api.openai.com/v1/responses');
    authorization=options.headers.Authorization;
    sent=JSON.parse(options.body);
    if(mode==='timeout') throw new DOMException('timeout','TimeoutError');
    if(mode==='quota') return Response.json({error:{code:'insufficient_quota',message:'private provider message'}},{status:429});
    if(mode==='empty')return Response.json({status:'completed',output:[]});
    return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'A brief reply.'}]}]});
  });
  const body={game:gameId,scenario:scenarios.at(-1).scenarioId,model:'sol',question:'Why update one arm?',context:{mode:'concrete'}};
  const post=(data=body,origin=url)=>real(url+'/api/tutor',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
  for(const path of ['/.env','/.env.local','/.git/config','/skills/games/SKILL.md','/api/tutor.js','/server.mjs','/api/scenario-notes','/api/open-source'])
    assert.equal((await real(url+path)).status,404,path);
  assert.ok((await real(url)).ok);
  assert.deepEqual(await (await real(url+'/api/tutor')).json(),{available:false});
  assert.equal((await post(body,'https://elsewhere.test')).status,403);
  assert.equal((await post({...body,model:'arbitrary'})).status,400);
  assert.equal((await post({...body,question:'x'.repeat(60000)})).status,400);
  assert.deepEqual(await (await post()).json(),{error:demoMessage});
  process.env.ChatGPT_API_Key=' test-legacy ';
  assert.deepEqual(await (await real(url+'/api/tutor')).json(),{available:true});
  assert.deepEqual(await (await post()).json(),{reply:'A brief reply.'});
  assert.equal(authorization,'Bearer test-legacy');
  process.env.OPENAI_API_KEY='test-placeholder';
  assert.deepEqual(await (await post()).json(),{reply:'A brief reply.'});
  assert.equal(authorization,'Bearer test-placeholder');
  assert.equal(sent.model,'gpt-6.2-sol');
  assert.equal(sent.store,false);
  assert.ok(sent.input[0].content[1].image_url.startsWith('data:image/png;base64,'));
  assert.ok(sent.input[0].content[0].text.includes('1.26'));
  await post({...body,model:'astra'});
  assert.equal(sent.model,'gpt-6.3-astra');
  assert.equal(sent.reasoning.effort,'xhigh');
  const tour=latex=>post({...body,scenario:'episodic-vs-continual-tasks',step:'1.9',
    context:{kind:'tour',selection:{latex,chunks:[{from:7,to:13}]}}});
  const expectedReturn=String.raw`\mathbb{E}[G_t\mid\pi]`;
  assert.equal((await tour('other')).status,400);
  assert.equal((await tour('p(c)')).status,400);
  assert.equal((await tour(expectedReturn)).status,200);
  const sample=JSON.parse(sent.input);
  assert.equal(sample.source.id,'murphy-2025-112');
  assert.match(sample.explanation,/averages their returns/);
  assert.equal(sample.selection,expectedReturn);
  for(mode of ['timeout','quota','empty']) {
    const response=await post();
    assert.equal(response.status,503);
    assert.deepEqual(await response.json(),{error:demoMessage});
  }
});
