// Murphy, Reinforcement Learning: An Overview, v5, pp. 13–14.
// Preserve the printed time indices, including a_{1:2} in (1.4).
const tex = String.raw;
export const gameId = 'rl-murphy-2025';
export const scenarioId = 'maximum-expected-utility';
export const title = '1.1.1 Maximum expected utility principle';
export const source = {
  id:'murphy-2025-111', title:'Reinforcement Learning: An Overview',
  author:'Kevin P. Murphy', edition:'December 3, 2025 · arXiv:2412.05265v5',
  url:'https://arxiv.org/pdf/2412.05265v5#page=13',
  section:'§1.1.1 · pp. 13–14 · equations 1.1–1.5', basis:'book', kind:'quote',
  findText:'The goal of the agent is to choose a policy',
  text:'The goal of the agent is to choose a policy π so as to maximize the sum of expected rewards',
  summary:'Murphy defines the value of a policy at a starting state and then averages over starting states to choose a policy.'
};
export const example = {
  id:'three-shifts',title:'Three workdays',basis:'authored-illustration',
  section:'Concrete mode',summary:'You choose how often to work outside before you know the weather. Each day you draw a job independently using that same probability. Outside pays nothing in rain. Inside always pays the same amount. Weather after the first day is independent of the previous day and your job.'
};
const path = tex`p(a_0,s_1,a_1,\ldots,a_T,s_T\mid s_0,\pi)`;
const value = tex`V_\pi(s_0)`;
export const equations = [
  {id:'1.1', name:'Value of a policy', latex:value + tex`=\mathbb{E}_{` + path + tex`}[\sum_{t=0}^T R(s_t,a_t)\mid s_0]`,
   links:[[value,'value'],[path,'path']],
   explanation:'The expectation averages the total reward over possible paths from the starting state.',
   terms:{expectation:tex`\mathbb{E}`,'total reward':tex`\sum_{t=0}^TR(s_t,a_t)`,'possible paths':path,'starting state':'s_0'},
   aliases:['value function reward sum return expectation starting state','maximum expected utility principle']},
  {id:'1.2', name:'First step of a path', latex:path + tex`=\pi(a_0\mid s_0)p_{\mathrm{env}}(o_1\mid a_0)\delta(s_1=U(s_0,a_0,o_1))`,
   links:[[path,'path']],
   explanation:'Equation 1.2 starts to unpack the probability of one path. The δ term checks that the new state follows the update rule.',
   terms:{'probability of one path':path,'δ term':tex`\delta`,'new state':'s_1','update rule':'U'},
   aliases:['trajectory path probability distribution policy environment observation delta state update']},
  {id:'1.3',name:'Second step', latex:tex`\times\pi(a_1\mid s_1)p_{\mathrm{env}}(o_2\mid a_1,o_1)\delta(s_2=U(s_1,a_1,o_2))`,
   explanation:'Multiply by the chance of the next action and observation. The new δ term checks the second state update.',
   terms:{Multiply:tex`\times`,'chance of the next action':tex`\pi(a_1\mid s_1)`,observation:'o_2','δ term':tex`\delta`,'second state update':'U(s_1,a_1,o_2)'},
   aliases:['second step continuation product multiply transition']},
  {id:'1.4',name:'Third step and beyond',latex:tex`\times\pi(a_2\mid s_2)p_{\mathrm{env}}(o_3\mid a_{1:2},o_{1:2})\delta(s_3=U(s_2,a_2,o_3))\ldots`,
   explanation:'The same pattern repeats. The environment can now use a longer history of actions and observations.',
   terms:{repeats:tex`\ldots`,environment:tex`p_{\mathrm{env}}`,actions:'a_{1:2}',observations:'o_{1:2}'},
   aliases:['third step history range indices ellipsis']},
  {id:'1.5',name:'Optimal policy',latex:tex`\pi^*=\operatorname{arg\,max}_\pi\mathbb{E}_{p_0(s_0)}[V_\pi(s_0)]`,
   explanation:'Use those path probabilities to compute the value in 1.1 for each starting state. Then average over starting states and choose the policy with the highest average.',
   terms:{'path probabilities':['1.2',path],value,'starting state':'s_0',average:tex`\mathbb{E}`,'starting states':'p_0(s_0)',choose:tex`\operatorname{arg\,max}`,'policy with the highest average':tex`\pi^*`},
   links:[[value,'value']],aliases:['argmax arg max optimal best policy compare initial state distribution expected utility']}
];
export const reference = {...source, equations:equations.map(({id,latex})=>({id,latex})),
  context:'Murphy calls s₀ the initial state, R(sₜ,aₜ) the reward for an action in a state, and Vπ(s₀) the value for that policy and initial state. Lines 1.2–1.4 form a single product. The environment distribution over observations is usually unknown. Equation 1.5 defines the optimal policy. The example restricts the policy class to constant outdoor probabilities, independently sampled each day.'};

export const glossary = {
  V:['Policy value','Starting in the state inside the parentheses, how much total reward can you expect if you follow policy π? The subscript tells you which policy you are evaluating.'],
  π:['Policy','The rule for choosing an action. In π(aₜ ∣ sₜ), it gives the probability of choosing action aₜ in state sₜ. Under V it identifies the policy being evaluated.'],
  s:['State','The information the agent uses to make its decision. The index tells you when. The starting state is s₀.'],
  a:['Action','A choice made by the agent. The policy assigns a probability to each possible action in the current state.'],
  o:['Observation','Information returned by the environment after an action. The agent uses this observation to update its state.'],
  '𝔼':['Expectation','Average the quantity inside the brackets, weighting each possibility by its probability. In 1.1 you average over paths. In 1.5 you average over starting states.'],
  p:['Probability distribution','The long expression under the expectation in 1.1 weights possible paths. A subscript of env specifies the environment, while a subscript of 0 specifies starting states.'],
  env:['Environment','This subscript marks the distribution of what the agent observes after acting. Murphy notes that this distribution is usually unknown.'],
  '∣':['Given','Read this bar as “given.” The expression on the right tells you what information is already known.'],
  '…':['Continuation','Intermediate entries are omitted in the list of actions and states. At the end of 1.4 the dots say to continue multiplying the same kinds of factors.'],
  '∑':['Summation','Add the reward at each time step, starting at t = 0 and including the final step T. This gives one path’s total reward before averaging.'],
  t:['Time index','This index moves through the steps of a path. The state and action with the same index belong to the same decision.'],
  T:['Final time index','The last step counted in this sum. Counting from zero through T includes T + 1 reward terms.'],
  R:['Reward function','The immediate payoff for taking a particular action in a particular state. Adding those payoffs gives the return on one path.'],
  'δ':['State consistency check','For discrete states this factor is 1 if the proposed next state equals the update and 0 otherwise. An inconsistent path gets no probability.'],
  U:['State update','The agent combines its current state, action and new observation to obtain the next state. Here U denotes the update function.'],
  '×':['Multiplication','Continue the product from the preceding line. Each new factor accounts for another part of the same path.'],
  '∗':['Optimal choice','A star on π marks a policy that achieves the greatest expected reward among the policies being considered.'],
  'arg max':['Maximizing choice','Find the policy that gives the greatest average value. The result is a policy. Several policies may tie for the maximum.'],
  ':':['Index range','Read 1:2 as indices 1 through 2, inclusive. For example, the observation history here contains both o₁ and o₂.'],
  '=':['Equality','Both sides represent the same quantity. Inside δ the equality is a condition that the proposed next state must satisfy.'],
  ',':['Separator','Separates entries in a path, arguments of a function, or pieces of information given after a conditioning bar.'],
  '(':['Opening parenthesis','Begins a list of inputs to a function or the events and conditions in a probability.'],
  ')':['Closing parenthesis','Ends the inputs to the corresponding function or probability expression.'],
  '[':['Opening bracket','Starts the quantity whose weighted average the expectation takes.'],
  ']':['Closing bracket','Ends the quantity being averaged by the expectation.'],
  '0':['Starting index','Time starts at zero. In p₀ this index labels the distribution of starting states.'],
  '1':['First step','Index 1 denotes the first update after time zero. In the range 1:2 it marks the start of the history.'],
  '2':['Second step','Index 2 denotes the second update after time zero. In the range 1:2 it marks the end of the history.'],
  '3':['Third step','The observation o₃ follows action a₂ and is used to compute the state s₃.'],
  '+':['Addition','Add these contributions to obtain the total expected payoff.'],
  '−':['Subtraction','Subtract the second amount from the first.'],
  '≈':['Approximate equality','The displayed result is rounded. The calculation uses unrounded values.'],
  '·':['Multiplication','Multiply the probability by its payoff or by the next factor.']
};

export const termGlosses = {
  [value]:glossary.V,
  [path]:['Path probability','The probability of this sequence of actions and states given the initial state and the policy. It weights the path’s total reward in equation 1.1.'],
  [tex`\sum_{t=0}^TR(s_t,a_t)`]:['Total reward','Add the rewards along one path from step 0 through step T, before averaging over paths.'],
  s_0:['Starting state','The state the agent is in before taking its first action.'],
  s_1:['Next state','The state after the first action and observation. The update rule determines which next state is consistent with them.'],
  [tex`\pi(a_1\mid s_1)`]:['Action probability','The probability that the policy chooses action a₁ in state s₁.'],
  o_2:['Second observation','The information the agent receives after taking action a₁.'],
  'U(s_1,a_1,o_2)':['Second state update','Apply the update rule to state s₁, action a₁ and observation o₂ to get state s₂.'],
  [tex`p_{\mathrm{env}}`]:['Observation model','The environment assigns probabilities to possible observations given the actions and readings so far.'],
  'a_{1:2}':['Action history','The actions at steps 1 and 2, in order.'],
  'o_{1:2}':['Observation history','The observations at steps 1 and 2, available before the third observation.'],
  'p_0(s_0)':['Starting distribution','The probability assigned to each starting state. It determines how much that state’s value contributes to the policy average.'],
  [tex`\pi^*`]:['Optimal policy','A policy that maximizes the expected value over the distribution of starting states.','Policy','Function']
};

export const controls = [
  ['out','Chance of choosing outside',0,100,5,70,'%','π'],
  ['dry','Dry on day one',0,100,5,80,'%','p₀'],
  ['later','Dry on later days',0,100,5,60,'%','pₑₙᵥ'],
  ['pay','Outside on a dry day',0,100,1,50,'$','R'],
  ['safe','Inside in any weather',0,100,1,25,'$','R']
];
export const defaults = Object.fromEntries(controls.map(([key,,,,,value])=>[key,value]));
export function evaluate({out,dry,later,pay,safe}) {
  const x=out/100, d=dry/100, q=later/100;
  const inside = 3*safe, outside = (d+2*q)*pay;
  const laterDay = x*q*pay + (1-x)*safe;
  const dryValue = x*pay+(1-x)*safe+2*laterDay;
  const wetValue = (1-x)*safe+2*laterDay;
  const average = d*dryValue+(1-d)*wetValue;
  const factors = [x*(1-q),(1-x)*q,x*q];
  const path = factors.reduce((a,b)=>a*b,1);
  const best = Math.abs(inside-outside)<1e-9 ? 'Any mix' : outside>inside ? 'Always outside' : 'Always inside';
  return {x,d,q,inside,outside,laterDay,dryValue,wetValue,average,factors,path,best};
}

