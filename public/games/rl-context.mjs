// Murphy, Reinforcement Learning: An Overview, §1.2.4, p. 19.
// The section is prose. These are illustrative formulas, not numbered equations in the book.
import {source as book} from './rl-murphy.mjs';
import {abstractSpan,concreteFormula,parseLatex} from '../assets/math-analyzer.mjs';

export const scenarioId='contextual-mdps';
export const title='1.2.4 Contextual MDPs';
export const source={
  id:'murphy-2025-124',title:book.title,author:book.author,edition:book.edition,
  url:book.url.split('#')[0]+'#page=19',section:'§1.2.4 · p. 19 · Contextual MDPs',
  basis:'book',kind:'quote',findText:'a hidden static parameter',
  text:'the dynamics and rewards of the environment depend on a hidden static parameter referred to as the context.',
  summary:'A game can generate a new level at the start of each episode. The learner must generalize across environments as well as across states. The unknown model parameters make this an epistemic POMDP. The equations here illustrate the prose.'
};
export const example={
  id:'wind-gap',title:'Jump or take the bridge?',section:'Worked example for §1.2.4',basis:'authored-illustration',
  summary:'Each level draws a hidden tailwind or headwind. A free, optional glider test and a jump have independent outcomes given that same wind, with the same crossing probability. A successful jump pays 6 in a tailwind or 10 in a headwind. A miss pays zero. The bridge guarantees the indicated payout. Changing the settings starts a new level. All numbers, the glider and the two routes are illustrative.'
};
const T=String.raw;
const prior='p(c)',state='s_t',action='a_t',next='s_{t+1}';
const world='w_t',transition=T`p_S(s_{t+1}\mid s_t,a_t,c)`;
const mean=T`R(s_t,a_t\mid c)`,payout=T`R(s_t,a_t,s_{t+1}\mid c)`,sumStates=T`\sum_{s_{t+1}}`;
const belief='b(c)',likelihood=T`p(y\mid c)`,joint=likelihood+prior;
const evidence=T`\sum_{d}p(y\mid d)p(d)`,sumContexts=T`\sum_c`;
const estimate=T`\mathbb{E}[r_t\mid s_t,a_t,y]`;
export const intro='Murphy describes a game that generates a new level for each episode. The notation below illustrates his description. The last two formulas apply it to a game with a hidden wind.';
export const introTerms={'new level':['ctx-draw','c'],'hidden wind':['ctx-state','c']};
const model={page:19,badge:'Model'},demo={page:19,badge:'Demo'};
export const equations=[
  {...model,id:'ctx-draw',name:'Draw one environment per episode',
   latex:T`c\sim p(c)`,links:[['c','transition']],
   explanation:'The game draws a hidden context from a common distribution when the episode starts. The context sets the rules for the entire level.',
   terms:{'hidden context':'c','common distribution':prior},
   aliases:['contextual MDP context hidden static parameter procedurally generated levels common distribution episodes random draw']},
  {...model,id:'ctx-state',name:'What stays hidden?',
   latex:world+'=('+state+',c)',links:[['c','transition']],ref:['ctx-draw','transition','Same context'],
   explanation:'The agent sees the current state but cannot see the context. Together they make up the full world state, so an ordinary move can change the visible state while the context stays fixed.',
   terms:{'current state':state,context:'c','full world state':world,'visible state':state},
   aliases:['epistemic POMDP hidden variable partially observed state unknown parameters model fixed static']},
  {...model,id:'ctx-transition',name:'Where does the same move lead?',
   latex:transition,links:[[transition,'signal']],
   explanation:'Hold the starting state and action fixed. The probability of reaching a particular next state can still differ across levels because the dynamics depend on the context.',
   terms:{'starting state':state,action,probability:transition,'next state':next,context:'c'},
   aliases:['transition distribution state transition probability dynamics change across environments']},
  {...model,id:'ctx-reward',name:'How much is that move worth?',
   latex:mean+'='+sumStates+transition+payout,links:[[mean,'weight'],[transition,'signal']],
   ref:['ctx-transition','signal','Transition above'],
   explanation:'For one fixed context, multiply each destination’s probability by its average payout and add the results. A different context can change both the chances of arrival and the payouts.',
   terms:{'fixed context':'c','destination’s probability':transition,'average payout':payout,add:sumStates,payouts:payout},
   aliases:['expected immediate reward rewards conditional mean payout average over next states']},
  {...demo,id:'ctx-belief',name:'What does one clue tell you?',
   latex:belief+T`=\frac{`+joint+'}{'+evidence+'}',links:[[prior,'transition']],
   explanation:'In our game, a glider flight gives a clue about the wind. Multiply each wind’s prior probability by the likelihood of that clue, then divide by the total to get the updated probability.',
   terms:{clue:'y','prior probability':prior,likelihood,divide:'/',total:evidence,'updated probability':belief},
   aliases:['Bayes rule posterior update belief state inference wind glider evidence likelihood normalization']},
  {...demo,id:'ctx-estimate',name:'Compare actions before the wind is revealed',
   latex:estimate+'='+sumContexts+belief+mean,links:[[mean,'weight']],ref:['ctx-reward','weight','Mean for one wind'],
   explanation:'At the same launch point, weight each wind’s mean reward by its updated probability. The resulting expected reward lets you compare a risky jump with a safe bridge.',
   terms:{'launch point':state,'mean reward':mean,'updated probability':belief,'expected reward':estimate,'risky jump':action,'safe bridge':action},
   aliases:['average over contexts expected reward decision jump bridge mixture choose action']}
];
export const reference={...source,equations:equations.map(({id,page,latex})=>({id,page,latex,basis:'illustrative notation'})),
  context:'Section 1.2.4 contains no equations. The first four displays formalize the prose using MDP notation from §1.2.2. The last two are an authored one-clue Bayesian example, not formulas printed by Murphy. The level is drawn once per episode from a common distribution. State and action are observed and the underlying context is fixed but hidden. The agent must generalize across MDPs, distinct from generalizing to unseen states within one MDP. A POMDP whose hidden component is the unknown model parameters is called epistemic. Murphy contrasts this with the observable context in contextual bandits and connects it to §1.2.6. In the example the launch state is fixed and uninformative, the glider gives the only pre-choice evidence, and taking the chosen action reveals the result. Do not infer the actual wind with certainty from a single clue.'};

export const glossary={
  c:['Context','The hidden setting that determines the transition and reward rules. The game samples it once when the level begins and keeps it fixed through the episode.'],
  d:['Context being summed over','A temporary name for each possible context in the denominator. It ranges over all possibilities while c names the particular context being evaluated.'],
  '∼':['Drawn from','Sample the context on the left from the probability distribution on the right, once per episode.'],
  p:['Probability model','Assigns probabilities to possible values or observations. Read the part following the vertical bar as the information given.'],
  w:['World state','The full state includes both what the agent can see and the hidden parameters of the environment.'],
  s:['Visible state','The part of the state the agent observes. In this example the launch point looks the same under either wind.'],
  t:['Time index','Counts steps within an episode. The visible state may change at the next step, but the context is shared across steps.'],
  a:['Action','The choice made from the current state. In this example you can jump or take the bridge.'],
  S:['Transition label','This subscript identifies a probability distribution over next states.'],
  R:['Mean reward','The three-input form averages the immediate payout given the destination. The two-input form also averages over possible destinations. Both use the specified context.'],
  r:['Realized reward','The points actually received at this step. The expectation averages over such outcomes before you act.'],
  y:['Observation','The clue you have about the hidden setting. In the game the glider either crosses or falls short. Skipping the test gives no evidence.'],
  b:['Belief about the context','A distribution over possible contexts after seeing the clue. The belief can change even though the actual wind stays fixed.'],
  '𝔼':['Expectation','The average reward for a given action, weighted by the probabilities of its possible outcomes.'],
  '∑':['Summation','Add one term for each possible value of the variable under the sum.'],
  '/':['Normalization','Divide the weight for one context by the sum of all context weights so the updated probabilities add to one.'],
  '∣':['Given','The items after the bar describe the conditions under which a probability or reward is evaluated.'],
  '=':['Equality','Both sides give the same quantity, written in different ways.'],
  '+':['Advance time','Add one to the current time index to refer to the next step.'],
  '1':['One step','The offset from the current time to the next step.'],
  ',':['Separator','Separates the entries of a pair or the inputs to a function.'],
  '(':['Opening parenthesis','Begins a pair or a list of inputs.'],
  ')':['Closing parenthesis','Ends a pair or a list of inputs.'],
  '[':['Start of expectation','The quantity being averaged appears inside the brackets.'],
  ']':['End of expectation','Closes the expression for the conditional average.']
};
const byId=new Map(equations.map(eq=>[eq.id,eq]));
export function contextualGloss(symbol,id,type,index) {
  if (symbol==='∑') return id==='ctx-reward'?
    ['Sum over destinations','Include the contribution from each possible next state in this environment.']:
    ['Sum over contexts','Include a term for every possible context, such as a tailwind and a headwind.'];
  if (symbol==='p') {
    const next=parseLatex(byId.get(id).latex).tokens[index+1]?.symbol;
    if (next==='S') return ['Transition distribution','The chances of each possible next state given the current state, action and hidden context.'];
    if (parseLatex(byId.get(id).latex).tokens[index+2]?.symbol==='y') return ['Likelihood','How likely the observed glider outcome would be in a particular wind.'];
    return ['Context distribution','The probabilities used to generate levels before the agent has seen any evidence.'];
  }
}
export const termGlosses={
  [prior]:['Prior probability','The chance that a new level has this context, before seeing the glider outcome.','probability','Function'],
  [state]:glossary.s,[action]:glossary.a,[world]:glossary.w,
  [next]:['Next state','Where the agent arrives after taking the action.'],
  [transition]:['Transition probability','The chance of reaching this particular destination given the current state, action and context.','probability','Function'],
  [payout]:['Payout for one destination','The average points for one action and one destination under this context.'],
  [mean]:['Mean for one context','The expected immediate reward for this action if the underlying context were known.'],
  [sumStates]:['Sum over destinations','Include all possible next states in the weighted average.','Operator','Summation'],
  [likelihood]:['Likelihood','The probability of this specific clue if the proposed context were true.','probability','Function'],
  [evidence]:['Probability of the clue','The sum of the prior-weighted likelihoods across all possible contexts.','probability','Sum'],
  [belief]:['Posterior probability','The revised chance of this context after incorporating the clue.','probability','Function'],
  [estimate]:['Expected reward','The mean payout for the selected action after averaging over the remaining uncertainty about the wind.','Number','Expectation']
};

export const controls=[
  ['prior','Tailwind at level start',10,90,5,50,'ratio','p','prior'],
  ['tail','Cross with a tailwind',55,95,5,80,'ratio','pₛ','tail-cross'],
  ['head','Cross with a headwind',5,45,5,20,'ratio','pₛ','head-cross'],
  ['bridge','Guaranteed bridge points',1,6,1,3,'binary','R','bridge']
];
export const defaults=Object.fromEntries(controls.map(([id,,,,,n])=>[id,n]));
export const headings={prior:'Level generator',tail:'Crossing chances',bridge:'Safe route'};
export const initialRole='jump';
export const resetTitle='Restore the original settings and draw a new level';

// Keep the unrevealed wind out of saved inputs and tutor requests.
export function createEpisode(values,random=Math.random) {
  let wind;
  function restart() {
    wind=random()*100<values.prior?'tail':'head';
    values.clue='none';
    values.result=null;
  }
  function act(action) {
    if (values.result) return;
    const crosses=()=>random()*100<values[wind];
    if (action==='test') {
      if (values.clue==='none') values.clue=crosses()?'crossed':'short';
    } else if (action==='bridge' || action==='jump') {
      const points=action==='bridge'?values.bridge:crosses()?(wind==='tail'?6:10):0;
      values.result={action,wind,points};
    }
  }
  restart();
  return {act,restart};
}

export function evaluate({prior,tail,head,bridge,clue='none'}) {
  const chanceA=tail/100,chanceB=head/100;
  const like=p=>clue==='none'?1:clue==='crossed'?p:1-p;
  const weightA=prior/100*like(chanceA),weightB=(100-prior)/100*like(chanceB);
  const beliefA=weightA/(weightA+weightB),beliefB=weightB/(weightA+weightB);
  const meanA=chanceA*6,meanB=chanceB*10;
  return {chanceA,chanceB,weightA,weightB,beliefA,beliefB,meanA,meanB,
    jump:beliefA*meanA+beliefB*meanB,bridge};
}

function role(key,latex,title,definition,ids,type='probability',kind='Function',types=[]) {
  return {key,latex,title,definition,type,kind,types,targets:ids.map(id=>abstractSpan(byId.get(id),latex))};
}
function branch(code,wind,prize) {
  const other=code==='head';
  const priorRole=role(other?'other-prior':'prior',prior,'Prior for a '+wind,
    'The chance of a '+wind+' when a level starts. Both possible winds together account for all levels.',['ctx-draw','ctx-belief']);
  function outcome(miss) {
    const r=role(code+(miss?'-miss':'-cross'),transition,(miss?'Fall short':'Cross')+' with a '+wind,
      'The probability that a jump or a test flight will '+(miss?'fall short':'clear the gap')+' in a '+wind+'. It also gives the likelihood of that particular glider result.',
      ['ctx-transition','ctx-reward']);
    r.targets.push(abstractSpan(byId.get('ctx-belief'),likelihood));
    return r;
  }
  return {
    prior:priorRole,cross:outcome(false),miss:outcome(true),
    prize:role(code+'-prize',payout,'Prize in a '+wind,'A successful jump in a '+wind+' earns '+prize+' points. This amount is fixed for that wind and destination.',['ctx-reward'],'Number','Function'),
    mean:role(code+'-mean',mean,'Mean jump reward in a '+wind,
      'The expected points from jumping if the wind is a '+wind+'. A miss earns zero, so only the successful crossing contributes.',['ctx-reward','ctx-estimate'],'Number','Function'),
    weight:role(code+'-weight',joint,'Weight for a '+wind,
      'The probability of both a '+wind+' and the observed clue. Before a test flight, this weight equals the prior.',['ctx-belief'],'probability','Product'),
    belief:role(code+'-belief',belief,'Current chance of a '+wind,
      'The probability of a '+wind+' given the evidence available when choosing a route. A test flight can change this estimate without changing the wind.',['ctx-belief','ctx-estimate'],'probability','Function',['Posterior'])
  };
}
const tailRoles=branch('tail','tailwind',6),headRoles=branch('head','headwind',10);
const missPay=role('miss-pay',payout,'Missed jump','A jump that falls short earns zero points in either wind.',['ctx-reward'],'Number','Function');
const noClue=role('no-clue',likelihood,'No test flight','Without a clue, each prior gets a neutral multiplier of one. Neither wind gains an advantage.',['ctx-belief'],'probability','Constant');
const bridgePay=role('bridge',mean,'Guaranteed bridge reward','The bridge gives the same number of points under either wind. Its expected payout therefore stays fixed as your belief changes.',['ctx-reward','ctx-estimate'],'Number','Function');
const jump=role('jump',estimate,'Expected jump reward','The average points from jumping, using your current chances for the two winds. An individual jump still pays the prize for its wind or zero.',['ctx-estimate'],'Number','Expectation',['Reward']);
const op=(key,latex,title,definition,id)=>role(key,latex,title,definition,[id],'Operator');
const states=op('over-states',sumStates,'Average over destinations','Multiply each payout by the chance of that destination and add the contributions.','ctx-reward');
const combine=op('combine',joint,'Weight the evidence','Multiply the chance of this wind by the probability of observing this clue under that wind.','ctx-belief');
const total=op('total',evidence,'Total weight','Add the two wind weights to get the probability of the observed evidence.','ctx-belief');
const normalize=op('divide','/',...glossary['/'],'ctx-belief');
const winds=op('over-winds',sumContexts,'Average over winds','Multiply the reward for each wind by its probability and add the contributions.','ctx-estimate');
const equal=role('equal','=',...glossary['='],['ctx-reward','ctx-belief','ctx-estimate'],'Logic','Equality');
const rounded=role('rounded','=','Rounded value','The abstract equality is exact. The displayed calculation rounds repeating decimals, while the model uses the unrounded values.',['ctx-belief','ctx-estimate'],'Logic','Approximation');

const times=T`\times`;
export const fmt=n=>String(+n.toFixed(4));
const num=(n,r)=>Object.assign([fmt(n),r],{rounded:Math.abs(Number(fmt(n))-n)>1e-10});
function line(id,ref,label,result,terms,display) {
  const relation=[...terms,result].some(t=>t.rounded)?[T`\approx`,rounded]:['=',equal];
  const formula=concreteFormula([...terms,relation,result]);
  if (display) formula.latex=display+relation[0]+result[0];
  return {id:'wind-'+id,ref,label,result:result[1],...formula};
}
const mix=(op,a,b,c,d)=>[a,[times,op],b,['+',op],c,[times,op],d];
export function workedLines(values) {
  const v=evaluate(values);
  function rows(code,wind,r,p,priorChance,prize,avg,weight,posterior) {
    const hit=num(p,r.cross),miss=num(1-p,r.miss),result=num(avg,r.mean);
    const cue=values.clue==='crossed'?hit:values.clue==='short'?miss:num(1,noClue);
    const w=num(weight,r.weight),b=num(posterior,r.belief);
    return {
      mean:line(code+'-pay','Jump',wind,result,mix(states,hit,num(prize,r.prize),miss,num(0,missPay))),
      evidence:line(code+'-evidence','Weight',wind,w,[cue,[times,combine],num(priorChance,r.prior)]),
      result,w,b
    };
  }
  const a=rows('tail','Tailwind',tailRoles,v.chanceA,values.prior/100,6,v.meanA,v.weightA,v.beliefA);
  const b=rows('head','Headwind',headRoles,v.chanceB,1-values.prior/100,10,v.meanB,v.weightB,v.beliefB);
  function posterior(id,label,{w,b:answer}) {
    return line(id,'Belief',label,answer,[w,['/',normalize],a.w,['+',total],b.w],
      T`\frac{`+w[0]+'}{'+a.w[0]+'+'+b.w[0]+'}');
  }
  const safe=num(v.bridge,bridgePay);
  return [a.mean,b.mean,a.evidence,b.evidence,posterior('tail-belief','Tailwind',a),posterior('head-belief','Headwind',b),
    line('jump','Mean','Jump',num(v.jump,jump),mix(winds,a.b,a.result,b.b,b.result)),
    line('bridge','Mean','Bridge',safe,mix(winds,a.b,safe,b.b,safe))];
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to) return line.roles[from];
  if (from===0 && (to===line.roles.length-1 || to===line.roles.length-3)) return line.result;
}
