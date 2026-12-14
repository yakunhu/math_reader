// Murphy, Reinforcement Learning: An Overview, §1.2.2, pp. 18–19.
import {source as book} from './rl-murphy.mjs';
import {glossary as previous} from './rl-pomdp.mjs';
import {abstractSpan,concreteFormula,parseLatex} from '../assets/math-analyzer.mjs';

export const scenarioId='markov-decision-processes';
export const title='1.2.2 Markov decision process (MDPs)';
const page=n=>book.url.split('#')[0]+'#page='+n;
export const source={
  id:'murphy-2025-122',title:book.title,author:book.author,edition:book.edition,url:page(18),
  section:'§1.2.2 · pp. 18–19 · equations 1.18–1.21',basis:'book',kind:'quote',
  findText:'state transition matrix induced by the',text:'We usually define an MDP in terms of the state transition matrix induced by the world model',
  summary:'The agent observes the state directly. Murphy derives the transition probabilities and two expected rewards, then computes a trajectory probability under a policy.'
};
export const figure={
  id:'murphy-2025-122-figure',title:'Figure 1.3 · Three states, two actions',label:'Figure 1.3 ↗',url:page(18),
  section:'Figure 1.3 · p. 18',basis:'book',kind:'quote',
  findText:'Illustration of an MDP as a finite state machine',text:'Illustration of an MDP as a finite state machine (FSM).',
  summary:'Black arrows give transition probabilities. The two marked transitions have mean rewards of +5 and −1. All other transitions have mean reward zero.'
};
export const tabular={
  id:'murphy-2025-122-tabular',title:'Tabular models and planning',url:page(19),
  section:'§1.2.2 · p. 19 · before §1.2.3',basis:'book',kind:'quote',findText:'tabular representation',
  text:'When both sets are finite, we can represent these functions as look up tables',
  summary:'With a known finite model, dynamic programming can find an optimal policy. With an unknown model, an agent can learn from experience.'
};
export const sources=[source,figure,tabular];
// Each row lists P(S₀), P(S₁), P(S₂), followed by the mean reward on arrival in S₀.
// All other rewards in the figure are zero. The origin and action are state and action indices.
export const table=[
  [0,0,[.5,0,.5],0],[0,1,[0,0,1],0],
  [1,0,[.7,.1,.2],5],[1,1,[0,.95,.05],0],
  [2,0,[.4,0,.6],0],[2,1,[.3,.3,.4],-1]
];
export const example={
  id:'mdp-two-moves',title:'Two moves through Figure 1.3',section:'Illustration of §1.2.2',basis:'authored-illustration',
  summary:'The transition rows start at the values in Figure 1.3. Start in S₁ with certainty. Choose a₀ there with probability 0.6, then a₁ in S₀ with probability 0.8. On S₁ → S₀ under a₀, pay 10 or 0 with equal probability to reproduce the printed mean of +5. All other moves on this path pay zero. These payout and policy distributions are illustrative. Sliders use percentages and can change the model.'
};

const T=String.raw;
const noise=T`\epsilon_t^s`,world='W(s_t,a_t,'+noise+')';
const indicator=T`\mathbb{I}(s_{t+1}=`+world+')';
const average=T`\mathbb{E}_{`+noise+'}';
const transition=T`p_S(s_{t+1}\mid s_t,a_t)`;
const reward=T`p_R(r\mid s_t,a_t,s_{t+1})`,observed=reward.replace('(r','(r_t');
const conditional='R(s_t,a_t,s_{t+1})',expected='R(s_t,a_t)';
const sumRewards=T`\sum_{r}`,sumStates=T`\sum_{s_{t+1}}`;
const policy=T`\pi(a_t\mid s_t)`,start='p_0(s_0)',path=T`p(\tau)`;
const product=T`\prod_{t=0}^{T-1}`,step=policy+transition+observed;
const tuple='(s_t,a_t,r_t,s_{t+1})';
export const intro='In a Markov decision process (MDP), the agent sees the current state directly. Given that state and the action, knowing the earlier history tells you nothing more about the next state.';
export const introTerms={'current state':['mdp-observed','s_t'],action:['1.18','a_t'],'next state':['1.18','s_{t+1}']};
export const equations=[
  {id:'mdp-observed',badge:'p. 18',page:18,name:'What the agent sees',
   latex:'w_t=o_t=s_t',
   explanation:'In §1.2.1 the agent had to infer the world state from a clue. Here the observation gives the whole state, so the agent can use it directly to choose an action.',
   terms:{'world state':'w_t',observation:'o_t','whole state':'s_t',action:['1.18','a_t']},
   aliases:['fully observed Markov decision process MDP world observation POMDP']},
  {id:'1.18',page:18,name:'Where can the action take us?',
   latex:transition+'='+average+'['+indicator+']',links:[[transition,'transition']],
   explanation:'Even with the state in plain sight, a random disturbance can change where we land. The indicator scores one when the world model produces the proposed next state and zero otherwise, so its average gives the transition probability.',
   terms:{'random disturbance':noise,indicator:T`\mathbb{I}`,'world model':world,'next state':'s_{t+1}',average:average,'transition probability':transition},
   aliases:['state transition matrix dynamics system noise indicator expectation model W']},
  {id:'1.19',page:18,name:'Average the rewards for one transition',
   latex:conditional+'='+sumRewards+'r'+reward,links:[[conditional,'weight'],[reward,'signal']],
   explanation:'Suppose we know where the action took us. The environment can still pay different amounts, so multiply each possible reward by its probability and add the results.',
   terms:{'where the action took us':'s_{t+1}','possible reward':'r',probability:reward,add:sumRewards},
   aliases:['reward distribution conditional expectation expected immediate reward given next state']},
  {id:'1.20',page:18,name:'Average over the possible destinations',
   latex:expected+'='+sumStates+transition+conditional,links:[[transition,'transition'],[conditional,'weight']],
   ref:['1.19','weight','Mean from 1.19'],
   explanation:'Before we know the destination, weight each mean reward from 1.19 by the chance of reaching that state from 1.18. Their sum gives the expected reward for taking the action now.',
   terms:{destination:'s_{t+1}','mean reward':conditional,'chance of reaching that state':transition,sum:sumStates,'expected reward':expected,action:'a_t'},
   aliases:['marginal reward law of total expectation one step average transition probabilities']},
  {id:'mdp-step',badge:'p. 18',page:18,name:'Record one transition',
   latex:tuple,
   explanation:'The policy chooses an action in the current state. The environment determines the next state and pays a reward, which we record in the third slot.',
   terms:{policy:['1.21',policy],action:'a_t','current state':'s_t','next state':'s_{t+1}',reward:'r_t'},
   aliases:['transition tuple experience state action reward next state stochastic policy']},
  {id:'mdp-trajectory',badge:'p. 18',page:18,name:'Join transitions into a trajectory',
   latex:T`\tau=(s_0,a_0,r_0,s_1,a_1,r_1,s_2,\ldots,s_T)`,
   explanation:'Each arrival becomes the starting state for the next move. A trajectory with T actions contains T rewards and one extra state because we record both the start and the end.',
   terms:{arrival:'s_1',trajectory:T`\tau`,'T actions':'T',start:'s_0',end:'s_T'},
   aliases:['rollout path trajectory length horizon initial state final state']},
  {id:'1.21',page:18,name:'How likely is that exact trajectory?',
   latex:path+'='+start+product+step,links:[[transition,'transition'],[observed,'signal']],
   ref:['1.18','transition','Transition from 1.18'],
   explanation:'Begin with the chance of the starting state. At each step, multiply by the probabilities of choosing that action, reaching that next state and receiving that exact reward.',
   terms:{'chance of the starting state':start,'each step':product,'choosing that action':policy,'reaching that next state':transition,'receiving that exact reward':observed},
   aliases:['trajectory probability chain rule finite horizon product policy reward likelihood stochastic policy rollout']}
];
export const reference={...source,figure,tabular,table,equations:equations.map(({id,page,latex})=>({id,page,latex})),
  context:'Only 1.18–1.21 are numbered. The agent observes the full state. In control theory the environment is the plant, the agent is the controller, x and u denote state and action, and costs replace rewards. The trajectory starts at time 0 and takes T steps. Equation 1.21 uses reward probabilities, not expected rewards. The discrete formulas use sums and probabilities. Continuous models may require integrals and densities. Figure rows are [origin,action,[P(S0),P(S1),P(S2)],mean reward on arrival in S0]. Other branch means are zero. Capital S indices name states in the illustration, lowercase s indices mark time. The graph shows S1 under a0 reaching S0 with probability 0.70. Distinguish the illustrative policy and payouts from Figure 1.3.'};

export const glossary={
  ...previous,
  w:['World state','The actual state of the environment. The agent can observe it completely in this model.'],
  o:['Observation','The agent’s reading at this step reveals the whole state of the environment.'],
  s:['State','The current state summarizes everything about the past needed to predict the next state given the action. Its subscript marks the time.'],
  a:['Action','The choice made by the agent at the indicated time. The policy specifies how likely each choice is in the current state.'],
  t:['Time index','The current step, starting at zero. The next state is observed one step later.'],
  T:['Number of transitions','There are T actions, indexed from zero through T minus one. The state at time T is the final state in this path.'],
  S:['State label','This subscript marks the distribution over possible next states.'],
  R:['Expected reward','With three arguments, R averages over rewards for a given transition. With two, it also averages over possible destinations.'],
  r:['Reward','A possible amount paid by the environment. A time subscript identifies the amount received on that step.'],
  'ϵ':['State noise','A random input to the world model. It lets the same action in the same state lead to different destinations.'],
  'π':['Policy','A distribution over the actions the agent can choose in the current state.'],
  'τ':['Trajectory','One ordered record of the starting state and every action, reward and next state along a path.'],
  '∏':['Product over time','Multiply one factor for each step, starting at zero and ending at T minus one. Each factor includes an action, a transition and a reward probability.'],
  '∑':['Summation','Add one term for each possible value of the quantity below the sum.'],
  '0':['Starting index','Time starts at zero, before the first action.'],
  '1':['One step','Adding one to the current time moves us to the next step.'],
  '2':['Time two','This is the state reached after the second action.'],
  '+':['Next step','Add one to the time index to refer to the following state.'],
  '−':['Last action index','Subtract one because the first action is indexed by zero.'],
  '…':['Intervening steps','Continue recording actions, rewards and new states up to the state at time T.'],
  ',':['Separator','Separates inputs to a function or successive entries in a transition or trajectory.'],
  '(':['Opening parenthesis','Starts a list of function inputs, the event being tested or a sequence of recorded values.']
};
const byId=new Map(equations.map(eq=>[eq.id,eq]));
export function contextualGloss(symbol,id,type,index) {
  if (type==='Label' && symbol==='s') return ['State noise label','This superscript identifies the disturbance that affects the next state.'];
  if (type==='Label' && symbol==='R') return ['Reward label','The subscript R marks the distribution over possible reward amounts.'];
  if (symbol==='p') {
    const next=parseLatex(byId.get(id).latex).tokens[index+1].symbol;
    if (next==='S') return ['Transition distribution','How likely each next state is, given the current state and action.'];
    if (next==='R') return ['Reward distribution','How likely each reward amount is, given the starting state, action and destination.'];
    if (next==='(') return ['Trajectory probability','The probability of this entire path under the given policy and environment.'];
  }
  if (symbol==='=' && id==='1.18' && index>16) return ['Event test','Does the world model return the candidate next state? The indicator records one for yes and zero for no.'];
  if (symbol==='∑') return id==='1.19'?['Sum over rewards','Add the probability-weighted amounts for every possible reward.']:['Sum over next states','Add the contribution from each destination, including the possibility of staying in place.'];
  if (symbol==='1' && id==='mdp-trajectory') return ['Time one','This marks the step immediately after the first action.'];
  if (symbol==='1' && id==='1.21') return ['One step','Subtract one from T to obtain the index of the last action.'];
}
export const termGlosses={
  p_S:['Transition distribution','The distribution of next states for a specified starting state and action.','probability','Function'],
  w_t:glossary.w,o_t:glossary.o,a_t:glossary.a,r_t:glossary.r,
  s_t:['Current state','The state the agent observes before taking the current action.'],
  s_0:['Initial state','The state from which the trajectory begins, before any action.'],
  s_1:['First arrival','The state reached by the first action. The next action is chosen here.'],
  s_T:['Final state','The last recorded state, after T actions.'],
  's_{t+1}':['Next state','The state reached after applying the current action.'],
  [noise]:[...glossary['ϵ'],'Random variable','Variable'],
  [world]:[...glossary.W,'State','Function'],
  [average]:[...glossary['𝔼'],'Operator','Expectation'],
  [transition]:['Transition probability','The chance of this particular destination given the current state and action.'],
  [reward]:['Reward probability','The chance of this possible reward amount for the specified transition.'],
  [observed]:['Observed reward probability','The chance of the exact reward recorded on this step, given the transition.'],
  [conditional]:['Mean for one transition','Average the possible rewards when the starting state, action and destination are all specified.'],
  [expected]:['Mean for one action','Average the immediate reward across all possible destinations of the action from the current state.'],
  [sumRewards]:['Sum over rewards','Include every possible reward amount for this transition.','Operator','Summation'],
  [sumStates]:['Sum over destinations','Include each possible next state, weighted by its chance of occurring.','Operator','Summation'],
  [start]:['Starting probability','The probability that the trajectory begins in this particular state.'],
  [product]:[...glossary['∏'],'Operator','Product'],
  [policy]:['Action probability','How likely the policy is to choose this particular action given the current state.']
};

export const controls=[
  ['reach','Reach S₀ from S₁',0,90,5,70,'ratio','pₛ','reach'],
  ['pay','Receive 10 on arrival',0,100,5,50,'ratio','pᵣ','pay'],
  ['first','Choose a₀ in S₁',0,100,5,60,'ratio','π','first'],
  ['second','Choose a₁ in S₀',0,100,5,80,'ratio','π','second']
];
export const defaults=Object.fromEntries(controls.map(([id,,,,,n])=>[id,n]));
export const headings={reach:'Environment',first:'Policy'};
export const initialRole='action-mean';
export const resetTitle='Restore Figure 1.3 and the initial policy and payout probabilities';
export function evaluate({reach,pay,first,second}) {
  const toZero=reach/100,stay=.1,toTwo=(90-reach)/100;
  const hit=pay/100,miss=(100-pay)/100,mean=10*hit;
  const firstAction=first/100,secondAction=second/100;
  const stepOne=firstAction*toZero*hit;
  return {toZero,stay,toTwo,hit,miss,mean,actionMean:toZero*mean,firstAction,secondAction,
    stepOne,stepTwo:secondAction,pathProbability:stepOne*secondAction};
}

function role(key,latex,title,definition,ids,type='probability',types=[]) {
  return {key,latex,title,definition,type,types,
    targets:ids.map(id=>abstractSpan(byId.get(id),latex))};
}
const destination=(key,title,definition)=>role(key,transition,title,definition,['1.18','1.20','1.21']);
const reach=destination('reach','Reach S₀','The chance of reaching S₀ after taking a₀ in S₁. It weights the reward for this branch and also enters the probability of the path.');
const stay=destination('stay','Stay in S₁','The probability of returning to the starting state on the first move. This branch keeps a tenth of the probability.');
const other=destination('other','Reach S₂','The remaining chance of moving to S₂ after accounting for the chances of reaching S₀ and staying in S₁.');
const arrive=destination('arrive','Second move to S₂','Taking a₁ in S₀ always leads to S₂ in Figure 1.3.');
const hit=role('indicator-hit',indicator,'Reached S₀','The indicator is one on the branch that reaches the proposed destination, S₀.',['1.18'],'{1, 0}');
const miss=role('indicator-miss',indicator,'Did not reach S₀','The indicator is zero on either branch that ends somewhere other than S₀.',['1.18'],'{1, 0}');
const high=role('high','r','Positive reward','One possible reward amount on the first move into S₀. The illustration uses a payout of ten.',['1.19'],'Number');
const zero=role('zero','r','Zero reward','The other possible payout on that same transition. Its contribution to the average is zero.',['1.19'],'Number');
const pay=role('pay',reward,'Chance of receiving 10','The probability of a payout of ten given the first transition into S₀. This is also the chance of observing the specified reward in the first step of the trajectory.',['1.19']);
pay.targets.push(abstractSpan(byId.get('1.21'),observed));
const noPay=role('no-pay',reward,'Chance of receiving zero','The remaining probability after accounting for the positive payout on this transition.',['1.19']);
const mean=role('branch-mean',conditional,'Mean reward on arrival in S₀','The average payout conditional on taking a₀ from S₁ and reaching S₀. This is the quantity marked +5 at the initial settings.',['1.19','1.20'],'Number');
const empty=role('empty-mean',conditional,'Mean on the other branches','For the same starting state and action, the branches to S₁ and S₂ both have zero expected reward.',['1.19','1.20'],'Number');
const actionMean=role('action-mean',expected,'Expected reward for a₀ in S₁','The immediate reward averaged over all destinations, assuming the action has been chosen. The policy’s chance of choosing that action does not enter this average.',['1.20'],'Number');
const initial=role('start',start,'Starting probability','In this example the agent always starts in S₁.',['1.21']);
const first=role('first',policy,'First action probability','How likely the policy is to choose a₀ in S₁ at the start of the path.',['1.21']);
const second=role('second',policy,'Second action probability','How likely the policy is to choose a₁ after the first move reaches S₀.',['1.21']);
const noReward=role('certain-zero',observed,'Certain second reward','On the move from S₀ to S₂ under a₁, this example always pays zero. The probability of that reward is one.',['1.21']);
const stepRole=(key,title,definition)=>({...role(key,step,title,definition,['1.21']),kind:'Product',fragments:[policy,transition,observed]});
const firstStep=stepRole('step-one','First step probability','Given S₁, multiply the chances of choosing a₀, reaching S₀ and receiving ten in that order.');
const secondStep=stepRole('step-two','Second step probability','Given S₀, multiply the chances of choosing a₁, reaching S₂ and receiving zero in that order.');
const trajectory=role('path',path,'Trajectory probability','The chance of the entire two-step record, including both actions and both exact payouts. Multiply the initial probability by the two step probabilities.',['1.21']);
const averageNoise=role('average-noise',average,'Average over disturbances','Weight the indicator for each possible destination by the probability of the disturbances that lead there, then add.',['1.18'],'Operator');
const averageRewards=role('average-rewards',sumRewards,'Average over rewards','Multiply each reward amount by its probability for this transition and add the products.',['1.19'],'Operator');
const averageStates=role('average-states',sumStates,'Average over destinations','Weight each destination’s mean reward by its transition probability, then add the contributions.',['1.20'],'Operator');
const times=role('step-product',step,'Within a step','Multiply the policy, next-state and reward probabilities for the specified transition.',['1.21'],'Operator');
times.fragments=[policy,transition,observed];
const across=role('path-product',product,'Across steps','Multiply the successive step probabilities together with the probability of the initial state.',['1.21'],'Operator');
const equal=role('equals','=','Equality','The value on the right is the result of the calculation on the left.',['1.18','1.19','1.20','1.21'],'Logic');

// Keep the same roles as the worked calculations on the two rows visited by the path.
// The other four rows also point back to the same abstract state, action and functions.
const states=['S₀','S₁','S₂'],actions=['a₀','a₁'];
const stateRoles=states.map((name,i)=>role('from-'+i,'s_t','Starting state '+name,'The state occupied before the action in this row is taken.',['mdp-step'],'State'));
const actionRoles=actions.map((name,i)=>role('action-'+i,'a_t','Action '+name,'The choice made in the starting state. This row gives the possible outcomes once that choice is fixed.',['mdp-step'],'Action'));
const negative=role('negative',conditional,'Negative reward','The minus sign marks a penalty on the transition from S₂ to S₀ under a₁.',['1.19'],'Operator');
const tableRows=table.map(([s,a,probabilities,amount])=>{
  const focus=s===1 && a===0;
  const label=states[s]+' under '+actions[a],key='mdp-row-'+s+a;
  const weights=focus?[reach,stay,other]:states.map((name,i)=>
    (s===0 && a===1 && i===2) ? arrive : destination(key+'-to-'+i,'Reach '+name,'The chance of reaching '+name+' from '+label+'.'));
  const rewardRole=focus?mean:role(key+'-mean',conditional,'Mean on arrival in S₀','The average reward for reaching S₀ from '+label+'.',['1.19','1.20'],'Number');
  function cell(col,result,pairs) {
    return {id:key+'-'+col,ref:'Figure 1.3',label:label+' · '+col,result,...concreteFormula(pairs)};
  }
  return v=>{
    const chances=focus?[v.toZero,v.stay,v.toTwo]:probabilities;
    const n=focus?v.mean:amount;
    return [
      cell('from',stateRoles[s],[['S',stateRoles[s]],[String(s),stateRoles[s],'_']]),
      cell('action',actionRoles[a],[['a',actionRoles[a]],[String(a),actionRoles[a],'_']]),
      ...chances.map((p,i)=>cell('to-'+i,weights[i],[[p.toFixed(2),weights[i]]])),
      probabilities[0]===0?null:cell('mean',rewardRole,[...(n<0?[['-',negative]]:[]),[String(+Math.abs(n).toFixed(3)),rewardRole]])
    ];
  };
});
export function tableLines(values) {
  const v=evaluate(values);
  return tableRows.map(row=>row(v));
}

export function workedLines(values) {
  const v=evaluate(values);
  // Four inputs step by 0.05, so eight decimal places cover even the full product.
  const num=(n,r)=>[String(+n.toFixed(8)),r];
  const mul=op=>[T`\times`,op];
  const line=(id,ref,label,result,terms)=>({id,ref,label,result:result[1],...concreteFormula([...terms,['=',equal],result])});
  const mix=(op,...pairs)=>pairs.flatMap(([x,y],i)=>[...(i?[['+',op]]:[]),x,mul(op),y]);
  const a=num(v.toZero,reach),b=num(v.stay,stay),c=num(v.toTwo,other),q=num(v.hit,pay);
  const branch=num(v.mean,mean),one=num(v.stepOne,firstStep),two=num(v.stepTwo,secondStep);
  return [
    line('mdp-chance','1.18','Reach S₀',a,mix(averageNoise,[a,num(1,hit)],[b,num(0,miss)],[c,num(0,miss)])),
    line('mdp-branch','1.19','Given S₀',branch,mix(averageRewards,[num(10,high),q],[num(0,zero),num(v.miss,noPay)])),
    line('mdp-action','1.20','Given a₀ in S₁',num(v.actionMean,actionMean),mix(averageStates,[a,branch],[b,num(0,empty)],[c,num(0,empty)])),
    line('mdp-first','1.21','First step',one,[num(v.firstAction,first),mul(times),a,mul(times),q]),
    line('mdp-second','1.21','Second step',two,[num(v.secondAction,second),mul(times),num(1,arrive),mul(times),num(1,noReward)]),
    line('mdp-path','1.21','Whole path',num(v.pathProbability,trajectory),[num(1,initial),mul(across),one,mul(across),two])
  ];
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to) return line.roles[from];
  if (from===0 && (to===line.roles.length-1 || to===line.roles.length-3)) return line.result;
}
