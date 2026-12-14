import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';
import {equations,evaluate} from './rl-murphy.mjs';

// Source spans locate Murphy's actual notation. A rearranged or expanded term
// can have a different display formula while pointing back to that operation.
const T=String.raw;
const eq=Object.fromEntries(equations.map(e=>[e.id,e]));
const at=(id,latex)=>abstractSpan(eq[id],latex);
const value=T`V_\pi(s_0)`, reward=T`R(s_t,a_t)`, sum=T`\sum_{t=0}^T`;
const initial='p_0(s_0)', mean=T`\mathbb{E}_{p_0(s_0)}[V_\pi(s_0)]`;
const path=eq['1.2'].latex.split('=')[0];
const exp=at('1.1',T`\mathbb{E}`), horizon=at('1.1',sum);
const policy=at('1.2',T`\pi(a_0\mid s_0)`);
const rewardSpan=at('1.1',reward);
function role(key,latex,title,definition,targets,instance='',type='Number') {
  return {key,latex,title,definition,targets,instance,type,derived:false};
}
const expanded=(...args)=>({...role(...args),derived:true});
const pay=(key,instance)=>role(key,reward,'Reward function',
  'R assigns an immediate reward to a state and action. Each term in the time sum uses the state and action at that step.',[rewardSpan],instance);
const dryPay=pay('dry-pay','Dry state · outside action');
const wetPay=pay('wet-pay','Wet state · outside action');
const insidePay=pay('inside-pay','Either state · inside action');
const event=(key,latex,description,instance,targets)=>role(key,latex,'Action probability',description,targets,instance,'probability');
const actionDef='The policy assigns a probability to choosing an action given the current state.';
const initialProb=state=>role('initial-'+state,initial,'Initial-state probability',
  'The starting distribution gives the probability of each possible initial state. It weights that state’s policy value in the outer expectation.',[at('1.5',initial)],'Initial state · '+state,'probability');
const stateValue=state=>role('value-'+state,value,'Policy value',
  'The expected total reward for a fixed starting state under policy π. The expectation averages over the paths that can follow that start.',
  [at('1.1',value),at('1.5',value)],'Initial state · '+state);
const d0=initialProb('dry'),w0=initialProb('wet'),vd=stateValue('dry'),vw=stateValue('wet');
const eqValue=role('value-equality','=','Value identity',
  'The equality in 1.1 identifies the policy value with the expected sum of rewards conditional on the starting state.',[at('1.1','=')]);
const times=(r)=>[T`\times`,r], plus=r=>['+',r], same=r=>['=',r];
const bounds=r=>[['(',r],[')',r]];
const count=expanded('later-count','T','Number of later steps',
  'T is the last time index. After the initial step, the remaining indices run from one through T, so there are T more rewards.',[horizon],'','Integer');
const repeat=expanded('repeat',T`\sum_{t=1}^T`,'Sum over later steps',
  'This part of the time sum adds the expected rewards after the first step. When those expectations are identical, multiplication by the number of remaining steps gives the same sum.',[horizon]);
const timeSum=role('time-sum',sum,'Sum over time',
  'The summation adds rewards at different time steps along the same path, including both endpoints.',[horizon]);
const dayMean=expanded('day-mean',T`\mathbb{E}[R(s_t,a_t)]`,'Expected reward at one step',
  'The grouped expression is the mean reward at one time step, averaging over possible states and actions.',[exp,rewardSpan]);
const actionSum=expanded('action-sum',T`\sum_{a_t}\pi(a_t\mid s_t)R(s_t,a_t)`,'Average over actions',
  'For a given state, an expectation adds the reward contributions of the possible actions, each weighted by its probability.',[exp,policy,rewardSpan]);
const actionWeight=expanded('action-weight',T`\pi(a_t\mid s_t)R(s_t,a_t)`,'Probability-weighted reward',
  'The product weights an action’s immediate reward by the probability that the policy chooses it. This is one contribution to the expectation.',[exp,policy,rewardSpan]);
const laterPolicy=action=>expanded('later-policy-'+action,T`\pi(a_t\mid s_t)`,'Action probability',actionDef,
  ['1.3','1.4'].map((id,i)=>at(id,T`\pi(a_${i+1}\mid s_${i+1})`)),'Later step · '+action+' action','probability');
const laterWeather=expanded('later-weather',T`p_{\mathrm{env}}(o_t\mid\ldots)`,'Observation probability',
  'The environment gives the probability of the next observation given the preceding history. Here the observation determines the next state.',
  [at('1.2',T`p_{\mathrm{env}}(o_1\mid a_0)`),at('1.3',T`p_{\mathrm{env}}(o_2\mid a_1,o_1)`)],'Dry observation · later steps','probability');
const jointWeight=expanded('joint-weight',T`p(s_t)\pi(a_t\mid s_t)`,'Joint state and action probability',
  'The product combines the chance of reaching a state with the conditional chance of taking an action there. In this example the observation determines the state.',[exp,policy,...laterWeather.targets],'','probability');
const jointPay=expanded('joint-pay',T`p(s_t)\pi(a_t\mid s_t)R(s_t,a_t)`,'Weighted state and action reward',
  'Multiplying a joint probability by the corresponding reward gives that state and action’s contribution to the mean.',[exp,rewardSpan]);
const stateActionSum=expanded('state-action-sum',T`\mathbb{E}[R(s_t,a_t)]`,'Average over states and actions',
  'The expectation adds probability-weighted contributions from the possible state and action pairs at a single time step.',[exp,rewardSpan]);
const [openDay,closeDay]=bounds(dayMean);

const steps=['1.2','1.3','1.4'].map((id,i)=>{
  const action=T`\pi(a_${i}\mid s_${i})`;
  const history=['a_0','a_1,o_1','a_{1:2},o_{1:2}'][i];
  const weather=T`p_{\mathrm{env}}(o_${i+1}\mid ${history})`;
  const check=T`\delta(s_${i+1}=U(s_${i},a_${i},o_${i+1}))`;
  const product=action+weather+check;
  const target=at(id,product);
  const label=['Outside → wet','Inside → dry','Outside → dry'][i];
  const step='Step '+(i+1);
  return {
    id,label,
    action:event('action-'+i,action,actionDef,step+' · '+(i===1?'inside':'outside')+' action',[at(id,action)]),
    weather:role('weather-'+i,weather,'Observation probability',
      'The environment assigns a probability to the next observation, conditional on the action and any earlier observations shown after the bar.',
      [at(id,weather)],step+' · '+(i===0?'wet':'dry')+' observation','probability'),
    check:role('check-'+i,check,'State consistency indicator',
      'For discrete states, δ is one if the proposed next state equals the output of the update function U and zero otherwise. An inconsistent update rules out that path.',
      [at(id,check)],step,'{1, 0}'),
    combine:expanded('combine-'+i,action+weather,'Joint action and observation probability',
      'The adjacent factors multiply the probability of choosing an action by the conditional probability of the observation that follows it.',[at(id,action+weather)],step,'probability'),
    gate:expanded('gate-'+i,T`\times`+check,'Apply the state check',
      'The product includes the consistency indicator. It preserves the probability of a valid update and gives an inconsistent transition zero probability.',[at(id,check)],step),
    factor:{...role('factor-'+i,product,'One step of the path',
      'This factor combines the policy, the environment response and the state update. Multiplying the step factors gives the probability of the path.',[target],step,'probability'),
      fragments:[action,weather,check]},
    identity:expanded('factor-equality-'+i,'=','Step probability identity',
      'The equality evaluates one factor in the path distribution. It equates a conditional step probability with the product of the policy, observation and update terms.',[target],step)
  };
});
const joinStep=i=>role('continue-'+i,T`\times`,'Chain rule for probabilities',
  'The multiplication extends a path by one step. Each new factor is conditional on the history available at that point.',[at(steps[i].id,T`\times`)],'Continue at '+steps[i].id);
const pathRole=role('path',path,'Path probability',
  'The distribution under the expectation assigns a weight to each path given the starting state and policy. This example includes a final observation and state update after the last reward.',
  [at('1.1',path),at('1.2',path)],'','probability');
const pathEquality=role('path-equality','=','Path factorization',
  'The joint path probability equals the product of the successive conditional factors in 1.2 through 1.4.',[at('1.2','=')]);
const weightedState=expanded('weighted-state',T`p_0(s_0)V_\pi(s_0)`,'Weighted starting-state value',
  'Multiplication weights the value for one starting state by the probability of starting there. That product is one contribution to the outer expectation.',[at('1.5',mean)]);
const averageRole=role('average',mean,'Expected policy value',
  'The outer expectation averages the policy’s value over the distribution of starting states. This is the quantity maximized in 1.5.',[at('1.5',mean)],'Chosen policy');
const averageSum=expanded('average-sum',T`\sum_{s_0}p_0(s_0)V_\pi(s_0)`,'Average over starting states',
  'For discrete starting states, the outer expectation adds the weighted policy values for all possible starts.',[at('1.5',mean)]);
const averageEquality=expanded('average-equality','=','Evaluation of the objective',
  'The equality identifies a policy’s weighted average with its objective value. The maximization compares these values across policies.',[at('1.5',mean)]);
const dryCount=expanded('dry-count',T`\sum_{t=0}^T p(s_t=\mathrm{dry})`,'Expected visits to a state',
  'The sum of the probabilities of occupying a given state at each time is the expected number of visits to that state.',[horizon,exp],'State · dry');
const [openDry,closeDry]=bounds(dryCount);
const countAll=expanded('all-count','T+1','Number of reward terms',
  'The time sum includes both the initial step and the final index T. There are T plus one terms in that inclusive range.',[horizon],'','Integer');
const fixedPay=expanded('fixed-pay',T`\sum_{t=0}^T R(s_t,a_t)`,'Total reward',
  'When a policy earns the same reward in every state, the time sum simplifies to the number of steps times that reward.',[horizon,rewardSpan]);
const visitsPay=expanded('visits-pay',T`\mathbb{E}[\sum_{t=0}^T R(s_t,a_t)]`,'Expected total reward',
  'When only one state earns a nonzero reward, its expected visit count times that reward gives the expected return.',[exp,horizon,rewardSpan]);
export const optimum=role('optimum',T`\pi^*`,'Optimal policy',
  'A policy that maximizes the expected value over starting states. If several policies tie, any maximizer is optimal.',[at('1.5',T`\pi^*`),at('1.5',T`\operatorname{arg\,max}_\pi`)],'','Policy');

// A complete sum or product can have one name in the book. For an arbitrary
// fragment, keep the roles separate instead of inventing a symbolic identity.
export function groupedRole(line,from,to) {
  if (!line) return;
  const all=line.roles, span=all.slice(from,to+1);
  if (span.length===1) return span[0];
  if (from===0 && (to===all.length-1 || to===all.length-3)) return all.at(-1);
  if (span.length===3 && /^(action-weight|joint-weight|weighted-state|combine-\d+)$/.test(span[1].key))
    return span[1];
  if (span[0]===dayMean && span.at(-1)===dayMean) return dayMean;
  if (span.length===5 && span[3]===jointPay) return jointPay;
  if (span.length===7 && span[3]===actionSum) return actionSum;
  if (span.length===9 && span[5]===stateActionSum) return stateActionSum;
  if (span[0]===dryCount && span.at(-1)===dryCount && span.length===7) return dryCount;
  if (line.id==='outdoor' && from===1 && to===5) return dryCount;
}

export function workedLines(values) {
  const {x,d,q,inside,outside,dryValue,wetValue,average,factors,path:prob}=evaluate(values);
  const {pay,safe}=values;
  const results=[];
  function line(id,ref,label,...pairs) {
    const normal=pairs.map(([v,r])=>[typeof v==='number'?String(+v.toFixed(8)):v,r]);
    results.push({id,ref,label,...concreteFormula(normal)});
  }
  for (const wet of [false,true]) {
    const state=wet?'wet':'dry';
    const first=a=>event(!wet && a==='outside'?'action-0':'first-'+state+'-'+a,steps[0].action.latex,actionDef,
      (wet?'Wet':'Dry')+' start · '+a+' action',[policy]);
    line(state+'-start','1.1',wet?'Wet start':'Dry start',
      [x,first('outside')],times(actionWeight),[wet?0:pay,wet?wetPay:dryPay],plus(actionSum),
      [1-x,first('inside')],times(actionWeight),[safe,insidePay],plus(timeSum),
      [2,count],times(repeat),openDay,[x,laterPolicy('outside')],times(jointWeight),[q,laterWeather],
      times(jointPay),[pay,dryPay],plus(stateActionSum),[1-x,laterPolicy('inside')],times(actionWeight),
      [safe,insidePay],closeDay,same(eqValue),[wet?wetValue:dryValue,wet?vw:vd]);
  }
  steps.forEach((s,i)=>line('factor'+i,s.id,s.label,[i===1?1-x:x,s.action],times(s.combine),
    [i===0?1-q:q,s.weather],times(s.gate),[1,s.check],same(s.identity),[factors[i],s.factor]));
  line('joint','1.2–1.4','Path probability',[factors[0],steps[0].factor],times(joinStep(1)),
    [factors[1],steps[1].factor],times(joinStep(2)),[factors[2],steps[2].factor],same(pathEquality),[prob,pathRole]);
  line('total','1.5','Your mix',[d,d0],times(weightedState),[dryValue,vd],plus(averageSum),
    [1-d,w0],times(weightedState),[wetValue,vw],same(averageEquality),[average,averageRole]);
  line('outdoor','1.5','Always outside',openDry,[d,d0],plus(dryCount),[2,count],times(repeat),
    [q,laterWeather],closeDry,times(visitsPay),[pay,dryPay],same(averageEquality),
    [outside,{...averageRole,key:'outdoor-value',instance:'Policy · always outside'}]);
  line('indoor','1.5','Always inside',[3,countAll],times(fixedPay),[safe,insidePay],same(averageEquality),
    [inside,{...averageRole,key:'indoor-value',instance:'Policy · always inside'}]);
  return results;
}

