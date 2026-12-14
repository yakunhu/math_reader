import {renderEquation, renderMath, linkMathTerms, bindAnalyzer, tutorContext, bindDefinitionPicker, bindTapAfterDrag, mathType, renderMathType, showMathMode} from '../assets/math-analyzer.mjs';
import {abstractType,abstractKind,abstractTypes,concreteKind,concreteTypes} from './rl-types.mjs';
import {mountGameNotes} from '../assets/math-notes.js';
import {gameId,scenarios,byScenario,tourExample} from './rl-scenarios.mjs';
import {renderExamples} from './rl-episodic-view.mjs';
import {renderMaze} from './rl-universal-view.mjs';
import {renderForecast} from './rl-pomdp-view.mjs';
import {renderMDP,renderMDPSummary} from './rl-mdp-view.mjs';
import {renderGoal,renderGoalSummary} from './rl-goal-view.mjs';
import {renderContext,renderContextSummary} from './rl-context-view.mjs';
import {renderBandits,renderBanditSummary,renderBelief,renderBeliefSummary} from './rl-bandit-view.mjs';
import {demoMessage,localMessage} from '../assets/availability.mjs';
import {bindQuickTour} from '../assets/quick-tour.mjs';

const requested=()=>byScenario.get(location.hash.split('/')[1]);
function lastScenario() {
  try {return byScenario.get(localStorage.getItem('arcade.math.last.'+gameId));} catch {}
}
const scenario=requested() || lastScenario() || scenarios[0];
const {scenarioId,title,source,example,equations,glossary,controls,defaults,evaluate,workedLines,groupedRole,optimum}=scenario;
const episodic=scenarioId==='episodic-vs-continual-tasks';
const customExample={
  'episodic-vs-continual-tasks':renderExamples,
  'universal-model':renderMaze,
  'partially-observed-mdps':renderForecast,
  'markov-decision-processes':renderMDP,
  'goal-conditioned-mdps':renderGoal,
  'contextual-mdps':renderContext,
  'contextual-bandits':renderBandits,
  'belief-state-mdps':renderBelief
}[scenarioId];
const bookSources=scenario.sources || (episodic?[source,example]:[source]);
const allSources=bookSources.includes(example)?bookSources:[...bookSources,example];
const eqMeta=new Map(equations.map(eq=>[eq.id,eq]));
const locationOf=id=>id==='p15'?'Derived · p. 15':eqMeta.get(id)?.badge || 'Equation '+id;
const scenarioURL=id=>'#'+gameId+'/'+id;
// A shared example can specify a mode. Ordinary scenario links use the reader's saved choice.
function linkedMode() {
  const path=scenarioURL(scenarioId);
  if (location.hash===path+'/concrete') return true;
  if (location.hash===path+'/abstract') return false;
}
// A new document gives each scenario its own selection, pending requests and notebook.
window.addEventListener('hashchange',()=>{
  if (requested() && requested()!==scenario) return location.reload();
  const mode=linkedMode();
  if (mode!==undefined && mode!==concrete) setMode(mode);
});

const $ = id=>document.getElementById(id);
const unavailable=['localhost','127.0.0.1'].includes(location.hostname)?localMessage:demoMessage;
let unavailableUntil=0;
const status=fetch('/api/tutor',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(info=>{
  if(info?.available===false) unavailableUntil=Date.now()+30000;
}).catch(()=>{});
document.addEventListener('click',async e=>{
  $('tutorNotice').hidden=true;
  if (!e.target.closest('#askToggle,#defineToggle,#sol,#astra')) return;
  if (e.target.closest('#sol,#astra') && $('question').value.trim()) return;
  await status;
  if (unavailableUntil>Date.now()) {
    $('tutorNotice').textContent=unavailable;
    $('tutorNotice').hidden=false;
  }
},true);
const el = (tag,cls='',text='')=>{
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
};
const prose = (text,cls='')=>{
  const node=el('p',cls,text);
  node.dataset.gameProse='';
  return node;
};
const linkAbstract=(paragraph,terms)=>linkMathTerms(paragraph,terms);
function workedProse(text,terms,cls) {
  const paragraph=prose(text,cls);
  linkMathTerms(paragraph,terms,{concrete:true});
  return paragraph;
}
const key='arcade.math.'+gameId+'.'+scenarioId;
const settings = (()=>{
  try {return JSON.parse(localStorage.getItem(key)) || {};} catch {return {};}
})();
let concrete=linkedMode() ?? settings.concrete ?? scenario.defaultConcrete ?? false;
let expanded=settings.expanded===true;
let destination;
try {
  destination=JSON.parse(sessionStorage.getItem(key+'.jump'));
  sessionStorage.removeItem(key+'.jump');
  if (destination) concrete=false;
  localStorage.setItem('arcade.math.last.'+gameId,scenarioId);
} catch { /* Panel storage is optional. */ }
const values={...defaults};
for (const [id,,min,max] of controls) {
  const n=settings.values?.[id];
  if (Number.isFinite(n) && n>=min && n<=max) values[id]=n;
}
scenario.restoreInputs?.(values,settings.values);
const episode=scenario.createEpisode?.(values);
function save() {
  try {localStorage.setItem(key,JSON.stringify({concrete,values,expanded}));} catch { /* Local session only. */ }
}
const mobile=()=>matchMedia('(max-width:800px), (pointer:coarse) and (max-width:1000px) and (max-height:600px)').matches;
const board=$('board'), panel=$('inspector');
for (const s of scenarios) $('roundSelect').add(new Option(s.title,s.scenarioId));
$('roundSelect').value=scenarioId;
$('roundSelect').onchange=()=>{location.hash=scenarioURL($('roundSelect').value);};
window.addEventListener('pageshow',()=>{$('roundSelect').value=scenarioId;});
document.querySelector('.game-tab.is-active').href=scenarioURL(scenarioId);
$('book').querySelector('span').textContent='Murphy · '+(scenario.pages.includes('–')?'pp. ':'p. ')+scenario.pages;
$('book').href=source.url;
$('book').title=source.title;
window.ArcadeGames = {[gameId]:{name:"RL Murphy '25",scenarios:scenarios.map(s=>({
  id:s.scenarioId,title:s.title,equations:s.equations,sources:[...(s.sources||[s.source]),s.example]
}))}};
if (scenarioId==='maximum-expected-utility') {
  linkMathTerms($('worked').querySelector('p'),{
    'chance of working outside':'action-0','fixed amount':'inside-pay','pays only on dry days':'dry-pay'
  },{concrete:true});
}
if (scenario.intro) {
  const intro=prose(scenario.intro,'section-intro');
  linkAbstract(intro,scenario.introTerms);
  document.querySelector('.sheet-heading').after(intro);
}
if (scenario.figure) {
  const link=el('a','example-source',scenario.figure.label || 'Figure 1.2 ↗');
  Object.assign(link,{href:scenario.figure.url,target:'_blank',rel:'noopener'});
  document.querySelector('.sheet-heading').append(link);
  $('symbolic').classList.add('model-equations');
}
if (customExample) {
  $('worked').classList.add(episodic?'episode-examples':'maze-example');
  $('worked').replaceChildren();
  $('reset').title=scenario.resetTitle || (episodic?'Restore both examples to the values on page 15':'Restore the initial maze values');
}
const guard = createArcadeScrollGuard(document.querySelector('.app-shell'),[board,panel]);
const eqRows = new Map();
const attached=[];
let selection, revision=0, lastExplanation='', pending=Promise.resolve();

function jump(id,target='',role) {
  if (concrete) setMode(false);
  const span=role?.targets.find(t=>t.id===id);
  if (span && analyzer.restore({chunks:[span]}) && span.from!==span.to) {
    $('meaningTitle').textContent=role.title;
    $('meaning').textContent=role.definition;
  }
  const row=eqRows.get(id);
  const hit=target ? row.querySelector('[data-equation-anchor="'+target+'"]') || row : row;
  // Follow an intentional navigation after the Arcade has preserved the
  // scroll position of the button that was pressed.
  requestAnimationFrame(()=>hit?.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
  row.classList.remove('flash');
  void row.offsetWidth;
  row.classList.add('flash');
}
for (const eq of equations) {
  const row=el('article','equation');
  row.dataset.eq=eq.id;
  eqRows.set(eq.id,row);
  const badge=el('a','number',eq.badge||eq.id);
  badge.href=source.url.split('#')[0]+'#page='+(eq.page || (eq.id==='1.5'?14:13));
  badge.target='_blank';
  badge.rel='noopener';
  badge.title=eq.badge?'Open the discussion on page '+eq.page:'Open equation '+eq.id+' in Murphy';
  const body=el('div','eq-body');
  const head=renderEquation(body,eq);
  for (const [symbol,scope] of Object.entries(eq.scopes || {})) {
    for (const cell of body.querySelectorAll('[data-symbol="'+symbol+'"]')) cell.dataset.symbolScope=scope;
  }
  const refs={'1.1':['1.2','path','p → 1.2'],'1.2':['1.1','path','p from 1.1'],'1.5':['1.1','value','V from 1.1']};
  if (eq.ref || refs[eq.id]) {
    const [dest,target,label]=eq.ref || refs[eq.id];
    const link=el('button','ref',label);
    link.dataset.target=target;
    link.title='Show the shared expression in '+(eqMeta.get(dest)?.badge?eqMeta.get(dest).name:dest);
    link.onclick=()=>jump(dest,target);
    head.append(link);
  }
  row.append(badge,body);
  $('equations').append(row);
}
if (customExample===renderMDP) renderMDPSummary($('symbolic'),{el,prose,linkAbstract});
if (customExample===renderGoal) renderGoalSummary($('symbolic'),{el,prose,linkAbstract});
if (customExample===renderContext) renderContextSummary($('symbolic'),{el,prose,linkAbstract});
if (customExample===renderBandits) renderBanditSummary($('symbolic'),{el,prose,linkAbstract});
if (customExample===renderBelief) renderBeliefSummary($('symbolic'),{el,prose,linkAbstract});
// Reflow at an equality or between complete factors without splitting a
// subscript, moving the selection or changing the formula's reading order.
const layouts=new WeakMap();
function fitMath() {
  for (const box of $(concrete?'worked':'symbolic').querySelectorAll('.formula')) {
    const math=box.firstElementChild;
    if (!layouts.has(math)) layouts.set(math,[...math.firstElementChild.children]);
    const cells=layouts.get(math);
    const node=tag=>document.createElementNS(math.namespaceURI,tag);
    if (math.firstElementChild.localName==='mtable') {
      const row=node('mrow');
      row.append(...cells);
      math.replaceChildren(row);
    }
    math.style.removeProperty('font-size');
    let full=math.getBoundingClientRect().width;
    const goal=box.clientWidth-6;
    if (goal<=0) continue;
    if (full*(math.dataset.formula==='1.7'?20:18)/parseFloat(getComputedStyle(math).fontSize)>goal) {
      const id=math.dataset.formula;
      let cuts=[];
      if (id==='1.1') cuts=[cells.findIndex(c=>c.textContent==='[')];
      else if (id==='1.2') cuts=[cells.findIndex(c=>c.textContent==='='),cells.findIndex(c=>c.textContent==='δ')];
      else if (id==='1.3'||id==='1.4') cuts=[cells.findIndex(c=>c.textContent==='δ')];
      else if (id==='1.6') cuts=[cells.findIndex((c,i)=>i>5 && c.textContent==='+')];
      else if (id==='1.7'||id==='1.8') cuts=[cells.findLastIndex(c=>c.textContent==='=')];
      else if (id==='1.13') cuts=[cells.findLastIndex(c=>c.textContent==='=')];
      else if (['1.14','1.15','1.18','1.19','mdp-trajectory'].includes(id)) cuts=[cells.findIndex(c=>c.textContent==='=')];
      else if (id==='1.20') cuts=[cells.findLastIndex(c=>c.textContent==='R')];
      else if (id==='ctx-reward') {
        cuts=[cells.findIndex(c=>c.textContent==='=')];
        if (goal<335) cuts.push(cells.findLastIndex(c=>c.textContent==='R'));
      }
      else if (['ctx-belief','ctx-estimate','wind-jump','wind-bridge'].includes(id))
        cuts=[cells.findIndex(c=>['=','≈'].includes(c.textContent))];
      else if (id==='1.23') {
        cuts=[cells.findIndex(c=>c.textContent==='=')];
        if (goal<390) cuts.push(cells.findIndex(c=>c.textContent==='BayesRule'));
        if (goal<260) cuts.unshift(cells.findIndex(c=>c.textContent==='ot+1'));
      }
      else if (id==='1.26' || id==='bs-shapes') {
        cuts=[cells.findIndex(c=>c.textContent===',')+1];
        if (goal<290 && id==='1.26') cuts.unshift(cells.findIndex(c=>c.textContent==='='));
      }
      else if (id.startsWith('ad-') || id.startsWith('ads-') || id.startsWith('bs-') || ['1.24','1.25','1.27'].includes(id)) {
        cuts=[cells.findIndex(c=>c.textContent==='=')];
        if (goal<310 && id==='1.24') cuts.push(cells.findLastIndex(c=>c.textContent==='p'));
        if (goal<300 && id==='bs-update') cuts.push(cells.findIndex(c=>c.textContent==='ot+1'));
      }
      else if (['1.22','goal-sparse','goal-dense','lookout-image','lookout-dot','lookout-policy'].includes(id))
        cuts=[cells.findIndex(c=>c.textContent==='=')];
      else if (id==='1.21') {
        cuts=[cells.findIndex(c=>c.textContent==='pS')];
        if (goal<370) cuts.push(cells.findIndex(c=>c.textContent==='pR'));
      }
      else if (['mdp-chance','mdp-action'].includes(id)) cuts=[cells.findLastIndex(c=>c.textContent==='+')];
      else if (id==='mdp-path') cuts=[cells.findIndex(c=>c.textContent==='=')];
      else if (['joint-pair','1.16','belief-forecast','belief-prediction'].includes(id)) {
        cuts=[cells.findIndex(c=>c.textContent==='=')];
        if (goal<330 && id==='belief-forecast') cuts.push(cells.findLastIndex(c=>c.textContent==='p'));
      }
      else if (id==='1.17') {
        cuts=[cells.findIndex(c=>c.textContent==='=')];
        if (goal<450) cuts.push(cells.findIndex(c=>c.textContent==='…'));
      }
      else if (['paths','no-reading','weighted-paths','use-reading'].includes(id)) cuts=[cells.findIndex(c=>c.textContent==='+')];
      else if (id==='learn'||id==='decode') cuts=[cells.findIndex(c=>c.textContent==='+')];
      else if (id==='p15') cuts=[cells.findIndex(c=>c.textContent===',')+1];
      else if (id==='expected') cuts=[cells.findIndex(c=>c.textContent==='+')];
      else if (id.endsWith('-start')) cuts=[cells.findIndex((c,i)=>i>3 && c.textContent==='+')];
      if (cuts.length && cuts.every(n=>n>0)) {
        const table=node('mtable');
        let from=0;
        for (const to of [...cuts,cells.length]) {
          const tr=node('mtr'),td=node('mtd'),row=node('mrow');
          row.append(...cells.slice(from,to));
          td.append(row);tr.append(td);table.append(tr);from=to;
        }
        math.replaceChildren(table);
        full=math.getBoundingClientRect().width;
      }
    }
    // MathML scripts and operator spacing can round differently after resizing.
    // Check the rendered width again before accepting a one-line fit.
    for (let pass=0;full>goal && pass<3;pass++) {
      const size=parseFloat(getComputedStyle(math).fontSize);
      if (size<=14) break;
      math.style.fontSize=Math.max(14,size*goal/full)+'px';
      full=math.getBoundingClientRect().width;
    }
  }
}
new ResizeObserver(fitMath).observe(board);
board.addEventListener('toggle',e=>{
  if (!e.target.matches('.extra-example')) return;
  expanded=e.target.open;
  if (expanded) fitMath();
  else if (selection?.chunks.some(c=>c.id==='expected')) analyzer.select(board.querySelector('[data-role-key="result-a"]'));
  save();
},true);

function grounding() {
  const line=numericLabels.get(selection?.chunks[0].id);
  const mapped=selectedRoles(selection);
  const abstractElements=mapped.map(({key,latex,title,instance,definition,derived,targets})=>
    mapped.length>5 ? latex : {key,latex,title,instance,derived,definition,equations:[...new Set(targets.map(t=>t.id))]});
  const focus=mapped.length ? {...selection,abstractForm:selectionRole(selection)?.latex,abstractElements} : selection;
  const outputs=concrete && Object.fromEntries(Object.entries(evaluate(values)).map(([k,v])=>[k,v===Infinity?'infinite':v]));
  return tutorContext(source,focus,concrete?{inputs:values,outputs,example}:null,
    {selectedSources:[...attached],scenario:title,selectedLine:line && {ref:line.ref,label:line.label},
     definition:selection?.keys.length===1 || selection?.phrase ? $('meaning').textContent : undefined});
}
// Serialize requests and ignore stale answers.
// A later selection never receives a reply intended for an earlier one.
function ask(question,model='sol',extra={},signal,active=()=>true) {
  const practice=extra.kind==='tour';
  const body=JSON.stringify({game:gameId,scenario:practice?tourExample.scenario.scenarioId:scenarioId,
    step:practice?tourExample.equation.id:selection?.chunks[0].id,
    question,model,context:practice?extra:{...extra,...grounding()}});
  const request=pending.then(async()=>{
    if (!active() || signal?.aborted) return '';
    await status;
    $('tutorNotice').hidden=true;
    if (unavailableUntil>Date.now()) throw Error(unavailable);
    let response,result;
    try {
      const deadline=AbortSignal.timeout(50000);
      response=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},body,
        signal:signal?AbortSignal.any([signal,deadline]):deadline});
      result=await response.json();
    } catch(error) {
      if (signal?.aborted) throw error;
      unavailableUntil=Date.now()+15000;
      throw Error(unavailable);
    }
    if (!response.ok || !result.reply?.trim()) {
      if (response.status>=500) unavailableUntil=Date.now()+15000;
      throw Error(result.error===demoMessage?demoMessage:response.status>=500?unavailable:result.error||unavailable);
    }
    return result.reply.trim();
  });
  pending=request.catch(()=>{});
  return request;
}
window.askMathTool=(calculation,signal)=>ask('Explain the error in my calculator entry.','sol',{calculation},signal);
const notes=mountGameNotes($('actions'),'math-reader.notes.v1',
  (blocks,signal)=>ask('Review my notes against this section.','sol',{notes:blocks},signal),
  (prompt,model,context,active)=>ask(prompt,model,{kind:'compress',...context},null,active));
notes.select(gameId,scenarioId,equations[0].id);
const replyNote=notes.noteAction($('reply'),'reply',query=>{
  if ($('question').value.trim()===query) $('question').value='';
  $('reply').textContent='';
  if ($('askBox').contains($('definition'))) picker.clear();
},text=>{
  if ($('askBox').contains($('definition'))) picker.clear();
  $('reply').textContent=text;
});
const typeRow=renderMathType($('meaning'),'','');
const selectionNote=notes.noteAction(typeRow,'selection',()=>{
  lastExplanation='';
  $('meaning').textContent=selectionRole(selection)?.definition || '';
  if ($('reader').contains($('definition'))) picker.clear();
},text=>{
  if ($('reader').contains($('definition'))) picker.clear();
  $('meaning').textContent=lastExplanation=text;
});
const definitionNote=notes.noteAction($('definitionText'),'definition',()=>picker.clear(),text=>{
  $('definitionText').textContent=definition.answer=text;
});
let definition=null;
function displayDefinition(item,text,busy=false) {
  const box=$('definition');
  if (item.area!=='definitionText') {
    const area=item.area==='meaning'||item.area==='board'?typeRow:$(item.area), next=area.nextElementSibling;
    (next?.matches('.explanation-actions') ? next : area).after(box);
  }
  box.dataset.at=item.area;
  box.hidden=false;
  $('term').textContent=item.phrase;
  $('definitionText').setAttribute('aria-busy',String(busy));
  $('definitionText').textContent=text;
  if (definition) definitionNote.offer(item.phrase,definition.answer);
  else definitionNote.clear();
}
const picker=bindDefinitionPicker({
  button:$('defineToggle'),
  areas:[$('meaning'),$('reply'),$('definitionText'),$('abstractParts'),
    {root:board,selector:'p'},{root:$('notesPanel'),selector:'[data-note-passage]'}],
  reset() {
    definition=null;
    definitionNote.clear();
    $('definition').hidden=true;
    $('definitionText').textContent='';
    if ($('mobileSelection').dataset.target==='definition') $('mobileSelection').hidden=true;
  },
  async lookup(item,active) {
    definition=null;
    displayDefinition(item,'Defining…',true);
    if (mobile() && item.area==='board') mobileShortcut('definition');
    else $('definition').scrollIntoView({block:'nearest'});
    try {
      const answer=await ask('Define the selected word or phrase as used in this passage. Give a plain-language definition in one or two sentences. Use the equation and book for context.','sol',
        {kind:'definition',term:item.phrase,passage:item.explanation,offsets:[item.from,item.to]},null,active);
      if (!active()) return;
      definition={item,answer};
      displayDefinition(item,answer);
    } catch (error) {
      if (active()) displayDefinition(item,describeError(error));
    }
    if (active() && (!mobile() || item.area!=='board')) $('definition').scrollIntoView({block:'nearest'});
  }
});
$('closeDefinition').onclick=()=>picker.clear();
bindTapAfterDrag($('closeDefinition'));
bindTapAfterDrag($('mobileSelection'));
function chips() {
  $('attachments').replaceChildren(...attached.map(item=>{
    const button=el('button','chip',item.title+' ×');
    button.setAttribute('aria-label','Remove '+item.title);
    button.type='button';
    button.onclick=()=>{attached.splice(attached.indexOf(item),1);chips();sources.reset();};
    return button;
  }));
}
function attach(item) {
  if (!attached.some(s=>s.id===item.id)) attached.push(item);
  chips();
  openAsk(true);
}
const sources=mountStepSources($('sourcesToggle'),$('stepExcerptPanel'),()=>({sources:concrete?allSources:bookSources}),attach);
function openAsk(open) {
  $('askBox').hidden=!open;
  $('askToggle').setAttribute('aria-expanded',String(open));
}
$('askToggle').onclick=()=>{openAsk($('askBox').hidden);if (!$('askBox').hidden) $('question').focus({preventScroll:true});};
function showBusy(busy) {
  $('sol').disabled=$('astra').disabled=busy;
  $('reply').setAttribute('aria-busy',String(busy));
}
function describeError(e) {return e.message || unavailable;}
async function submit(model) {
  const question=$('question').value.trim();
  if (!question) {$('question').focus({preventScroll:true});return;}
  const ticket=revision;
  if ($('askBox').contains($('definition'))) picker.clear();
  replyNote.clear();
  showBusy(true);
  $('reply').textContent='Thinking…';
  try {
    const reply=await ask(question,model,{priorExplanation:lastExplanation},null,()=>ticket===revision);
    if (ticket===revision) {
      $('reply').textContent=reply;
      replyNote.offer(question,reply,model);
    }
  } catch(e) {if (ticket===revision) $('reply').textContent=describeError(e);}
  finally {if (ticket===revision) showBusy(false);}
}
$('askForm').onsubmit=e=>{e.preventDefault();submit('sol');};
$('astra').onclick=()=>submit('astra');
$('question').onkeydown=e=>{
  if (e.key==='Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (!e.repeat && !$('sol').disabled) submit('sol');
  }
};
const numericLabels=new Map();
function selectedRoles(next) {
  if (!next) return [];
  return next.chunks.flatMap(chunk=>numericLabels.get(chunk.id)?.roles.slice(chunk.from,chunk.to+1) || []);
}
function selectionRole(next) {
  if (next?.chunks.length!==1) return;
  const {id,from,to}=next.chunks[0];
  return groupedRole(numericLabels.get(id),from,to);
}
function showRole(host,role) {
  // The three factors in a complete transition can wrap at factor boundaries.
  const fragments=role.fragments || [role.latex];
  for (const fragment of fragments) {
    const piece=el('div','math-fragment');
    renderMath(piece,fragment,{interactive:false});
    host.append(piece);
  }
}
function fitInspector() {
  for (const piece of panel.querySelectorAll('.math-fragment')) {
    const math=piece.firstElementChild;
    math.style.removeProperty('font-size');
    const available=piece.clientWidth-4;
    const width=math.getBoundingClientRect().width;
    if (available>0 && width>available) math.style.fontSize=Math.max(14,parseFloat(getComputedStyle(math).fontSize)*available/width)+'px';
  }
}
new ResizeObserver(fitInspector).observe(panel);
function showAbstractParts(roles,keys) {
  const parts=$('abstractParts');
  parts.replaceChildren();
  parts.hidden=roles.length<2;
  if (parts.hidden) return;
  const unique=new Map();
  roles.forEach((role,i)=>{
    const types=concreteTypes(keys[i],role);
    const kind=concreteKind(keys[i],role);
    const key=JSON.stringify([role.key,kind,types]);
    if (!unique.has(key)) unique.set(key,{role,types,kind});
  });
  for (const {role:r,types,kind} of unique.values()) {
    const item=el('section','abstract-part');
    const formula=el('div','part-formula');
    showRole(formula,r);
    item.append(formula,el('strong','',r.title));
    if (r.instance) item.append(el('div','part-instance',r.instance));
    const description=prose(r.definition);
    item.append(description);
    renderMathType(description,types,kind);
    parts.append(item);
  }
}
function showMapping(next,roles) {
  const r=selectionRole(next),single=next.keys.length===1;
  $('reader').classList.add('mapped');
  $('type').textContent=single?'Abstract element':'Selected expression';
  const id=r?.targets[0].id;
  $('where').textContent=!r?'Abstract elements':r.derived && !eqMeta.get(id)?.badge?'Expanded from '+id:locationOf(id);
  $('meaningTitle').textContent=r?.title || '';
  $('instance').textContent=r?.instance || '';
  $('meaning').textContent=r?.definition || 'The selected elements are listed below in order of first appearance.';
  if (r) showRole($('preview'),r);
  const symbol=single?next.keys[0]:null;
  renderMathType($('meaning'),concreteTypes(symbol,r),concreteKind(symbol,r));
  showAbstractParts(roles,next.keys);
  fitInspector();
}

function showSelection(present) {
  $('reader').classList.toggle('unselected',!present);
  const prompt=present?'Ask about this selection':'Ask about this section';
  $('question').placeholder=prompt+'…';
  $('question').setAttribute('aria-label',present?'Ask about the selection':prompt);
}
function clearSelection() {
  ++revision;
  selection=null;
  lastExplanation='';
  selectionNote.clear();
  picker.clear();
  $('mobileSelection').hidden=true;
  $('reader').classList.remove('mapped');
  $('type').textContent='Dictionary';
  for (const id of ['preview','meaningTitle','where','meaning','instance','locations']) $(id).replaceChildren();
  $('meaning').setAttribute('aria-busy','false');
  renderMathType($('meaning'),'','');
  showAbstractParts([]);
  showSelection(false);
  for (const alias of document.querySelectorAll('[data-alias]')) alias.setAttribute('aria-pressed','false');
  if ($('sol').disabled) {
    $('reply').textContent='';
    showBusy(false);
  }
}
function inspect(next,manual) {
  ++revision;
  showSelection(true);
  picker.clear();
  $('meaning').setAttribute('aria-busy','false');
  selection=next;
  lastExplanation='';
  selectionNote.clear();
  replyNote.clear();
  showBusy(false);
  $('reply').textContent='';
  const first=next.chunks[0];
  const single=next.keys.length===1;
  const roles=selectedRoles(next);
  const term=next.phrase && scenario.termGlosses?.[next.latex];
  $('preview').replaceChildren();
  $('reader').classList.remove('mapped');
  $('instance').textContent='';
  showAbstractParts([]);
  if (roles.length) {
    showMapping(next,roles);
  } else {
    $('type').textContent=single?'Selected symbol':'Selected expression';
    $('where').textContent=locationOf(first.id);
    if (term) {
      $('reader').classList.add('mapped');
      showRole($('preview'),next);
      fitInspector();
    } else for (const chunk of next.chunks) {
      const line=el('div');
      renderMath(line,chunk.latex,{interactive:false});
      $('preview').append(line);
    }
    const symbol=next.keys[0];
    const type=term?.[2] || abstractType(next);
    const kind=term?.[3] || abstractKind(next,type);
    renderMathType($('meaning'),abstractTypes(next,type,kind),kind);
    let gloss=scenario.contextualGloss?.(symbol,first.id,type,first.from) || glossary[symbol];
    if (single && symbol==='π' && type==='probability' && first.id!=='goal-policy') gloss=['Action probability','The policy gives the probability of choosing the indicated action in the current state.'];
    if (symbol==='p' && next.keys.length===1) {
      const glyph=board.querySelector('.origin[data-symbol="p"]');
      const index=glyph?.parentElement.localName==='msub' ? glyph.parentElement.lastElementChild.textContent : '';
      if (index==='env') gloss=['Observation probability','The environment assigns a probability to the next observation given the action and the history shown after the bar.'];
      if (index==='0' && first.id!=='1.25') gloss=['Starting distribution',first.id==='1.21'?'The first factor assigns a probability to the state where the trajectory begins.':'This gives each possible starting state its weight in the final average over policy values.'];
    }
    if (single && symbol==='π' && first.id==='1.5' && first.from===0) gloss=['Optimal policy','The star marks the policy chosen by the maximization on the right. It achieves the greatest expected value across starting states.'];
    const delta = eqRows.get(first.id)?.querySelector('[data-symbol="δ"]');
    if (single && symbol==='=' && delta && first.from>+delta.dataset.index) {
      gloss=['State check','The proposed next state must equal the output of the update function. If it differs, this discrete path receives zero weight.'];
    }
    $('meaningTitle').textContent=term?.[0] || (single ? gloss?.[0] || 'Symbol' : '');
    $('meaning').textContent=term?.[1] || (single ? gloss?.[1] || '' : 'Ask AI about the selection below.');
  }
  $('locations').replaceChildren();
  for (const alias of document.querySelectorAll('[data-alias]')) {
    alias.setAttribute('aria-pressed',String(roles.some(r=>r.key===alias.dataset.alias)));
  }
  if (single || roles.length || next.phrase) {
    for (const [id,row] of eqRows) {
      if (!row.querySelector('math [aria-pressed="true"]')) continue;
      if (!$('locations').childElementCount) $('locations').append(el('span','',roles.length?'View in':'Appears in'));
      const meta=eqMeta.get(id);
      const b=el('button','',id==='p15'?'p. 15':meta?.badge?meta.name:id);
      const role=roles.find(r=>r.targets.some(t=>t.id===id));
      if (role) b.title='View in Abstract';
      b.onclick=()=>jump(id,'',role);
      $('locations').append(b);
    }
  }
  if (!mobile() && manual) requestAnimationFrame(()=>{
    if (selection!==next) return;
    const top=$('reader').getBoundingClientRect().top-panel.getBoundingClientRect().top-12;
    const bottom=$('locations').getBoundingClientRect().bottom-panel.getBoundingClientRect().bottom+12;
    if (top<0) panel.scrollTop+=top;
    else if (bottom>0) panel.scrollTop+=Math.min(top,bottom);
  });
}
function mobileShortcut(target='reader') {
  if (target==='reader' && !selection) return;
  if (!mobile() || $(target).getBoundingClientRect().top<innerHeight-110) return;
  $('mobileSelection').dataset.target=target;
  $('mobileSelection').textContent=target==='definition'?'View definition ↓':($('meaningTitle').textContent||'Expression')+' · View explanation ↓';
  $('mobileSelection').hidden=false;
}
board.addEventListener('pointerup',e=>{
  if (!e.target.closest('p')) queueMicrotask(mobileShortcut);
});
$('mobileSelection').onclick=()=>{
  const target=$('mobileSelection').dataset.target || 'reader';
  requestAnimationFrame(()=>$(target).scrollIntoView({block:'start'}));
  $('mobileSelection').hidden=true;
};
const shortcutObserver=new IntersectionObserver(entries=>{
  if (entries.some(e=>e.isIntersecting && e.target.id===$('mobileSelection').dataset.target)) $('mobileSelection').hidden=true;
});
shortcutObserver.observe($('reader'));
shortcutObserver.observe($('definition'));
async function explain(next) {
  const ticket=revision;
  $('meaning').setAttribute('aria-busy','true');
  $('meaning').textContent='Reading the expression in context…';
  try {
    const prompt=selectedRoles(next).length
      ? 'Explain how the mapped abstract elements work together in the source equation. Define the combined abstract operation in one or two sentences without reciting or defining the numerical values.'
      : 'Explain the selected sequence of symbols together, in context. Use one or two sentences.';
    const answer=await ask(prompt,'sol',
      {kind:'selection'},null,()=>ticket===revision);
    if (ticket===revision) {
      $('meaning').textContent=lastExplanation=answer;
      selectionNote.offer(next.latex,answer);
    }
  } catch(e) {
    if (ticket===revision) $('meaning').textContent=describeError(e);
  } finally {if (ticket===revision) $('meaning').setAttribute('aria-busy','false');}
}
const analyzer=bindAnalyzer(board,{
  inspect,explain,onClear:clearSelection,
  findValue:(key,term)=>valueGlyph(key,term?.closest('.book-example') || $('worked')),
  onPhrase(target) {
    mobileShortcut();
    requestAnimationFrame(()=>target.scrollIntoView({block:'nearest',inline:'nearest'}));
  }
});

const cash=n=>'$'+n.toFixed(2);
// A role may cover the whole tuple, including punctuation. A control selects
// a value inside it, while a direct click still describes the exact symbol.
function valueGlyph(key,root=$('worked')) {
  const nodes=root.querySelectorAll('[data-role-key="'+key+'"]');
  return [...nodes].find(n=>!['Delimiter','Notation','Logic','Operator'].includes(mathType(n.dataset.symbol))) || nodes[0];
}
function alias(node,roleKey,description) {
  node.dataset.alias=roleKey;
  node.tabIndex=0;
  node.setAttribute('role','button');
  node.setAttribute('aria-label',description+' · show abstract element');
  node.title='Show abstract element';
  node.onclick=e=>{
    e.preventDefault();
    analyzer.select(valueGlyph(roleKey),true);
    mobileShortcut();
  };
  node.onkeydown=e=>{if (e.key==='Enter'||e.key===' ') node.onclick(e);};
}
function numericalRow(line) {
  const row=el('div','numerical');
  const formula=el('div','formula');
  renderMath(formula,line.latex,line);
  numericLabels.set(line.id,line);
  row.append(el('span','line-label',line.ref+'  ·  '+line.label),formula);
  return row;
}
function numericalExample() {
  numericLabels.clear();
  if (customExample) {
    customExample($('worked'),values,workedLines(values),{el,prose,workedProse,numericalRow,alias,expanded,episode,refresh:refreshValues,
      setInput(key,value) {
        const slider=$('param-'+key);
        slider.value=value;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      }});
    return;
  }
  const {inside,outside,average,best}=evaluate(values);
  const comparison=$('comparison');
  comparison.replaceChildren();
  const max=Math.max(1,inside,outside);
  for (const [label,v,key] of [['Your mix',average,'average'],['Always outside',outside,'outdoor-value'],['Always inside',inside,'indoor-value']]) {
    const row=el('div','bar');
    const track=el('i'),fill=el('i'),amount=el('b','',cash(v));
    fill.style.width=100*v/max+'%';
    track.append(fill);
    alias(amount,key,label+' '+cash(v));
    row.append(el('span','',label),track,amount);
    comparison.append(row);
  }
  const verdict=el('div','verdict'),winner=el('strong');
  const bestFormula={id:'winner',ref:'1.5',label:'Best fixed policy',roles:[optimum]};
  numericLabels.set(bestFormula.id,bestFormula);
  renderMath(winner,'\\text{'+best+'}',bestFormula);
  verdict.append(el('span','','Best fixed policy'),winner);
  comparison.append(verdict);
  $('numbers').replaceChildren();
  for (const line of workedLines(values)) {
    if (line.id==='factor0') $('numbers').append(workedProse('Follow one path from a dry start. The first row multiplies the job probability, the next weather probability and a state check of 1. The last observation comes after the final paid shift.',
      {'one path':'path','job probability':'action-0','next weather probability':'weather-0','state check':'check-0'},'path-note'));
    $('numbers').append(numericalRow(line));
  }
  $('numbers').append(workedProse('Each mix averages the two fixed policies above, so one endpoint always achieves the maximum. If both endpoints pay the same, every mix ties.',
    {'Each mix':'average','one endpoint':'optimum'},'path-note'));
}
function syncControls() {
  for (const [key,,min,max,,,unit] of controls) {
    const input=$('param-'+key);
    input.value=values[key];
    input.style.setProperty('--amount',((values[key]-min)/(max-min)*100)+'%');
    const n=values[key];
    $('read-'+key).value=scenario.formatValue?.(unit,n) ?? ({'$':'$'+n,'%':n+'%',ratio:(n/100).toFixed(2),
      reward:n.toFixed(1),steps:n+(n===1?' step':' steps'),seconds:n+' s',
      action:n?'1 · Try':'0 · Wait',lamp:n?'Blue':'Amber',binary:String(n)})[unit];
    input.setAttribute('aria-valuetext',$('read-'+key).value);
  }
}
function refreshValues() {
  const selected=selectionRole(selection);
  syncControls();
  numericalExample();
  save();
  fitMath();
  if (selection?.keys.length===1 && selected && selected.key!==selectionRole(selection)?.key) {
    const row=selection.chunks[0].id;
    const changed=board.querySelector('math[data-formula="'+row+'"] [data-role-key="'+selected.key+'"]');
    if (changed) return analyzer.select(changed);
  }
  // The calculation keeps its role, but the prose can switch from e.g.
  // “Seeing blue” to “Seeing amber” when the first reading changes.
  restoreSelection(selection?.phrase ? {chunks:selection.chunks} : selection);
}
for (const [key,label,min,max,step,,unit,symbol,role] of controls) {
  if (scenario.headings?.[key]) $('sliders').append(el('h3','slider-heading',scenario.headings[key]));
  if (episodic && (key==='gamma'||key==='keep'))
    $('sliders').append(el('h3','slider-heading',key==='gamma'?'Terminal reward':'Expected duration'));
  const row=el('label','slider');
  const input=el('input');
  input.type='range';
  Object.assign(input,{min,max,step,id:'param-'+key});
  input.setAttribute('aria-label',label);
  const output=el('output');
  output.htmlFor=input.id;
  output.id='read-'+key;
  alias(output,role || ({out:'action-0',dry:'initial-dry',later:'later-weather',pay:'dry-pay',safe:'inside-pay'})[key],label);
  row.append(el('span','',label),el('small','',symbol),output,input);
  function selectInput() {
    if (!scenario.headings) return;
    const target=valueGlyph(role);
    if (target && (!target.classList.contains('origin') || selection?.keys.length!==1)) analyzer.select(target);
  }
  input.onpointerdown=selectInput;
  input.oninput=()=>{selectInput();values[key]=+input.value;episode?.restart();refreshValues();};
  $('sliders').append(row);
}
$('reset').onclick=()=>{Object.assign(values,defaults);episode?.restart();refreshValues();};
const lastSelections=new Map();
function restoreSelection(saved) {
  if (saved===null) return analyzer.clear();
  if (analyzer.restore(saved)) return;
  const result=scenario.initialRole || (episodic?'result-a':'average');
  analyzer.select(concrete ? valueGlyph(result) : $('equations').querySelector('[data-symbol]'));
}
function setMode(next) {
  if (selection!==undefined) lastSelections.set(concrete,selection);
  concrete=next;
  const mode=linkedMode();
  if (mode!==undefined && mode!==next) {
    history.replaceState(history.state,'',scenarioURL(scenarioId)+(next?'/concrete':'/abstract'));
  }
  $('abstract').setAttribute('aria-pressed',String(!next));
  $('concrete').setAttribute('aria-pressed',String(next));
  showMathMode(next,$('symbolic'),$('worked'),$('inputs'));
  board.setAttribute('aria-label',next?'Worked examples':'Equation sequence');
  document.querySelector('.return').textContent=next?'↑ Examples':'↑ Equations';
  if (next) {syncControls();numericalExample();}
  else {
    if (customExample) $('worked').replaceChildren();
    else {
      $('numbers').replaceChildren();
      $('comparison').replaceChildren();
    }
    numericLabels.clear();
    if (!bookSources.includes(example)) attached.splice(0,attached.length,...attached.filter(s=>s.id!==example.id));
    chips();
  }
  if (!$('stepExcerptPanel').hidden) {sources.reset();$('sourcesToggle').click();}
  guard.reset();
  fitMath();
  restoreSelection(lastSelections.get(next));
  save();
}
$('abstract').onclick=()=>setMode(false);
$('concrete').onclick=()=>setMode(true);
setMode(concrete);


function findCase(cases, description, isCompleted) {
  const ignore = new Set(["a", "an", "the", "where", "when", "is", "are", "case", "that", "with"]);
  const terms = text => (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(word => !ignore.has(word));
  const requested = terms(description);
  if (!requested.length) return null;
  const matches = cases.filter(entry => entry.aliases.some(alias => {
    const available = new Set(terms(alias));
    return requested.every(term => available.has(term));
  }));
  return matches.find(entry => !isCompleted(entry.scenarioId)) || matches[0] || null;
}

function bindCaseSearch({toggle, form, input, status, mode, casesFor, isCompleted, openAt, findWithAI}) {
  let revision = 0;
  function show(open) {
    if (!open) revision++;
    form.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    status.textContent = "";
    if (open) input.focus({preventScroll:true});
  }
  toggle.onclick = () => show(form.hidden);
  form.onkeydown = event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    show(false);
    toggle.focus();
  };
  input.oninput = () => { revision++; status.textContent = ""; };
  form.onsubmit = async event => {
    event.preventDefault();
    const description = input.value.trim();
    if (!description) return;
    const request = ++revision;
    const activeMode = mode();
    const cases = casesFor(activeMode);
    const completed = id => isCompleted(id, activeMode);
    let match = findCase(cases, description, completed);
    if (!match) {
      status.textContent = "Searching with AI…";
      let found;
      try { found = await findWithAI({description, mode:activeMode, cases}); }
      catch (error) { if (request===revision && activeMode===mode()) status.textContent=describeError(error); return; }
      if (request !== revision || activeMode !== mode()) return;
      if (!Array.isArray(found)) {
        status.textContent = "AI case search is unavailable. Try again.";
        return;
      }
      // Use matches from the current catalog and retain its dropdown order.
      const matches = cases.filter(entry => found.some(candidate =>
        candidate.scenarioId === entry.scenarioId && candidate.stepIndex === entry.stepIndex));
      match = matches.find(entry => !completed(entry.scenarioId)) || matches[0] || null;
    }
    if (!match) {
      status.textContent = "No matching case in this game.";
      input.focus({preventScroll:true});
      return;
    }
    show(false);
    // Open the matched step in the active mode.
    openAt(match.scenarioId, match.stepIndex, activeMode);
  };
}

const cases=scenarios.flatMap(s=>s.equations.map((eq,stepIndex)=>({
  scenarioId:s.scenarioId,stepIndex,id:eq.id,aliases:[eq.id,eq.name,...eq.aliases,...(stepIndex===0?[s.title]:[])]
})));
bindCaseSearch({
  toggle:$('searchToggle'),form:$('searchForm'),input:$('searchForm').querySelector('input'),status:$('searchStatus'),
  mode:()=>concrete,casesFor:()=>cases,isCompleted:()=>false,
  openAt:(id,index)=>{
    const eq=byScenario.get(id).equations[index].id;
    if (id===scenarioId) return jump(eq);
    try {sessionStorage.setItem('arcade.math.'+gameId+'.'+id+'.jump',JSON.stringify({eq}));} catch {}
    location.hash=scenarioURL(id);
  },
  findWithAI:async({description})=>{
    const reply=await ask('Case search. Across all scenarios return only the most relevant equation or inline formula ID, p15 for the duration example, or NONE.','sol',{description,kind:'search'});
    return cases.filter(c=>reply.trim()===c.id);
  }
});
rememberArcadePanels('arcade.math.panels',()=>({
  selection,concrete,notes:notes.panelState(),ask:!$('askBox').hidden,question:$('question').value,
  reply:$('sol').disabled?'':$('reply').textContent,submitted:replyNote.current()?.query,model:replyNote.current()?.model,
  explanation:lastExplanation,definition,picking:picker.active(),
  sources:!$('stepExcerptPanel').hidden,attached:attached.map(s=>s.id)
}),saved=>{
  if (!saved || saved.concrete!==concrete) return;
  notes.restorePanel(saved.notes);
  if (saved.selection===null) analyzer.clear();
  const restored=analyzer.restore(saved.selection);
  if (restored && saved.explanation) {
    $('meaning').textContent=lastExplanation=saved.explanation;
    selectionNote.offer(selection.latex,lastExplanation);
  }
  $('question').value=saved.question||'';
  $('reply').textContent=saved.reply||'';
  if (saved.submitted) replyNote.offer(saved.submitted,saved.reply,saved.model);
  if (saved.picking && (restored || saved.selection===null)) {
    picker.toggle(true);
    const prior=saved.definition;
    if (prior && ['meaning','reply','definitionText','abstractParts','board','notesPanel'].includes(prior.item?.area)) {
      definition=prior;
      displayDefinition(prior.item,prior.answer);
    }
  }
  for (const item of allSources) if (saved.attached?.includes(item.id)) attach(item);
  if (saved.sources) $('sourcesToggle').click();
  openAsk(saved.ask);
},()=>scenario===scenarios[0]?gameId:gameId+'/'+scenarioId);
if (destination && eqRows.has(destination.eq)) jump(destination.eq);
bindQuickTour((selection,signal)=>ask('What does this part of the practice equation mean?',
  'sol',{kind:'tour',selection},signal));
