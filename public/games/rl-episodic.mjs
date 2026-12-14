// Murphy, Reinforcement Learning: An Overview, §1.1.2, pp. 14–15.
import {source as book} from './rl-murphy.mjs';
import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';

export const scenarioId='episodic-vs-continual-tasks';
export const title='1.1.2 Episodic vs continual tasks';
const page=n=>book.url.split('#')[0]+'#page='+n;
export const source={
  id:'murphy-2025-112',title:book.title,author:book.author,edition:book.edition,url:page(14),
  section:'§1.1.2 · pp. 14–15 · equations 1.6–1.9',basis:'book',kind:'quote',
  findText:'Episodic vs continual tasks',
  text:'The episode length is in general random.',
  summary:'An episode ends at a terminal state. A continual task can run indefinitely. Equations 1.6–1.9 connect the discounted return from one trajectory to the value of a policy.'
};
export const example={
  id:'murphy-2025-112-discount',title:'Two uses of the discount factor',url:page(15),
  section:'§1.1.2 · p. 15 · after equation 1.9',basis:'book',kind:'quote',
  findText:'plays two roles',text:'The discount factor γ plays two roles.',
  summary:'Murphy compares a reward of 1 after 15 and 17 steps at γ = 0.99. For the separate stopping example, each step lasts 0.1 seconds and γ = 0.95. Reset restores both examples.'
};
export const intro='A chatbot conversation is episodic. It can last a different number of turns each time, but once it ends, no more rewards arrive. A continual task can run indefinitely, so we can measure average reward per step or discount future rewards.';
const T=String.raw;
const power=T`\gamma^k`, term=T`\gamma^{T-t-1}r_{T-1}`;
const mean=T`\mathbb{E}[N]`, stop=T`1-\gamma`, duration=T`\tau`, tick=T`\Delta t`;
const lifetime=T`1/(1-\gamma)`;
export const introTerms={'number of turns':['p15','N'],rewards:['1.6','r'],discount:['1.6',T`\gamma`]};
export const equations=[
  {id:'1.6',page:14,name:'Return from now until the episode ends',
   latex:T`G_t\triangleq r_t+\gamma r_{t+1}+\gamma^2 r_{t+2}+\cdots+\gamma^{T-t-1}r_{T-1}`,
   links:[['G_t','return'],[term,'discount']],ref:['1.7','discount','Sum in 1.7'],
   explanation:'Add up the rewards from now until the episode ends. Each step of delay adds one factor of γ.',
   terms:{'Add up':'+',rewards:'r','episode ends':'T',delay:['1.7','k'],γ:T`\gamma`},
   aliases:['episodic vs continual tasks chatbot episode variable length absorbing terminal state finite horizon average reward','discounted return reward to go gamma terminal reward 15 17 steps delay']},
  {id:'1.7',page:14,name:'The same return in two sums',
   latex:T`=\sum_{k=0}^{T-t-1}\gamma^k r_{t+k}=\sum_{j=t}^{T-1}\gamma^{j-t}r_j`,
   links:[[T`\gamma^k r_{t+k}`,'discount'],[T`\gamma^{j-t}r_j`,'discount']],ref:['1.6','discount','Last term of 1.6'],
   explanation:'Equation 1.7 counts that delay in two equivalent ways, starting from zero or using the reward’s actual time index.',
   terms:{delay:'k',zero:'0','actual time index':'j'},
   aliases:['summation change of index reindex j k time offset discount factor discounting']},
  {id:'1.8',page:15,name:'One reward plus the remaining return',
   latex:T`G_t=r_t+\gamma(r_{t+1}+\gamma r_{t+2}+\cdots)=r_t+\gamma G_{t+1}`,
   links:[['G_t','return'],[T`\gamma G_{t+1}`,'discount']],ref:['1.6','return','Return from 1.6'],
   explanation:'Take out the immediate reward. Every remaining term has at least one factor of γ, and removing one leaves the return starting at the next step.',
   terms:{'immediate reward':'r_t',γ:T`\gamma`,'return starting at the next step':'G_{t+1}'},
   aliases:['recursive relationship recursion immediate reward future reward next step myopic']},
  {id:'1.9',page:15,name:'Value under a policy',
   latex:T`V_\pi(s_t)=\mathbb{E}[G_t\mid\pi]`,
   links:[['G_t','return']],ref:['1.8','return','Return from 1.8'],
   explanation:'One run gives one return. Even from the same state, a policy can lead to different runs, so equation 1.9 averages their returns.',
   terms:{'one return':'G_t',state:'s_t',policy:T`\pi`,averages:T`\mathbb{E}`,returns:'G_t'},
   aliases:['value function expected reward to go conditional expectation policy value']},
  // The chapter gives γ = 1 − 1/T in prose. Use a distinct random length N
  // here to avoid conflating its mean with the observed cutoff T in 1.6.
  {id:'p15',badge:'p. 15',page:15,name:'Expected duration · derived from the text',
   explanation:'Murphy also interprets γ as the chance of continuing for another step. With the same stopping chance at each step, the expected number of steps is the reciprocal of that chance.',
   terms:{γ:T`\gamma`,'chance of continuing':T`\gamma`,'stopping chance':stop,'expected number of steps':mean,reciprocal:lifetime},
   latex:T`\mathbb{E}[N]=1/(1-\gamma),\tau=\mathbb{E}[N]\Delta t`,
   links:[[stop,'discount']],aliases:['time horizon stopping probability continuation survival lifetime seconds 0.95 0.1 2 expected steps duration discount factor']}
];
export const reference={...source,equations:equations.map(({id,latex})=>({id,latex})),examples:example.summary,
  context:'An episode ends in an absorbing state with zero subsequent rewards. Its length can be random, as in a chatbot conversation. A known fixed length is a finite horizon. A continual task may use long-run average reward. G_t = 0 at and after T. With bounded rewards and γ < 1 even infinite discounted returns converge. γ = 0 leaves immediate reward only. γ = 1 is fine for a finite episode. The two delays are exponents k, with no earlier rewards. The unnumbered p15 relation rewrites the book’s γ = 1 − 1/T under constant stopping probability. N counts steps including the terminating step, Δt is seconds per step, τ the mean duration. The equal-chance illustration of 1.9 is an added assumption, not part of Murphy’s examples.'};

export const glossary={
  G:['Return (reward-to-go)','Gₜ adds the rewards from time t onward, discounting each reward by its delay. At and after the terminal state, the return is zero.'],
  t:['Current time','The time step from which we are measuring future rewards. The reward at this step has no delay.'],
  T:['End of the episode','The terminal state is first reached at T. The last reward in the sum is indexed T − 1. When T is fixed and known in advance the task has a finite horizon.'],
  r:['Reward','The reward received at the indicated step. Murphy writes it as the reward function evaluated at the state and action for that step.'],
  'γ':['Discount factor','Each step of delay multiplies the weight of a reward by γ. Zero keeps only the immediate reward. One gives every reward in a finite episode equal weight. With bounded rewards, a discount below one keeps the infinite sum finite.'],
  k:['Steps of delay','Count forward from the current time. A reward at time t + k is discounted k times.'],
  j:['Reward time','The time at which the reward arrives. Subtract t to get its delay, so j − t and k are the same count.'],
  V:['Policy value','The average discounted return from this state when the agent follows the specified policy.'],
  'π':['Policy','The rule the agent uses to choose actions. It determines which runs are likely, together with the environment.'],
  s:['Agent state','The information the agent uses at the current time to decide what to do next.'],
  '𝔼':['Expectation','Average the possible outcomes, weighting each by how likely it is. Here the outcomes are returns under the policy.'],
  '∣':['Given the policy','The average uses the probabilities of runs that result when the agent follows the specified policy.'],
  '∑':['Sum over steps','Start at the lower index and add one discounted reward for every index through the upper bound, including both ends.'],
  '≜':['Defined as','The expression on the right defines the return on the left.'],
  '=':['Equality','Both expressions give the same quantity. In a lower summation limit this sets the first index.'],
  '+':['Addition','Add reward contributions. In a time index, adding an offset moves that many steps forward.'],
  '−':['Subtraction','Subtracting the current time gives the delay. Subtracting one from T identifies the last reward index.'],
  '⋯':['Continuing terms','Repeat the same discounting pattern for the intervening rewards until the episode ends.'],
  '0':['Zero delay','The first term is the current reward. Its weight is one, including when the discount factor is zero.'],
  '1':['One step','In a time index, one moves the index forward or back by a single step.'],
  '2':['Two steps','A reward two steps in the future receives two factors of the discount.'],
  '(':['Opening parenthesis','Begin a group or the input to a function. In 1.8 the outer discount multiplies the entire group.'],
  ')':['Closing parenthesis','End a group or the input to a function.'],
  '[':['Opening bracket','Begin the quantity whose expectation is being taken.'],
  ']':['Closing bracket','End the expression being averaged.'],
  N:['Random episode length','The number of steps taken up to and including the terminating step under a constant stopping probability.'],
  'τ':['Expected duration','The mean number of steps multiplied by the time per step. Individual episodes can be longer or shorter.'],
  'Δ':['Step duration','Δt is the elapsed time for one step, measured in seconds here.'],
  '/':['Division','The reciprocal of the per-step stopping probability gives the expected number of steps.'],
  ',':['Two related results','The first expression gives the mean length in steps. The second converts it to elapsed time.']
};
export const termGlosses={
  r_t:['Immediate reward','The reward at the current step. It has no delay, so it enters the return at full weight.'],
  G_t:glossary.G,
  'G_{t+1}':['Next return','The sum of discounted rewards starting one step later. Multiplying it by γ expresses that return in today’s terms.'],
  s_t:['Current state','The state at time t from which we compare possible runs under the same policy.'],
  [stop]:['Stopping probability','Continuing and stopping are the two possible outcomes at each step. Subtracting the chance of continuing from one gives the chance of stopping.'],
  [mean]:['Expected number of steps','Average the lengths of many episodes, counting the last step in each one.'],
  [lifetime]:['Mean waiting time','When the chance of stopping is constant and positive, dividing one by that chance gives the expected number of steps.','Number','Expression']
};

export function contextualGloss(symbol,id) {
  if (id==='p15') return ({
    '𝔼':['Expected step count','Average the lengths of many episodes with the same chance of stopping at each step.'],
    'γ':['Continuation probability','The chance of going on for another step, given that we have reached this one. Under this interpretation the chance of stopping is 1 − γ.'],
    '−':['Complement','Continuing and stopping exhaust the possibilities. Subtract the continuation probability from one to obtain the stopping probability.'],
    '1':['Unit probability','One represents certainty in the complement. As the numerator it turns the stopping probability into its reciprocal.'],
    t:glossary['Δ']
  })[symbol];
}
export const controls=[
  ['gamma','Discount per step',0,100,1,99,'ratio','γ','discount'],
  ['a','Delay A',0,40,1,15,'steps','k','delay-a'],
  ['b','Delay B',0,40,1,17,'steps','k','delay-b'],
  ['reward','Terminal reward',0,5,0.1,1,'reward','r','prize'],
  ['keep','Chance of continuing',0,100,1,95,'ratio','γ','keep'],
  ['dt','Seconds per step',0.01,1,0.01,0.1,'seconds','Δt','tick']
];
export const defaults=Object.fromEntries(controls.map(([key,,,,,v])=>[key,v]));
export function evaluate({gamma,a,b,reward,keep,dt}) {
  const discount=gamma/100, continuation=keep/100, stopping=(100-keep)/100;
  const first=reward*discount**a, second=reward*discount**b;
  const steps=stopping===0 ? Infinity : 1/stopping;
  return {discount,first,second,average:(first+second)/2,continuation,stopping,steps,seconds:dt*steps};
}


const at=(id,fragment,occurrence=0)=>abstractSpan(equations.find(eq=>eq.id===id),fragment,occurrence);
const role=(key,latex,title,definition,targets,instance='',type='Number')=>({key,latex,title,definition,targets,instance,type});
const horizon=(key,latex,title,definition,targets=[at('p15',latex)],type)=>role(key,latex,title,definition,targets,'',type);
const g=role('discount',T`\gamma`,...glossary['γ'],[
  ...[0,1,2].map(i=>at('1.6',T`\gamma`,i)),...[0,1].map(i=>at('1.7',T`\gamma`,i)),
  ...[0,1,2].map(i=>at('1.8',T`\gamma`,i))]);
const coefficient=role('coefficient',power,'Weight after a delay',
  'A reward k steps away is multiplied by the discount factor k times. An immediate reward has weight one.',
  [at('1.7',power),at('1.7',T`\gamma^{j-t}`)]);
const delay=letter=>role('delay-'+letter,'k',...glossary.k,
  [at('1.7','k',1),at('1.7','k',2),at('1.7','j-t'),at('1.6','T-t-1')],'Finish '+letter.toUpperCase(),'Integer');
const prize=role('prize','r_{t+k}','Terminal reward',
  'This is the reward received k steps from now, before discounting. The example pays only at the finish. All earlier rewards are zero.',
  [at('1.7','r_{t+k}'),at('1.6','r_{T-1}')]);
const contribution=role('contribution',T`\gamma^k r_{t+k}`,'Discounted reward',
  'Multiply the reward by its weight for the delay. This gives one term in the sum for the return.',
  [at('1.7',T`\gamma^k r_{t+k}`),at('1.6',term)]);
const result=letter=>role('result-'+letter,'G_t','Return at the start',
  'The sum of discounted rewards along one run. Only the terminal reward contributes here, so its discounted value is the whole return.',
  ['1.6','1.8','1.9'].map(id=>at(id,'G_t')),'Finish '+letter.toUpperCase());
const expectation=T`\mathbb{E}[G_t\mid\pi]`;
const value=role('value',T`V_\pi(s_t)`,'Expected return',glossary.V[1],[at('1.9',T`V_\pi(s_t)`),at('1.9',expectation)]);
const blend=role('blend',expectation,'Average over possible runs',
  'An expectation weights each possible return by its probability. The extra illustration gives the two finishes equal probability, so it uses their arithmetic mean.',[at('1.9',expectation)]);
const keep=horizon('keep',T`\gamma`,...contextualGloss('γ','p15'),undefined,'probability');
const chance=horizon('chance',stop,'Stopping probability',
  'The chance of ending on the next step equals one minus the chance of continuing, given that the task is still running.',undefined,'probability');
const one=horizon('certain','1','Total probability','Continuing and stopping are complementary events. Their probabilities sum to one.',[at('p15','1',1)],'probability');
const reciprocal=horizon('reciprocal',lifetime,'Mean waiting time',
  'The reciprocal of a constant, positive stopping probability gives the expected number of steps, including the last one.');
const numerator={...reciprocal,key:'numerator',kind:'Constant'};
const finishCount={...blend,key:'finish-count',kind:'Constant',type:'Integer'};
const count=horizon('steps',mean,'Expected number of steps',
  'This averages the lengths of many episodes with the same chance of stopping. If the probability of stopping is zero, there is no finite mean length.',
  [at('p15',mean),at('p15',mean,1)]);
const interval=horizon('tick',tick,...glossary['Δ'],undefined,'Duration');
const seconds=horizon('seconds',duration,...glossary['τ'],undefined,'Duration');
const product=horizon('elapsed',mean+tick,'Converting steps to seconds',
  'Multiply the expected step count by the duration of each step to get the expected elapsed time.');
function relation(r,rounded) {
  const raw=rounded ? T`\approx` : '=';
  return [raw,role('relation-'+r.key,raw,rounded?'Rounded value':'Equality',
    (rounded?'The result on the right is rounded for display. ':'Both sides give the same quantity. ')+r.definition,r.targets)];
}
const times=r=>[T`\times`,r];
const short=n=>String(+n.toFixed(5));
function answer(n,r,digits,roundedInput=false) {
  const printed=n===Infinity ? T`\infty` : digits===undefined ? short(n) : n.toFixed(digits);
  const rounded=Number.isFinite(n) && Math.abs(Number(printed)-n)>4*Number.EPSILON*Math.abs(n);
  return [relation(r,rounded || roundedInput),[printed,r]];
}
export function workedLines(inputs) {
  const {a,b,reward,dt}=inputs;
  const {discount,first,second,average,continuation,stopping,steps,seconds:elapsed}=evaluate(inputs);
  const line=(id,ref,label,...tokens)=>({id,ref,label,...concreteFormula(tokens)});
  const finish=(letter,k,n)=>line('finish-'+letter,'1.7','Finish '+letter.toUpperCase(),
    [discount.toFixed(2),g],[String(k),delay(letter),'^'],times(contribution),[reward.toFixed(1),prize],...answer(n,result(letter),2));
  const lines=[
    finish('a',a,first),finish('b',b,second),
    line('expected','1.9','Equal chances',['(',blend],[discount.toFixed(2),g],[String(a),delay('a'),'^'],
      times(contribution),[reward.toFixed(1),prize],['+',blend],[discount.toFixed(2),g],[String(b),delay('b'),'^'],
      times(contribution),[reward.toFixed(1),prize],[')',blend],['/',blend],['2',finishCount],...answer(average,value,2)),
    line('stop','p. 15','Stop probability',['1',one],['-',chance],[continuation.toFixed(2),keep],...answer(stopping,chance,2))
  ];
  if (stopping>0) {
    lines.push(line('length','p. 15','Mean steps',['1',numerator],['/',reciprocal],[stopping.toFixed(2),chance],...answer(steps,count)));
    const roundedSteps=Math.abs(Number(short(steps))-steps)>4*Number.EPSILON*steps;
    lines.push(line('elapsed','p. 15','Mean seconds',[short(steps),count],times(product),[String(dt),interval],...answer(elapsed,seconds,undefined,roundedSteps)));
  } else {
    lines.push(line('length','p. 15','Mean steps',[T`\infty`,count]));
    lines.push(line('elapsed','p. 15','Mean seconds',[T`\infty`,count],times(product),[String(dt),interval],...answer(elapsed,seconds)));
  }
  return lines;
}
export function groupedRole(line,from,to) {
  if (!line) return;
  const {roles,id}=line;
  if (from===to) return roles[from];
  if (from===0 && (to===roles.length-1 || to===roles.length-3)) return roles.at(-1);
  if (to===from+1 && roles[from]===g) return coefficient;
  if (id==='expected' && (from===1 || from===6) && to===from+3) return contribution;
}

