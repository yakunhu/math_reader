// Murphy, Reinforcement Learning: An Overview, §1.2.1 (pp. 17–18).
// Preserve the conditioning sets in the printed 1.16 and 1.17 exactly.
import {source as book} from './rl-murphy.mjs';
import {figure,glossary as model} from './rl-universal.mjs';
import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';
export {figure};

export const scenarioId='partially-observed-mdps';
export const title='1.2.1 Partially observed MDPs';
const page=n=>book.url.split('#')[0]+'#page='+n;
export const source={
  id:'murphy-2025-121',title:book.title,author:book.author,edition:book.edition,url:page(17),
  section:'§1.2.1 · pp. 17–18 · equations 1.14–1.17',basis:'book',kind:'quote',
  findText:'Partially observed MDPs',text:'The model shown in Figure 1.2 is called a partially observable Markov decision process or POMDP',
  summary:'Murphy averages over disturbances to get transition and observation probabilities. Summing over the hidden states gives a prediction for the next reading.'
};
const beliefSource={
  id:'murphy-2025-121-belief',title:'History and belief state',url:page(18),
  section:'§1.2.1 · p. 18 · paragraph above §1.2.2',basis:'book',kind:'quote',
  findText:'sufficient statistic',text:'The belief state forms a sufficient statistic for the optimal policy.',
  summary:'With a known model, the probabilities assigned to the possible current states summarize the history for choosing an optimal action. Computing an exact solution can be very expensive.'
};
export const sources=[source,beliefSource,figure];
export const example={
  id:'two-room-forecast',title:'Predicting the next lamp color',section:'Illustration of §1.2.1',basis:'authored-illustration',
  summary:'This extends the two-room illustration from 1.1.3. The action is fixed in advance. An agent starting on the left tries to cross and one on the right stays there. The sensor makes independent errors before and after the action, with the same accuracy in both rooms. The first reading supplies evidence about the starting room.'
};
export const intro='In a partially observable Markov decision process (POMDP), the agent sees clues about a hidden state. The state determines how the world responds to an action, but a single clue may leave several states possible.';
const T=String.raw;
const transition=T`p(w_{t+1}\mid w_t,a_t)`, reading=T`p(o_{t+1}\mid w_{t+1})`;
const system=T`\epsilon_t^w`, sensor=T`\epsilon_{t+1}^o`;
const moves=T`\mathbb{I}(w_{t+1}=W(w_t,a_t,\epsilon_t^w))`;
const reports=T`\mathbb{I}(o_{t+1}=O(w_{t+1},\epsilon_{t+1}^o))`;
const joint=T`p_{WO}(w_{t+1},o_{t+1}\mid w_t,a_t)`;
const forecast=T`p_{\mathrm{env}}(o_{t+1}\mid o_{1:t},a_{1:t})`;
const actions=T`p(w_{t+1}\mid a_{1:t})`, start=T`p(w_1\mid a_1)`;
const history='o_{1:t},a_{1:t-1}', belief=T`p(w_t\mid h_t)`;
const filtered=T`p(w_{t+1}\mid o_{1:t},a_{1:t})`;
const sum=T`\sum_{w_{t+1}}`;
const pathSums=T`\sum_{w_1}\cdots\sum_{w_t}`;
const pathSteps=T`p(w_2\mid w_1,a_1)\ldots `+transition;
const given='o_{1:t},a_{1:t}';
const observationModel='O(w_{t+1},'+sensor+')';

// Only phrases named in each passage link to the math. The same word can
// denote different quantities, e.g. the printed and the updated weights.
export const introTerms={'hidden state':['1.14','w_t'],action:['1.14','a_t']};
export const equations=[
  {id:'1.14',page:17,name:'Which state comes next?',
   latex:transition+T`=\mathbb{E}_{\epsilon_t^w}[`+moves+']',
   links:[[transition,'transition']],
   explanation:'For each possible disturbance, the indicator records whether the proposed next state occurs. Averaging those zeros and ones gives the probability of reaching that state.',
   terms:{disturbance:system,indicator:T`\mathbb{I}`,'next state':'w_{t+1}',Averaging:T`\mathbb{E}`,'zeros and ones':moves,probability:transition,'that state':'w_{t+1}'},
   aliases:['world transition noise stochastic dynamics indicator expectation W probability partially observable Markov decision process POMDP']},
  {id:'1.15',page:17,name:'What will the sensor report?',
   latex:reading+T`=\mathbb{E}_{\epsilon_{t+1}^o}[`+reports+']',
   links:[[reading,'signal']],
   explanation:'The same idea works for a noisy sensor. This time the indicator checks whether the sensor reports a particular reading in the new state.',
   terms:{'noisy sensor':observationModel,indicator:T`\mathbb{I}`,'sensor reports':observationModel,'particular reading':'o_{t+1}','new state':'w_{t+1}'},
   aliases:['observation model O sensor noise likelihood emission probability stochastic observation function']},
  {id:'joint-pair',page:17,badge:'p. 17',derived:true,name:'State and reading together · derived',
   latex:joint+'='+transition+reading,links:[[transition,'transition'],[reading,'signal']],
   ref:['1.14','transition','Transition from 1.14'],
   explanation:'First the world changes, then the sensor reports what it sees. Multiply the chance of reaching a state by the chance of the reading in that state to get their joint probability.',
   terms:{'world changes':transition,'sensor reports':reading,'chance of reaching a state':transition,'chance of the reading in that state':reading,'joint probability':joint},
   aliases:['joint world model WO chain rule product pair joint distribution']},
  {id:'1.16',page:17,name:'Predict the next reading · as printed',
   latex:forecast+'='+sum+reading+actions,links:[[reading,'signal'],[actions,'weight']],
   ref:['1.15','signal','Likelihood from 1.15'],
   explanation:'Several hidden states might explain the same reading, so add their contributions. As printed, the left side conditions on past readings and actions, while the weights on the right use actions alone.',
   terms:{'hidden states':'w_{t+1}','same reading':'o_{t+1}',add:sum,contributions:reading+actions,'left side':forecast,'past readings':'o_{1:t}',actions:'a_{1:t}',weights:actions,'actions alone':'a_{1:t}'},
   aliases:['marginalization next observation forecast history conditioning non Markovian environment distribution env mixture weighted sum']},
  {id:'1.17',page:17,name:'Sum over hidden paths',
   latex:actions+'='+pathSums+start+pathSteps,
   links:[[actions,'weight'],[transition,'transition']],ref:['1.16','weight','Weight in 1.16'],
   explanation:'Equation 1.17 expands those weights by tracing all possible paths. Each path contributes its starting probability times its transition probabilities.',
   terms:{weights:actions,'all possible paths':pathSums,'starting probability':start,'transition probabilities':pathSteps},
   aliases:['hidden state paths marginalize trajectory action only weights sum product expansion starting state']},
  {id:'pomdp-history',page:18,badge:'p. 18',name:'What the agent remembers',
   latex:'h_t=('+history+')',links:[['o_{1:t}','signal']],
   explanation:'To use what the agent actually saw, bring the observation history back into the calculation. Before choosing the next action, the agent has seen the current reading and remembers its earlier actions.',
   terms:{'what the agent actually saw':'o_{1:t}','observation history':'o_{1:t}','earlier actions':'a_{1:t-1}'},
   aliases:['observation history memory previous actions past evidence observations']},
  {id:'pomdp-belief',page:18,badge:'p. 18',name:'The belief state',
   latex:'s_t=b_t='+belief,links:[[belief,'weight']],
   explanation:'Bayes’ rule turns that history into a distribution over possible current states. With a known model, the belief contains all the information needed to choose an optimal action, though exact planning can be expensive.',
   terms:{history:'h_t',distribution:belief,'current states':'w_t',belief:'b_t'},
   aliases:['posterior belief state Bayesian update sufficient statistic optimal policy intractable']},
  {id:'belief-prediction',page:18,badge:'p. 18',derived:true,name:'Carry the evidence forward · derived',
   latex:filtered+T`=\sum_{w_t}`+transition+'b_t(w_t)',
   links:[[filtered,'weight'],[transition,'transition']],ref:['pomdp-belief','weight','Use the belief'],
   explanation:'Apply the transition model to this belief to predict the next state. Weight each possible current state by its probability given the history.',
   terms:{'transition model':transition,belief:'b_t','next state':'w_{t+1}','current state':'w_t',probability:'b_t(w_t)',history:given},
   aliases:['belief propagation history conditioned state weights predicted belief prediction step filter']},
  {id:'belief-forecast',page:17,badge:'p. 17',derived:true,name:'Forecast with the full history · derived',
   explanation:'When past readings change the predicted state probabilities, the action-only weights in 1.16 miss that evidence. Using the updated weights keeps the same history on both sides.',
   terms:{'past readings':'o_{1:t}','predicted state probabilities':filtered,'action-only weights':['1.16',actions],evidence:'o_{1:t}','updated weights':filtered,history:given},
   latex:forecast+'='+sum+reading+filtered,links:[[reading,'signal'],[filtered,'weight']],ref:['1.16','weight','Compare 1.16'],
   aliases:['full history predictive observation distribution corrected weights conditional forecast prior evidence']}
];
export const reference={...source,figure,beliefSource,equations:equations.map(({id,page,latex,derived})=>({id,page,latex,derived})),
  context:'Only 1.14–1.17 are numbered. W in 1.14 plays the role of M in Fig. 1.2. The subscript on the expectation names the source of randomness. For discrete outcomes the expected indicator is the probability of that outcome. The printed 1.16 has observation history on the left but only actions in its state weights on the right. Equation 1.17 expands those action-only weights. In general the predictive state distribution should condition on past observations as well. Distinguish the printed equations from the explicitly labeled derived equations. The belief in the paragraph on p. 18 is a sufficient statistic for control in a known POMDP. The two-room example uses a fixed action and independent sensor errors.'};

export const glossary={
  w:model.w,o:model.o,a:model.a,h:model.h,O:model.O,'ϵ':model['ϵ'],
  '1':model['1'],'+':model['+'],'−':model['−'],':':model[':'],
  W:['World transition function','Given a state, an action and a particular disturbance, W returns the next state. It plays the role of M in Figure 1.2.'],
  '𝔼':['Expectation','Average over all possible values of the noise in the subscript, weighting each by its probability.'],
  '𝕀':['Indicator','Return one if the condition in parentheses holds and zero otherwise. Averaging the indicator gives the probability of that event.'],
  '∑':['Sum over hidden states','Try each possible value of the state in the subscript and add the corresponding terms. Several nested sums account for whole paths.'],
  p:['Probability','The terms before the bar specify the outcome. The terms after it describe what is given when assigning that probability.'],
  env:['Environment','This subscript marks the probability of the next observation given the agent’s recorded history and current action.'],
  t:['Current time','The agent has received the observation at this step. Its action influences the world at the following step.'],
  '2':['Second step','The first transition shown in this path goes from the first world state to the second.'],
  b:['Belief state','The agent’s probability distribution over the current hidden state after accounting for all observations and previous actions.'],
  s:['State used for decisions','The agent uses its belief distribution as its internal state. It can choose an action without having to revisit the entire history.'],
  '∣':['Conditioned on','Read this as “given.” Everything after the bar is information used to assign probabilities to the outcomes before it.'],
  '=':['Equality','The two sides give the same quantity under the assumptions of the model.'],
  ',':['Separator','Separate entries in a history, the arguments of a function or the quantities in a joint probability.'],
  '(':['Opening parenthesis','Begin a probability statement, a list of inputs or the pair that specifies the history.'],
  ')':['Closing parenthesis','End the corresponding statement or list of inputs.'],
  '[':['Start of the average','The expression inside the brackets is the quantity being averaged over the indicated noise.'],
  ']':['End of the average','This closes the expression whose expected value gives the event probability.'],
  '⋯':['Intermediate sums','Repeat the sum for each hidden state between the first and current steps.'],
  '…':['Intermediate transitions','Multiply by the transition probability for each omitted step of the path.']
};
export function contextualGloss(symbol,id,type,index) {
  if (type==='Label' && ['W','O'].includes(symbol)) return ['Joint model label','The subscript WO marks the joint distribution of the world state and observation.'];
  if (type==='Label' && symbol==='w') return ['World noise label','This superscript distinguishes random changes in the world from errors in the sensor.'];
  if (type==='Label' && symbol==='o') return ['Sensor noise label','This superscript identifies variation in the measurement process.'];
  if (symbol==='ϵ') return id==='1.14'?['System noise','Random variation in how the world responds to a given action.']:['Observation noise','Random variation in what the sensor reports for the same hidden state.'];
  if (symbol==='=' && (id==='1.14'||id==='1.15') && index>20) return ['Event test','Check whether the model output matches the proposed outcome. The indicator converts this comparison to zero or one.'];
  if (symbol==='p' && id==='1.14') return ['Transition probability','How likely the specified next state is, given the current world state and the action taken.'];
  if (symbol==='p' && id==='1.15') return ['Observation likelihood','How likely the specified reading is, assuming the world is in the indicated state.'];
  if (symbol==='p' && id==='pomdp-belief') return ['Posterior probability','The chance assigned to each current state after using the evidence in the history.'];
}

// Short local readings for linked expressions. Single symbols keep their
// existing glossary entries, including the context-specific noise labels.
export const termGlosses={
  'h_t':glossary.h,
  'b_t':glossary.b,
  'w_t':['Current state','The true state of the world at the current step. The agent must infer it from what it has observed.'],
  'w_{t+1}':['Next state','The state the world reaches after the agent takes its current action.'],
  'a_t':glossary.a,
  'o_{t+1}':['Next reading','The particular observation the sensor might report at the next step.','Observation','Variable'],
  'o_{1:t}':['Observation history','Every reading from the first step through the current one, including the latest reading.','Observations','Sequence'],
  'a_{1:t-1}':['Earlier actions','All actions taken before the current step. The agent has yet to choose its current action.','Actions','Sequence'],
  'a_{1:t}':['Action history','The actions from the first step through the action just chosen at the current step.','Actions','Sequence'],
  [given]:['History and current action','The observations through this step and all actions through this step. This includes the current action in addition to the history available when choosing it.','History and action','Pair'],
  [system]:['System noise','The random disturbance that can change which state the world reaches, even with the same starting state and action.','Random variable','Variable'],
  [moves]:glossary['𝕀'],
  [observationModel]:[...glossary.O,'Observation','Function'],
  [transition]:['Transition probability','The chance of reaching the specified next state from the current state under the chosen action.'],
  [reading]:['Observation likelihood','The chance of the specified sensor reading given the new state.'],
  [joint]:['Joint probability','The chance of reaching the specified state and getting the specified reading there, given the starting state and action.'],
  [forecast]:['Reading forecast','The probability of a particular next reading given the observations and actions so far.'],
  [actions]:['Action-only weight','The probability assigned to a possible next state using the actions alone. The printed weight omits the past readings.'],
  [reading+actions]:['One state’s contribution','Multiply the likelihood of this reading in one state by the probability assigned to that state. The sum adds these contributions.'],
  [sum]:[...glossary['∑'],'Operator','Summation'],
  [pathSums]:['Sum over paths','The nested sums account for every possible sequence of hidden states from the first step through the current step.','Operator','Summation'],
  [start]:['Starting probability','The probability assigned to the first hidden state given the first action, as written in equation 1.17.'],
  [pathSteps]:['Transition probabilities','Multiply the probability of each successive move along the path, using the action taken at that step.','probability','Product'],
  [belief]:['Belief distribution','The probability assigned to each possible current state after taking the observed history into account.'],
  'b_t(w_t)':['Belief weight','The probability the agent assigns to this particular current state. It determines how much the transition from that state counts in the prediction.'],
  [filtered]:['Updated state probability','The chance of a particular next state after using both the earlier readings and the actions taken.']
};

export const controls=[
  ['prior','Start on the right',0,100,5,20,'ratio','p(w₁)','prior'],
  ['cross','Cross from the left',0,100,5,50,'ratio','W','cross'],
  ['accuracy','Sensor accuracy',50,95,5,80,'ratio','O','accuracy'],
  ['cue','First reading',0,1,1,1,'lamp','o₁','cue']
];
export const defaults=Object.fromEntries(controls.map(([key,,,,,value])=>[key,value]));
export const headings={prior:'Two rooms',accuracy:'Sensor'};
export const initialRole='with-evidence';

// Fix the crossing attempt independently of the first reading. Otherwise the
// action itself could carry information about the starting room.
export function evaluate({prior,cross,accuracy,cue}) {
  const r=prior/100,c=cross/100,q=accuracy/100;
  const predictRight=x=>x+(1-x)*c;
  const predictBlue=x=>x*q+(1-x)*(1-q);
  const rightEvidence=r*(cue?q:1-q),leftEvidence=(1-r)*(cue?1-q:q);
  // Accuracy stays below one, so either reading has positive probability.
  const posterior=rightEvidence/(rightEvidence+leftEvidence);
  const unfiltered=predictRight(r),informed=predictRight(posterior);
  return {r,c,q,rightEvidence,leftEvidence,posterior,unfiltered,informed,joint:c*q,
    firstReading:cue?'blue':'amber',actionsOnly:predictBlue(unfiltered),withEvidence:predictBlue(informed)};
}

const index=new Map(equations.map(e=>[e.id,e]));
const at=(id,fragment,occurrence=0)=>abstractSpan(index.get(id),fragment,occurrence);
function role(key,latex,title,definition,targets,type='probability',derived=false) {
  return {key,latex,title,definition,type,derived,targets:targets.map(t=>typeof t==='string'?at(t,latex):t)};
}
const prior=role('prior',start,'Starting probability','The chance of starting on the right before using the first reading. The attempt to cross is fixed in advance, so the action tells us nothing about the starting room.',['1.17']);
const cross=role('cross',transition,'Crossing probability','The transition probability for reaching the right room from the left on this attempt. In this model it equals the probability of a favorable disturbance.',['1.14','joint-pair','1.17','belief-prediction']);
const stay=role('stay',transition,'Stay on the right','A separate transition from the right room back to itself. It is certain because this room has no exit.',['1.14','1.17','belief-prediction']);
const accuracy=role('accuracy',reading,'Correct reading','The sensor reports the true lamp color with this probability in either room. A correct report is blue on the right and amber on the left.',['1.15','joint-pair','1.16','belief-forecast']);
const error=role('error',reading,'Incorrect reading','The likelihood of reporting the opposite color is one minus the sensor accuracy. Here that means blue on the left or amber on the right.',['1.15','1.16','belief-forecast']);
const cue=role('cue','o_1','First observation','This reading arrives before the crossing attempt. It changes what the agent knows about the starting room.',[at('pomdp-history','o_{1:t}'),at('1.16','o_{1:t}'),at('belief-prediction','o_{1:t}'),at('belief-forecast','o_{1:t}')],'Observation');
const pair=role('pair',joint,'Cross and see blue','The probability that an agent starting on the left reaches the right room and then sees blue. Multiply the transition probability by the likelihood of blue there.',['joint-pair']);
const before=role('before',actions,'Right room given the action','Add the probabilities of the two ways to end up on the right. These weights ignore the first sensor reading.',['1.17','1.16']);
const without=role('actions-only',T`p(o_{t+1}\mid a_{1:t})`,'Forecast using actions alone','The right side of the printed equation averages over states using only the action history. For this fixed action it gives the chance of blue before using the first reading.',[at('1.16',sum+reading+actions)],'probability',true);
const rightWeight=role('right-evidence',T`p(w_1,o_1)`,'Right room and first reading','Multiply the probability of starting on the right by the probability of the first reading in that room. This is one term in Bayes’ rule.',[at('pomdp-belief',belief),at('1.15',reading)],'probability',true);
const leftWeight=role('left-evidence',T`p(w_1,o_1)`,'Left room and first reading','Multiply the probability of starting on the left by the probability of the first reading in that room. Together the two room weights give the probability of the reading.',[at('pomdp-belief',belief),at('1.15',reading)],'probability',true);
const updated={...role('belief',belief,'Belief after the first reading','The probability of having started on the right, given the first reading. Divide the right room’s weight by the sum of both weights.', ['pomdp-belief',at('belief-prediction','b_t(w_t)')]),types:['Belief state']};
const after=role('after',filtered,'Right room given all evidence','Predict the location after the crossing attempt, using the belief formed from the first reading.',['belief-prediction','belief-forecast']);
const withEvidence=role('with-evidence',forecast,'Forecast using the first reading','The probability of seeing blue next, given the earlier reading and the crossing attempt. Each room’s likelihood receives the weight implied by that evidence.',['belief-forecast','1.16']);
const unit={...role('total',T`\sum_{w_t}b_t(w_t)=1`,'Total probability','The agent must be in one of the two rooms. Subtracting the chance of the right room from one gives the chance of the left room.',[at('belief-prediction','b_t(w_t)')],'probability',true),kind:'Constant'};
const indicator=(key,latex,id,title,description)=>role(key,latex,title,description,[id],'{1, 0}');
const crossed=indicator('crossed',moves,'1.14','Crossing occurred','Under a favorable disturbance the world transition ends on the right, so the indicator is one.');
const blocked=indicator('blocked',moves,'1.14','Crossing failed','Under the other disturbance the agent remains on the left, so the indicator for reaching the right room is zero.');
const blue=indicator('blue',reports,'1.15','Blue reported','When the right lamp is read correctly, the sensor reports blue and the indicator is one.');
const amber=indicator('amber',reports,'1.15','Blue absent','A sensor error in the right room produces amber. The indicator for seeing blue is then zero.');
const average=(key,noise,id)=>role(key,T`\mathbb{E}_{`+noise+'}','Average over noise','Weight the indicator for each possible disturbance by the chance of that disturbance and add the results.',[id],'Operator');
const worldMean=average('world-average',system,'1.14'),sensorMean=average('sensor-average',sensor,'1.15');
const miss=role('miss',transition,'Failed attempt','The chance of staying on the left after an attempt is one minus the chance of crossing.',['1.14','1.17']);
const normalize=role('normalize',belief,'Bayes’ rule','Divide the joint probability for the right room and the reading by the total probability of that reading across both rooms.',['pomdp-belief'],'Operator');
const equal=role('equal','=','Equality','The calculation on the left gives the probability on the right.',equations.map(e=>e.id),'Logic');
const approximate=role('rounded',T`\approx`,'Rounded result','The calculation uses full precision. A displayed input or the answer has been rounded.',[at('pomdp-belief','='),at('belief-prediction','='),at('belief-forecast','=')],'Logic');
const resultText=n=>String(+n.toFixed(5));
// A probability and the operation producing it have different selection targets
// in the example, even when both refer back to the same abstract expression.
const computation=r=>({...r,key:r.key+'-calculation',type:'Operator'});
const multiplyPair=computation(pair),rightJoint=computation(rightWeight),leftJoint=computation(leftWeight);
const addPaths=computation(before),addUpdatedPaths=computation(after);
const mixPrior=computation(without),mixPosterior=computation(withEvidence);
const complement={...computation(unit),title:'Complement',definition:'Subtract the probability of the right room from one to get the probability of the left room.'};
export function workedLines(values) {
  const v=evaluate(values);
  const num=(n,r)=>[resultText(n),r],times=r=>[T`\times`,r];
  const rounded=n=>Math.abs(n-Number(resultText(n)))>1e-10;
  function line(id,ref,label,number,result,pairs,inputs=[]) {
    const sign=rounded(number)||inputs.some(rounded)?approximate:equal;
    return {id,ref,label,result,...concreteFormula([...pairs,[sign.latex,sign],num(number,result)])};
  }
  const c=num(v.c,cross),q=num(v.q,accuracy),e=num(1-v.q,error),initial=num(v.r,prior);
  const other=x=>[['(',complement],num(1,unit),['-',complement],x,[')',complement]];
  const r=num(v.rightEvidence,rightWeight),l=num(v.leftEvidence,leftWeight);
  const paths=(x,role)=>[x,times(role),num(1,stay),['+',role],...other(x),times(role),c];
  const combine=(x,role)=>[q,times(role),x,['+',role],e,times(role),...other(x)];
  return [
    {id:'observed-color',ref:'p. 18',label:'First reading',result:cue,...concreteFormula([[values.cue?T`\text{Blue}`:T`\text{Amber}`,cue]])},
    line('crossing','1.14','Cross from left',v.c,cross,
      [c,times(worldMean),num(1,crossed),['+',worldMean],num(1-v.c,miss),times(worldMean),num(0,blocked)]),
    line('blue-right','1.15','Blue from right',v.q,accuracy,
      [q,times(sensorMean),num(1,blue),['+',sensorMean],e,times(sensorMean),num(0,amber)]),
    line('both-events','p. 17','Cross and see blue',v.joint,pair,[c,times(multiplyPair),q]),
    line('paths','1.17','End on right',v.unfiltered,before,paths(initial,addPaths)),
    line('no-reading','1.16','Predict blue',v.actionsOnly,without,combine(num(v.unfiltered,before),mixPrior)),
    line('evidence-r','p. 18','Right weight',v.rightEvidence,rightWeight,[initial,times(rightJoint),values.cue?q:e]),
    line('evidence-l','p. 18','Left weight',v.leftEvidence,leftWeight,[...other(initial),times(leftJoint),values.cue?e:q]),
    line('condition','p. 18','Belief',v.posterior,updated,[r,['/',normalize],['(',normalize],r,['+',normalize],l,[')',normalize]]),
    line('weighted-paths','Derived','End on right',v.informed,after,paths(num(v.posterior,updated),addUpdatedPaths),[v.posterior]),
    line('use-reading','Derived','Predict blue',v.withEvidence,withEvidence,combine(num(v.informed,after),mixPosterior),[v.informed])
  ];
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to) return line.roles[from];
  if (from===0 && (to===line.roles.length-1||to===line.roles.length-3)) return line.result;
}
