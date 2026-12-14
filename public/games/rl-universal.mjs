// Murphy, Reinforcement Learning: An Overview, §1.1.3, pp. 15–17.
// The page badges distinguish inline formulas from the four numbered equations.
import {source as book} from './rl-murphy.mjs';
import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';

export const scenarioId='universal-model';
export const title='1.1.3 Universal model';
const page=n=>book.url.split('#')[0]+'#page='+n;
export const source={
  id:'murphy-2025-113',title:book.title,author:book.author,edition:book.edition,url:page(15),
  section:'§1.1.3 · pp. 15–17 · equations 1.10–1.13',basis:'book',kind:'quote',
  findText:'perceptual aliasing',text:'Any given image, such as one containing a door, could correspond to many different locations in the world',
  summary:'Pages 15 and 17 separate the hidden state of the world, the agent’s belief about it and the parameters that control its actions.'
};
export const figure={
  id:'murphy-2025-113-figure',title:'Figure 1.2 · Agent and environment',url:page(16),
  section:'§1.1.3 · p. 16',basis:'book',kind:'quote',findText:'Detailed illustration',
  text:'Square nodes are functions, circles are variables (either random or deterministic), dashed square nodes are stochastic functions that take an extra source of randomness (not shown).',
  summary:'Follow an action into the world model M and the prediction P. The two paths meet at U after the sensor reading passes through E.'
};
const learning={
  id:'murphy-2025-113-learning',title:'Encoding and learning',url:page(17),
  section:'§1.1.3 · p. 17 · equations 1.12–1.13',basis:'book',kind:'quote',
  findText:'low-dimensional embedding',text:'this can encourage the agent to focus on the relevant parts of the sensory signal.',
  summary:'The encoder compresses the observation. A separate learning algorithm changes the policy parameters using experience.'
};
export const sources=[source,figure,learning];
export const example={
  id:'two-doors',title:'Two doors in a maze',section:'Illustration of §1.1.3',basis:'authored-illustration',
  summary:'Murphy describes locations with similar views. This illustration adds two rooms, a one-way crossing with a 50% success rate, a noisy lamp and a Bayesian belief update. A rewarded action moves the policy parameter toward that action by half the prior probability of being on the left. The numerical assumptions and learning rule are illustrative.'
};
export const intro='Two places in a maze can have identical doors. When one view fits several locations, the agent needs memory to decide where it is. Murphy calls this ambiguity perceptual aliasing.';
const T=String.raw;
const next='z_{t+1}',prior='z_t',action='a_t',obs='o_{t+1}',world='w_{t+1}';
const forecast=T`z_{t+1\mid t}`,predict='P(z_t,a_t)',encode='E(o_{t+1})',estimate=T`\hat{o}_{t+1}`;
const param=T`\theta_t`,old=T`\theta_{t-1}`,rule=T`A(\theta_{t-1},a_t,z_t,r_t)`;
export const introTerms={view:['sensor',obs],locations:['world',world],memory:['memory','h_t']};
export const equations=[
  {id:'world',page:15,badge:'p. 15',name:'How the world changes',
   latex:T`w_{t+1}=M(w_t,a_t,\epsilon_t^w)`,links:[[world,'world']],
   explanation:'The current state, the agent’s action and a random disturbance determine the next state of the hidden world.',
   terms:{'current state':'w_t',action,'random disturbance':T`\epsilon_t^w`,'next state':world},
   aliases:['controlled Markov process hidden state environment transition dynamics system noise maze']},
  {id:'sensor',page:15,badge:'p. 15',name:'What the agent sees',
   latex:T`o_{t+1}=O(w_{t+1},\epsilon_{t+1}^o)`,links:[[world,'world'],[obs,'signal']],ref:['world','world','New world state'],
   explanation:'The sensor measures only part of that new state and can add noise of its own.',
   terms:{sensor:'O','new state':world,noise:T`\epsilon_{t+1}^o`},
   aliases:['noisy partial observation function perceptual aliasing identical doors sensor noise']},
  {id:'memory',page:15,badge:'p. 15',name:'A complete memory',
   latex:'h_t=(o_{1:t},a_{1:t-1})',links:[['o_{1:t}','signal']],
   explanation:'The same reading can come from different places. One way to tell them apart is to remember the route that led here.',
   terms:{reading:['sensor',obs],places:['world',world],'the route':'h_t'},
   aliases:['full observation action history internal memory past observations nonparametric']},
  {id:'1.10',page:15,name:'Update the belief',
   latex:T`z_{t+1}=\mathrm{SU}(z_t,a_t,o_{t+1})`,links:[[next,'belief'],[obs,'signal']],ref:['sensor','signal','Sensor reading'],
   explanation:'A smaller belief state keeps just the information the agent needs from its history. The state update uses the previous belief, the action and the new observation.',
   terms:{'belief state':next,history:['memory','h_t'],'state update':T`\mathrm{SU}`,'previous belief':prior,action,'new observation':obs},
   aliases:['state update function SU internal belief state representation agent memory']},
  {id:'prediction',page:15,badge:'p. 15',name:'Predict before looking',
   latex:T`z_{t+1\mid t}=P(z_t,a_t)`,links:[[forecast,'belief'],[predict,'prediction']],
   explanation:'For the first part of the update, set the reading aside and predict where the action might have taken the agent.',
   terms:{reading:['sensor',obs],predict,action},
   aliases:['prediction function prior predicted next state before observation Figure 1.2']},
  {id:'1.11',page:15,name:'Combine prediction and evidence',
   latex:'z_{t+1}=U(P(z_t,a_t),o_{t+1})',
   links:[[next,'belief'],[predict,'prediction'],[obs,'signal']],ref:['1.10','belief','Expands 1.10'],
   explanation:'Now compare that prediction with the sensor reading. The inner function predicts and the outer function revises the belief.',
   terms:{prediction:predict,'sensor reading':obs,'inner function':'P','outer function':'U',belief:next},
   aliases:['predict and update functions P U composition filter Bayesian evidence correction']},
  {id:'1.12',page:17,name:'Encode the observation',
   latex:'z_{t+1}=U(P(z_t,a_t),E(o_{t+1}))',
   links:[[next,'belief'],[predict,'prediction'],[encode,'signal']],ref:['1.11','prediction','Same prediction'],
   explanation:'A camera can produce thousands of pixels when only the color of a light matters. An encoder can extract that clue before the update.',
   terms:{pixels:obs,encoder:'E','that clue':encode,update:'U'},
   aliases:['encoder E low dimensional embedding features compressed observation image']},
  {id:'decoder',page:17,badge:'p. 17',name:'Predict a view · optional',
   latex:T`\hat{o}_{t+1}=D(z_{t+1\mid t})`,links:[[forecast,'belief'],[estimate,'signal']],ref:['prediction','belief','Before looking'],
   explanation:'Going the other way, a decoder can predict what the agent expects to see before it looks. A mismatch between the predicted and actual views can help train the agent.',
   terms:{decoder:'D','expects to see':estimate,predicted:estimate,'actual views':['sensor',obs]},
   aliases:['optional decoder D prediction predicted observation reconstruction training signal']},
  {id:'policy',page:17,badge:'p. 17',name:'Choose an action',
   latex:T`\pi_t(z_t)=\pi(z_t;\theta_t)`,links:[[prior,'belief'],[param,'parameter']],
   explanation:'The policy uses the current belief to choose an action. Its parameters determine how it makes that choice.',
   terms:{policy:T`\pi_t`,'current belief':prior,parameters:param},
   aliases:['parameterized action policy pi theta decision rule next action']},
  {id:'1.13',page:17,name:'Learn from experience',
   explanation:'To adjust the policy’s parameters, the learner can replay the whole history or update the previous parameters using the latest action, belief and reward.',
   terms:{'policy’s parameters':param,learner:'A','whole history':'o_{1:t},a_{1:t},r_{1:t}','previous parameters':old,'latest action':action,belief:prior,reward:'r_t'},
   latex:T`\theta_t=A(o_{1:t},a_{1:t},r_{1:t})=A(\theta_{t-1},a_t,z_t,r_t)`,
   links:[[param,'parameter'],['o_{1:t}','signal'],[prior,'belief']],ref:['policy','parameter','Policy parameters'],
   aliases:['policy parameters theta learning algorithm A recursive incremental update reward history']}
];
export const reference={...source,equations:equations.map(({id,page,latex})=>({id,page,latex})),figure,learning,
  context:'The world w, belief z and policy parameters θ evolve separately. Observation noise can make different locations look alike. SU may keep the whole history h or approximate it. On p. 15 the next action is written a_{t+1}=π_t(z_{t+1}). In Fig. 1.2 a policy can also sample actions. In 1.12 the encoder produces e_{t+1}=E(o_{t+1}). D predicts an observation from the pre-observation belief. Equation 1.13 uses the printed indices and contrasts learning from history with a recursive update. The section specifies no numerical learning rule. Only 1.10–1.13 are numbered.'};

export const glossary={
  w:['World state','The actual situation in the environment, including facts the agent cannot see. In a maze this includes the true location.'],
  M:['World transition','The environment uses the current world state, the action and random disturbances to produce the next world state.'],
  'ϵ':['Random noise','An unpredictable input. The superscript identifies which part of the model it affects.'],
  o:['Observation','The signal available to the agent. Different locations can produce the same signal, even with a perfect sensor.'],
  O:['Observation model','This maps the new world state and sensor noise to the signal that reaches the agent.'],
  h:['History','The observations through the current step together with the actions already taken. Keeping all of this information can be expensive.'],
  z:['Belief state','The agent’s internal summary of what it knows about the world. It can encode uncertainty about several possible locations.'],
  a:['Action','A choice the agent makes. Its effect on the world may be uncertain even if the choice itself is fixed.'],
  SU:['State update','Combine the prior internal state, the action and the latest observation into the next belief. Equation 1.11 separates this into prediction and correction.'],
  P:['Prediction function','Use the previous belief and action to forecast the next internal state before incorporating any new measurement.'],
  U:['Update function','Revise the prediction using the observation or its encoded features. The result is the next belief.'],
  E:['Observation encoder','Extract a smaller set of useful features from the raw signal. Here E is a function that processes a measurement.'],
  D:['Observation decoder','Predict a sensor reading from the forecast belief. Comparing that prediction with the observation can supply a training signal.'],
  'ô':['Predicted observation','The hat marks what the agent expects to observe before it receives the actual reading.'],
  'π':['Policy','The rule that maps a belief to an action or a distribution over actions. Its parameters can change with experience.'],
  'θ':['Policy parameters','The values that determine how the policy acts on a belief. Learning can change them over time.'],
  A:['Learning algorithm','Update the policy parameters from experience. The second form in 1.13 uses the previous parameters, action, belief and reward.'],
  r:['Reward','Feedback about the action at a given time. The learning algorithm uses it to adjust future behavior.'],
  t:['Time index','The current step. Its position in a subscript tells you when a quantity is measured or which history is available.'],
  '1':['Step index','After a plus or minus sign this shifts time by one step. Before a colon it marks the start of a sequence.'],
  '∣':['Given information','Read the left index as the time being predicted and the right index as the last time with available evidence.'],
  ':':['Inclusive range','Include the entries from the first index through the last one.'],
  ';':['Parameter separator','The belief is supplied as input. The policy parameters after the semicolon determine how that input is used.'],
  '=':['Equality','Both sides describe the same quantity. In 1.13 the two forms of the learning rule give the same updated parameters.'],
  '+':['Addition','Move forward one time step in this index.'],
  '−':['Subtraction','Move back one time step in this index.'],
  ',':['Separator','Separate consecutive inputs to a function or entries in a tuple.'],
  '(':['Opening parenthesis','Begin a list of function inputs or the pair of sequences that makes up the history.'],
  ')':['Closing parenthesis','End the corresponding list of inputs or pair. In a nested call the inner result becomes an input to the outer function.']
};
export function contextualGloss(symbol,id,type) {
  if (symbol==='ϵ') return id==='world'
    ? ['System noise','Random variation in how an action changes the actual world, such as slipping while walking through a doorway.']
    : ['Observation noise','Random variation in the reading, such as a camera reporting the wrong lamp color.'];
  if (type==='Label' && symbol==='w') return ['World noise label','This superscript identifies a disturbance in the world transition.'];
  if (type==='Label' && symbol==='o') return ['Sensor noise label','This superscript identifies a disturbance in the observation.'];
}

// A single observed step. Percent controls use integer ticks and the evaluator
// retains full precision through both the inference and the policy calculation.
export const termGlosses={
  w_t:['Current world state','The actual situation before the agent takes its action. The agent may only see part of it.'],
  [world]:['Next world state','The situation after the action and any random changes. This is what the sensor measures.'],
  [action]:glossary.a,
  [T`\epsilon_t^w`]:['World noise','A random input that can change the outcome even when the current state and action stay the same.'],
  [T`\epsilon_{t+1}^o`]:['Sensor noise','Random variation in the reading even when the world state is fixed.'],
  [obs]:glossary.o,
  h_t:glossary.h,
  [prior]:['Current belief','The agent’s summary of its information up to time t, before the new reading.'],
  [next]:['Updated belief','The agent’s revised estimate after using its action and the new observation.'],
  [predict]:['Predicted belief','The forecast based on the previous belief and action, before incorporating the new reading.'],
  [encode]:['Encoded observation','The features the encoder extracts from the raw observation and passes to the update function.'],
  [estimate]:glossary['ô'],
  [T`\pi_t`]:['Current policy','The rule the agent uses at time t to choose an action from its belief.','Policy','Function'],
  [param]:glossary['θ'],
  [old]:['Previous parameters','The policy settings before the latest learning step.'],
  'o_{1:t},a_{1:t},r_{1:t}':['Experience history','All observations, actions and rewards through time t. The learner can use these sequences to recompute the policy parameters.','History','Tuple'],
  r_t:glossary.r
};

export const controls=[
  ['prior','Chance of being on the right',0,100,5,20,'ratio','zₜ','prior'],
  ['move','Action',0,1,1,1,'action','aₜ','move'],
  ['cue','Lamp reading',0,1,1,1,'lamp','oₜ₊₁','reading'],
  ['accuracy','Sensor accuracy',50,95,5,80,'ratio','O','accuracy'],
  ['old','Previous move tendency',0,100,5,40,'ratio','θₜ₋₁','old'],
  ['reward','Reward for this choice',0,1,1,1,'binary','rₜ','reward']
];
export const defaults=Object.fromEntries(controls.map(([key,,,,,v])=>[key,v]));
export const initialRole='posterior';
export const headings={prior:'Location and evidence',old:'Policy learning'};
export function evaluate({prior,move,cue,accuracy,old,reward}) {
  const z=prior/100,q=accuracy/100,theta=old/100;
  const predicted=z+(1-z)*move*0.5;
  const rightLikelihood=cue?q:1-q, leftLikelihood=1-rightLikelihood;
  const right=predicted*rightLikelihood, left=(1-predicted)*leftLikelihood;
  const posterior=right/(right+left);
  const updated=theta+0.5*reward*(1-z)*(move-theta);
  return {z,q,theta,predicted,rightLikelihood,leftLikelihood,right,left,posterior,updated,
    blueChance:predicted*q+(1-predicted)*(1-q),nextMove:updated*(1-posterior)};
}

const point=(id,latex,occurrence=0)=>abstractSpan(equations.find(e=>e.id===id),latex,occurrence);
function role(key,latex,title,definition,ids,type='probability') {
  const targets=ids.map(item=>typeof item==='string'?point(item,latex):item);
  return {key,latex,title,definition,targets,type};
}
const updatedBelief=['1.10','1.11','1.12'];
const z=role('prior',prior,'Previous belief','The probability assigned to the right room before the action. Its complement is the probability of starting in the left room.',
  ['1.10','prediction','1.11','1.12','policy',point('policy',prior,1),'1.13']);
const act=role('move',action,'Action taken','The recorded action is either waiting or trying to cross to the right. A crossing attempt succeeds half the time from the left. The right room has no further exit.',
  ['world','1.10','prediction','1.11','1.12','1.13'],'{1, 0}');
const cross=role('cross','M','Crossing probability','This part of the world model sets the chance that an attempted crossing succeeds from the left. The predictor uses the same chance.',['world',point('prediction',predict)]);
const p=role('predicted',forecast,'Predicted belief','The probability of being on the right after the action, before the lamp is observed.',
  ['prediction',point('1.11',predict),point('1.12',predict),'decoder']);
const observation=role('reading',obs,'Observed lamp','The two entries record amber and blue, in that order. Only the entry for the color the sensor reports is on.',['sensor',...updatedBelief],'Observation');
const encoded=role('encoded',encode,'Encoded observation','The encoder keeps the blue entry of the observation. A one means blue and a zero means amber.',['1.12'],'{1, 0}');
const accuracy=role('accuracy','O','Sensor accuracy','The probability of seeing blue on the right or amber on the left. The same error rate applies in both rooms.',['sensor']);
const complement=role('error','O','Sensor error rate','The probability of seeing the opposite color in either room. Subtract the sensor accuracy from one.',['sensor']);
const wr=role('right','U','Evidence for the right room','The joint probability of being on the right and seeing the reported color. Multiply the predicted probability of the right room by the likelihood of this color there.',['1.11','1.12']);
const wl=role('left','U','Evidence for the left room','The joint probability of being on the left and seeing the reported color. Weight the left room by how likely it is to produce that reading.',['1.11','1.12']);
const post=role('posterior',next,'Updated belief','The probability of being on the right after seeing the lamp. Divide the weight for the right room by the combined weight of both rooms.',updatedBelief);
const decoder=role('blue',estimate,'Predicted blue reading','Before looking, average the chance of a blue reading over the two possible rooms. This decoder predicts a probability for the blue channel.',['decoder']);
const previous=role('old',old,'Previous policy parameter','The previous tendency to try crossing when the agent is certain it is on the left.',['1.13']);
const reward=role('reward','r_t','Reward','Feedback on the chosen action. Here a reward of one reinforces the action. Zero leaves the parameter unchanged.',['1.13'],'{1, 0}');
const rate={...role('rate','A','Learning rate','The example uses a fixed step size of one half. The learning algorithm scales this by the reward and the previous probability of being on the left.',['1.13',point('1.13','A',1)],'Number'),kind:'Constant'};
const parameter=role('updated',param,'Updated policy parameter','How strongly the policy now favors crossing when the agent is sure it is on the left. A rewarded attempt raises the tendency and rewarded waiting lowers it.',['1.13','policy']);
const policy=role('nextMove',T`\pi(z_t;\theta_t)`,'Chance of trying next','Apply the updated policy to the new belief. The more likely the agent is already on the right, the less often it tries to cross again.',['policy']);
const one={...role('unit',T`\sum_w p(w)=1`,'Total probability','The two rooms exhaust the possibilities. Subtracting the probability of one room from one gives the probability of the other.',[point('prediction',prior),point('1.10',prior)]),derived:true,kind:'Constant'};
const operation=(key,latex,title,description,ids)=>role(key,latex,title,description,ids,'Operator');
const prediction=operation('predict',predict,'Predict the next location','Keep the probability already on the right and add the probability of crossing from the left.',['prediction','1.11','1.12']);
const combine=operation('update','U','Combine evidence','Bayes’ rule converts the two room weights into probabilities by dividing each weight by their sum.',['1.11','1.12']);
const learn=operation('learn',rule,'Adjust the policy','Move the old parameter toward the recorded action in proportion to the reward and the previous chance of being on the left.',['1.13']);
const apply=operation('apply',policy.latex,'Use the policy','Multiply the learned tendency by the current probability of needing to cross.',['policy']);
const decode=operation('decode','D','Predict the reading','Average the probability of blue in each room using the predicted room probabilities.',['decoder']);
const extract=operation('encode',encode,'Encode the reading','Extract the blue channel from the two indicators.',['1.12']);
const short=n=>String(+n.toFixed(5));
export function workedLines(inputs) {
  const {move,cue,reward:payoff}=inputs;
  const v=evaluate(inputs);
  const number=(value,r)=>[short(value),r];
  const times=r=>[T`\times`,r];
  const minus=r=>['-',r];
  function row(id,ref,label,result,r,...pairs) {
    const rounded=Math.abs(result-Number(short(result)))>1e-10 || pairs.some(pair=>pair[1]===post && Math.abs(v.posterior-Number(short(v.posterior)))>1e-10);
    const mark=rounded?T`\approx`:'=';
    const relation=role(id+'-relation',mark,rounded?'Approximate equality':'Equality',
      rounded?'The displayed result or an input has been rounded. Calculations use the unrounded values.':'The calculation on the left gives the result on the right.',
      [point(r.targets[0].id,'=')],'Logic');
    return {id,ref,label,result:r,...concreteFormula([...pairs,[mark,relation],number(result,r)])};
  }
  const weight=(prob,correct)=>number(prob,correct?accuracy:complement);
  const initial=number(v.z,z),attempt=number(move,act),before=number(v.predicted,p);
  const right=number(v.right,wr),left=number(v.left,wl),oldTheta=number(v.theta,previous);
  const half=number(0.5,cross),unit=number(1,one);
  return [
    row('predict','1.11','Predict',v.predicted,p,initial,['+',prediction],['(',prediction],unit,minus(prediction),initial,[')',prediction],times(prediction),attempt,times(prediction),half),
    row('decode','p. 17','Predict blue',v.blueChance,decoder,before,times(decode),number(v.q,accuracy),['+',decode],['(',decode],unit,minus(decode),before,[')',decode],times(decode),number(1-v.q,complement)),
    {id:'encode',ref:'1.12',label:'Read the lamp',result:encoded,...concreteFormula([
      ['(',observation],number(1-cue,observation),[',',observation],number(cue,observation),[')',observation],
      [T`\to`,extract],number(cue,encoded)])},
    row('weight-right','1.12','Right weight',v.right,wr,before,times(wr),weight(v.rightLikelihood,cue===1)),
    row('weight-left','1.12','Left weight',v.left,wl,['(',wl],unit,minus(wl),before,[')',wl],times(wl),weight(v.leftLikelihood,cue===0)),
    row('revise','1.10','New belief',v.posterior,post,right,['/',combine],['(',combine],right,['+',combine],left,[')',combine]),
    row('learn','1.13','New tendency',v.updated,parameter,oldTheta,['+',learn],number(0.5,rate),times(learn),number(payoff,reward),times(learn),['(',learn],unit,minus(learn),initial,[')',learn],times(learn),['(',learn],attempt,minus(learn),oldTheta,[')',learn]),
    row('choose','p. 17','Try next time',v.nextMove,policy,number(v.updated,parameter),times(apply),['(',apply],unit,minus(apply),number(v.posterior,post),[')',apply])
  ];
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to) return line.roles[from];
  if (from===0 && (to===line.roles.length-1 || to===line.roles.length-3)) return line.result;
}
