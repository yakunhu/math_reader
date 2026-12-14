import * as ads from './rl-bandits.mjs';
import * as belief from './rl-belief.mjs';
import {fmt} from './rl-bandit-common.mjs';

function heading(el,title,label,url) {
  const node=el('div','section-row');
  node.append(el('h2','',title),Object.assign(el('a','example-source',label+' ↗'),{href:url,target:'_blank',rel:'noopener'}));
  return node;
}
function metric(el,alias,key,caption,text) {
  const number=el('button','',text);
  alias(number,key,caption+' '+text);
  return number;
}
function rerender(root,refresh,selector) {
  refresh();
  root.querySelector(selector)?.focus({preventScroll:true});
}
export function renderBanditSummary(root,{el,prose,linkAbstract}) {
  root.classList.add('context-model');
  root.querySelector('.sheet-heading h2').textContent='From context to clicks';
  const section=el('section','book-example mdp-summary');
  const clinical=prose('Murphy also describes a clinical trial. Patient features supply the context, the treatment assignment is the action, and the recorded outcome provides feedback about that choice.');
  linkAbstract(clinical,{context:['ad-see','o_t'],action:['ad-draw','a_t']});
  const learning=prose('In both settings the next context arrives independently, but the agent’s belief about the reward function changes as it sees results. Section 1.2.6 shows how to update that belief.');
  linkAbstract(learning,{'next context':['ad-draw','w_t'],'reward function':['ad-reward','R(o,a)']});
  section.append(el('h3','','What else can be a context?'),clinical,learning);
  root.append(section);
}

// Small editorial illustrations for the two types of page in the example.
const thumbnail=kind=>'<svg viewBox="0 0 154 88" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+(kind==='trail'?
  `<path fill="#badad9" d="M0 0H154V88H0Z"/><circle cx="106" cy="22" r="14" fill="#fff1b0"/>
  <path fill="#648e94" d="M0 62L46 11L85 51L117 31L154 62V88H0Z"/>
  <path fill="#f5fbef" d="M26 33L46 11L66 32L51 27L43 33L38 27Z"/>
  <path fill="#386967" d="M0 41Q39 44 89 62L154 36V88H0Z"/>
  <path fill="#83a263" d="M0 71Q55 50 154 69V88H0Z"/>
  <path fill="#f5d697" d="M72 59Q95 64 78 70T83 88H54Q39 77 69 70T72 59Z"/>
  <path fill="#214f47" d="M9 73L20 52H15L25 32L35 52H30L41 73ZM116 72L127 48H122L134 23L146 48H141L153 72Z"/>`:
  `<path fill="#f2d4b0" d="M0 0H154V88H0Z"/><path d="M14 0V88M25 0V88M140 0V88" stroke="#cd7956" opacity=".48" stroke-width="5"/>
  <ellipse cx="78" cy="50" rx="43" ry="38" fill="#c59972"/><circle cx="78" cy="43" r="41" fill="#fff8dc"/>
  <circle cx="78" cy="43" r="33" fill="#376960"/><circle cx="78" cy="43" r="29" fill="#ee9c46"/>
  <path d="M62 33Q87 18 95 38T69 61Q52 51 70 42T86 46" fill="none" stroke="#ffe7a9" stroke-width="5" stroke-linecap="round"/>
  <path d="M80 43Q61 44 62 30Q76 30 80 43Q81 26 94 27Q96 41 80 43Z" fill="#407846"/>
  <g fill="#ae4935"><circle cx="42" cy="63" r="10"/><circle cx="54" cy="73" r="9"/></g>
  <path d="M33 54Q47 46 51 60Q40 61 33 54Z" fill="#347251"/><path d="M129 43V80" stroke="#785642" stroke-width="6"/><ellipse cx="129" cy="28" rx="9" ry="17" fill="#977050"/>`)+'</svg>';

export function renderBandits(root,v,lines,{el,workedProse,numericalRow,alias,refresh}) {
  const result=ads.evaluate(v),pct=n=>fmt(n*100)+'%';
  const top=el('section','book-example');
  top.append(heading(el,'Which ad fits each page?','Based on p. 20',ads.sources[1].url),
    workedProse('Choose an ad for each page. The traffic split stays fixed when you switch ads, while your click-through rate can change. All rates here are illustrative.',
      {'traffic split':'mix','your click-through rate':'chosen'}));
  const pair=el('div','bandit-pair');
  for (const [key,name,portion,share] of [['trail','Trail guides',v.mix,'mix'],['recipe','Recipes',100-v.mix,'remaining']]) {
    const card=el('section','ad-card'),header=el('div','ad-header'),art=el('div','ad-thumbnail');
    art.innerHTML=thumbnail(key);
    const title=el('div');
    title.append(el('h3','',name),metric(el,alias,share,name+' traffic',portion+'% of visits'));
    header.append(art,title);
    card.append(header);
    for (const ad of ['Boots','Pans']) {
      const item=el('div','ad-choice'),button=el('button','',ad);
      button.setAttribute('aria-label',name+' · show '+ad.toLowerCase());
      button.setAttribute('aria-pressed',String(v[key]===ad));
      button.dataset.pick=key+ad;
      button.onclick=()=>{
        v[key]=ad;
        rerender(root,refresh,'[data-pick="'+key+ad+'"]');
      };
      const k=key+ad;
      item.append(button,metric(el,alias,k,name+' · '+ad,v[k]+'% CTR'));
      card.append(item);
    }
    pair.append(card);
  }
  const scores=el('div','bandit-scores goal-measures wind-measures');
  scores.setAttribute('aria-live','polite');
  const fixed=result.boots>=result.pans?'boots':'pans';
  for (const [label,key] of [['Your choices','chosen'],['Best fixed',fixed],['Best by page','optimal']]) {
    const cell=el('div');
    cell.append(el('span','small-label',label),metric(el,alias,key,label,pct(result[key])));
    scores.append(cell);
  }
  top.append(pair,scores);
  const fixedRows=el('section','book-example'),chosenRows=el('section','book-example');
  const [boots,pans,chosen,best]=lines.map(numericalRow);
  fixedRows.append(el('h3','','What if every visitor saw the same ad?'),
    workedProse('Weight the trail guide rate and the recipe rate by their shares of visits. The first row always shows boots and the second always shows pans.',
      {'trail guide rate':'trailBoots','recipe rate':'recipeBoots','always shows boots':'boots','always shows pans':'pans'}),boots,pans);
  chosenRows.append(el('h3','','Use the page as context'),
    workedProse('Your policy uses the ad you picked on each page. The best policy uses the higher click rate on each page, even if both pages favor the same ad.',
      {'Your policy':'chosen','best policy':'optimal'}),chosen,best);
  const verdict=result.chosen===result.optimal?'Your choices maximize expected clicks at this traffic mix.':
    result.chosen>result.bestFixed?'Your choices beat both fixed ads, but another combination earns more clicks.':
    result.chosen===result.bestFixed?'Your choices match the best fixed ad. Using the page can improve the average here.':
    'Your choices earn fewer clicks on average than the best fixed ad.';
  chosenRows.append(workedProse(verdict+' In a real bandit you see feedback only for the ad you show.',{},'path-note'));
  root.replaceChildren(top,fixedRows,chosenRows);
}

export function renderBeliefSummary(root,{el,prose,linkAbstract}) {
  root.classList.add('context-model');
  const section=el('section','book-example mdp-summary');
  const a=el('a','belief-figure');
  Object.assign(a,{href:belief.figure.url,target:'_blank',rel:'noopener'});
  a.append(Object.assign(el('img'),{src:'assets/'+belief.figure.image,alt:belief.figure.summary}));
  const text=prose('The blue curve starts flat and the orange curve starts centered. A success shifts the chosen arm’s density to the right, while a failure shifts it to the left.');
  linkAbstract(text,{success:['bs-shapes','N_t^1(a)'],failure:['bs-shapes','N_t^0(a)']});
  section.append(el('h3','','Figure 1.4 · How evidence changes each arm'),a,text);
  root.append(section);
  const end=el('section','book-example mdp-summary');
  const note=prose('Solving the belief state MDP accounts for the benefit of learning as well as the immediate payoff. Murphy points to upper confidence bounds and Thompson sampling as ways to balance exploration and exploitation.');
  linkAbstract(note,{'belief state':['bs-state',String.raw`\mathbf{b}_t`]});
  end.append(el('h3','','How does this guide a choice?'),note,prose('For a full MDP, uncertainty can also concern the transition model. Then the agent tracks what it has learned about both rewards and where actions lead.'));
  root.append(end);
}

// Use the integer-shape beta normalizer in log space so a long run of evidence
// does not overflow. Include the mode when sampling narrow densities.
export function densityCurve(a,b) {
  const p=a-1,q=b-1;
  let logC=Math.log(p+q+1);
  for (let i=1;i<=Math.min(p,q);i++) logC+=Math.log((Math.max(p,q)+i)/i);
  const points=Array.from({length:141},(_,i)=>i/140);
  if (p && q) points.push(p/(p+q));
  return points.sort((x,y)=>x-y).map(x=>[x,Math.exp(logC+(p?p*Math.log(x):0)+(q?q*Math.log1p(-x):0))]);
}
function plot(el,arm,curves) {
  // Use the same scale for an arm's prior and posterior. Pulling the other
  // arm must leave this graph unchanged, even when its neighbor gets taller.
  const peak=Math.max(1.5,...[...curves.start,...curves.current].map(([,y])=>y));
  const node=el('div','belief-plot');
  const path=curve=>curve.map(([x,y],i)=>(i?'L':'M')+fmt(16+x*268)+' '+fmt(106-94*y/peak)).join('');
  const current=path(curves.current),mean=16+268*arm.mean;
  node.innerHTML=`<svg viewBox="0 0 300 131" role="img" aria-label="Arm `+arm.id+`. Beta density before and after observations. Horizontal axis is success probability.">
    <path d="M16 12V106H284M150 12V106M284 12V106" fill="none" stroke="#cadaD4" stroke-width="1"/>
    <path fill="currentColor" opacity=".15" d="`+current+`L284 106H16Z"/>
    <path fill="none" d="`+path(curves.start)+`" stroke="#718687" stroke-width="1.8" stroke-dasharray="5 4"/>
    <path fill="none" d="`+current+`" stroke="currentColor" stroke-linecap="round" stroke-width="2.8"/>
    <path stroke="currentColor" stroke-dasharray="2 3" d="M`+mean+` 10V106"/>
    <circle cx="`+mean+`" cy="106" r="4" fill="currentColor"/>
    <g text-anchor="middle" font-size="11" font-family="system-ui" fill="#426164"><text x="16" y="123">0</text><text x="150" y="123">0.5</text><text x="284" y="123">1</text></g>
    </svg>`;
  return node;
}
export function renderBelief(root,v,lines,{el,workedProse,numericalRow,alias,refresh}) {
  const {arms,nextRound}=belief.evaluate(v);
  const curves=arms.map(a=>({start:densityCurve(a.priorA,a.priorB),current:densityCurve(a.alpha,a.beta)}));
  const top=el('section','book-example');
  top.append(heading(el,'What have you learned about each arm?','Figure 1.4',belief.figure.url),
    workedProse('Record a success or failure for either arm. Each curve shows which success probabilities are plausible. The dots mark the predicted chance of success for arm 1 and arm 2.',
      {'arm 1':'mean-1','arm 2':'mean-2'}));
  const legend=el('div','belief-legend');
  legend.append(el('span','','Prior'),el('span','','Current belief'),el('span','','Mean'));
  const pair=el('div','bandit-pair');
  function history(trials,key) {
    v.trials=trials;
    rerender(root,refresh,'[data-observe="'+(trials.length?key:'11')+'"]');
  }
  for (const arm of arms) {
    const {id,mean,wins,losses}=arm;
    const card=el('section','belief-card'),title=el('div','section-row');
    title.append(el('h3','','Arm '+id),metric(el,alias,'mean-'+id,'Next success',fmt(mean*100)+'%'));
    const buttons=el('div','belief-options');
    for (const [name,index,role,n] of [['Success',1,'wins-',wins],['Failure',0,'losses-',losses]]) {
      const box=el('div'),pick=el('button','','+ '+name);
      const key=String(id)+index;
      pick.dataset.observe=key;
      pick.setAttribute('aria-label','Arm '+id+' · '+name);
      pick.onclick=()=>history([...v.trials,key],key);
      box.append(pick,metric(el,alias,role+id,'Arm '+id+' · '+name,n));
      buttons.append(box);
    }
    card.append(title,plot(el,arm,curves[id-1]),buttons);
    pair.append(card);
  }
  const track=el('div','belief-log'),actions=el('div','belief-actions');
  actions.append(el('strong','','Before pull '+nextRound));
  for (const [name,key] of [['Undo','undo'],['Clear pulls','clear']]) {
    const button=el('button','',name);
    button.dataset.observe=key;
    button.disabled=!v.trials.length;
    button.onclick=()=>history(key==='undo'?v.trials.slice(0,-1):[],key);
    actions.append(button);
  }
  track.append(actions);
  const events=el('div','belief-events');
  events.setAttribute('aria-live','polite');
  if (!v.trials.length) events.append(el('span','','No pulls yet. Both curves show the prior.'));
  for (const code of v.trials) {
    const success=code[1]==='1';
    const chip=el('span','arm'+code[0],'Arm '+code[0]+(success?' ✓':' ×'));
    chip.title=chip.ariaLabel='Arm '+code[0]+(success?' success':' failure');
    events.append(chip);
  }
  track.append(events);
  top.append(legend,pair,track);
  const rows=lines.map(numericalRow);
  const details=arms.map(({id})=>{
    const box=el('section','book-example');
    box.append(el('h3','','Arm '+id+' · Update and predict'),
      workedProse('Add successes to the first prior shape and failures to the second. Divide the updated first shape by the sum of both updated shapes to get the next success probability.',
        {successes:'wins-'+id,'first prior shape':'prior-a'+id,failures:'losses-'+id,second:'prior-b'+id,'updated first shape':'alpha-'+id,'next success probability':'mean-'+id}),
      ...rows.slice(3*(id-1),3*id));
    return box;
  });
  top.append(workedProse('These updates follow Figure 1.4. Equation 1.26 prints the success and failure counts in the opposite order. Each plot scales its height independently.',{},'path-note'));
  root.replaceChildren(top,...details);
}
