// Murphy §1.2.6. Keep the printed count order separate from the Figure 1.4 update.
import {bookInfo,page,syntax,roleFactory,value,calculation,fmt} from './rl-bandit-common.mjs';
import {parseLatex} from '../assets/math-analyzer.mjs';
export {groupedRole} from './rl-bandit-common.mjs';
export const scenarioId='belief-state-mdps';
export const title='1.2.6 Belief state MDPs';
export const source={...bookInfo,id:'murphy-2025-126',url:page(20),section:'§1.2.6 · pp. 20–21 · equations 1.23–1.27',
  findText:'the state represents a probability distribution',text:'This belief state can be updated deterministically using Bayes’ rule',
  summary:'The agent sees the context but is uncertain about the parameters. Its posterior serves as the state for planning.'};
export const figure={...bookInfo,id:'murphy-2025-126-figure',title:'Figure 1.4 · Two Bernoulli arms',label:'Figure 1.4 ↗',
  section:'Figure 1.4 · p. 21',url:page(21),findText:'Illustration of sequential belief updating',text:'Illustration of sequential belief updating for a two-armed beta-Bernoulli bandit.',
  image:'rl-figure-1-4.png',summary:'Blue arm 1 starts at Beta(1, 1), orange arm 2 at Beta(2, 2). A success (1) shifts the chosen arm toward larger success probabilities and a failure (0) toward smaller ones. The other arm stays unchanged.'};
const extensions={...bookInfo,id:'murphy-2025-126-other',title:'Other reward models',section:'§1.2.6 · p. 21',url:page(21),
  findText:'linear regression bandit',text:'we can use Bayesian linear regression',summary:'Compare Gaussian, linear, logistic and neural bandits. An MDP may also have unknown transition parameters.'};
export const sources=[source,figure,extensions];
export const example={id:'two-arms',title:'Follow a branch of Figure 1.4',section:'§1.2.6 · Figure 1.4 and equations 1.23–1.27',basis:'authored-illustration',
  summary:'Defaults match the figure. Each recorded outcome is a hypothetical observation, not a random draw. The four sliders change the prior shapes. Add successes to alpha, failures to beta, then use alpha divided by the sum of both shapes to predict the next success. In equation 1.26 the two count superscripts appear in reverse order.'};

const T=String.raw;
const w=T`\mathbf{w}`,b=T`\mathbf{b}_t`,next=T`\mathbf{b}_{t+1}`,history='h_t';
const post=T`p(\mathbf{w}\mid h_t)`,inputs='o_{t+1},a_{t+1},r_{t+1}';
const rule=T`\operatorname{BayesRule}`,update=rule+'('+b+','+inputs+')';
const indicator=T`\mathbb{I}`,check=indicator+'('+next+'='+update+')';
const predictive=T`p(r_t\mid o_t,a_t,\mathbf{b}_t)`,law=T`p_R(r_t\mid o_t,a_t;\mathbf{w})`,density=T`p(\mathbf{w}\mid\mathbf{b}_t)`;
const mu=T`\mu_a`,ber=T`\operatorname{Ber}`,beta=T`\operatorname{Beta}`;
const prior='p_0('+w+')',product=T`\prod_a`,data=T`\mathcal{D}_t`,posterior='p('+w+T`\mid`+data+')';
const a0=T`\alpha_0^a`,b0=T`\beta_0^a`,at=T`\alpha_t^a`,bt=T`\beta_t^a`;
const zero='N_t^0(a)',one='N_t^1(a)',count='N_t^r(a)',matches=indicator+'(a_i=a,r_i=r)';
const annotate=(sum,label)=>T`\underbrace{`+sum+'}_{'+label+'}';
const dist=(x,y)=>beta+'('+mu+T`\mid`+x+','+y+')';
const success=a0+'+'+one,failure=b0+'+'+zero;
const denominator=at+'+'+bt,ratio=T`\frac{`+at+'}{'+denominator+'}';
const context=T`\phi(s,a)`,linear=context+T`^\top`+w,normal=T`\mathcal{N}`,signal=T`\sigma(`+linear+')';
const rewardLaw=T`p_R(r\mid s,a;\mathbf{w})`;
const model={page:20,badge:'p. 20'},more={page:21,badge:'p. 21'},demo={page:21,badge:'Demo',derived:true};
export const intro='The page or other context is visible. What stays hidden is the reward model, so the agent keeps a distribution over possible parameters and revises it after each round.';
export const introTerms={'reward model':['bs-model','R(o,a)'],distribution:['bs-state',b],parameters:['bs-model',w]};
export const equations=[
  {...model,id:'bs-model',name:'What is unknown?',latex:'R(o,a)=f(o,a;'+w+')',links:[[w,'weight']],
   explanation:'The reward model predicts an average payoff from the observation and action. Different values of the parameters give different predictions for that same pair.',
   terms:{'reward model':'R(o,a)',observation:'o',action:'a',parameters:w},aliases:['unknown reward parameters contextual bandit model']},
  {...model,id:'bs-history',name:'Record the evidence',latex:T`h_t=\{o_{1:t},a_{1:t},r_{1:t}\}`,links:[[history,'signal']],
   explanation:'After each round the history records what you saw, which action you chose and which reward followed. This gives you the evidence for learning the parameters.',
   terms:{history,'what you saw':'o_{1:t}',action:'a_{1:t}',reward:'r_{1:t}'},aliases:['past observations actions rewards history data']},
  {...model,id:'bs-state',name:'Turn history into a belief',latex:b+'='+post,links:[[b,'transition'],[history,'signal'],[w,'weight']],
   ref:['bs-history','signal','Use the history'],
   explanation:'The belief state is the posterior distribution over parameters given that history. It keeps track of how plausible each possible model still is.',
   terms:{'belief state':b,'posterior distribution':post,parameters:w,history},aliases:['belief state information state posterior distribution parameters hidden POMDP']},
  {...model,id:'bs-update',name:'Incorporate the next result',latex:next+'='+update,links:[[next,'transition'],[inputs,'signal']],
   ref:['bs-state','transition','Current belief'],
   explanation:'Bayes’ rule takes the current belief and incorporates one new observation, action and reward. The result becomes the state for your next decision.',
   terms:{'Bayes’ rule':rule,'current belief':b,observation:'o_{t+1}',action:'a_{t+1}',reward:'r_{t+1}',result:next},aliases:['Bayes rule Bayesian update SU deterministic state update']},
  {id:'1.23',page:20,name:'Why the update is deterministic',latex:'p('+next+T`\mid`+b+','+inputs+')='+check,
   links:[[next,'transition'],[inputs,'signal']],ref:['bs-update','transition','Same update'],
   explanation:'The next reward is uncertain, but once you observe it the update has one answer. The indicator assigns probability one to that updated belief and zero to every other candidate.',
   terms:{'next reward':'r_{t+1}',update:rule,indicator,'updated belief':next},aliases:['deterministic belief transition dynamics indicator function']},
  {id:'1.24',page:20,name:'Predict a reward before observing it',latex:predictive+T`=\int `+law+density+T`\mathrm{d}\mathbf{w}`,
   links:[[b,'transition'],[density,'weight']],ref:['bs-state','transition','Weight by belief'],
   explanation:'Each possible model gives a different reward distribution. The integral averages these predictions using the current belief, so the prediction accounts for uncertainty about the parameters.',
   terms:{'reward distribution':law,integral:T`\int`,'current belief':density,prediction:predictive,parameters:w},aliases:['integral marginal predictive distribution reward exploration exploitation']},
  {...model,id:'bs-ber',name:'Reduce the outcome to success or failure',latex:T`p_R(r\mid a)=`+ber+T`(r\mid\mu_a)`,links:[[mu,'weight']],
   explanation:'For a Bernoulli bandit, an arm gives a binary reward. The only unknown for that arm is its probability of success.',
   terms:{Bernoulli:ber,arm:'a','binary reward':'r','probability of success':mu},aliases:['Bernoulli binary reward two arm context free']},
  {...model,id:'bs-mean',name:'A success probability is also a mean',latex:mu+T`=p_R(r=1\mid a)=R(a)`,links:[[mu,'weight']],ref:['bs-ber','weight','Same arm'],
   explanation:'A success pays one and a failure pays zero. That makes the expected reward equal to the chance of success for the chosen arm.',
   terms:{success:'r=1','expected reward':'R(a)','chance of success':mu,arm:'a'},aliases:['expected reward mean success probability']},
  {...model,id:'bs-vector',name:'Collect the unknowns',latex:w+T`=(\mu_1,\ldots,\mu_K)`,links:[[w,'weight']],
   explanation:'The parameter vector now contains one unknown success probability for each arm. Pulling an arm gives you evidence about one entry in that vector.',
   terms:{'parameter vector':w,'success probability':T`\mu_1`},aliases:['vector of arm probabilities unknown parameters mu K arms']},
  {id:'1.25',page:20,name:'Start with one prior per arm',latex:prior+'='+product+dist(a0,b0),links:[[mu,'weight'],[a0,'transition'],[b0,'signal']],
   ref:['bs-mean','weight','Unknown chance'],
   explanation:'Each arm starts with a Beta distribution over its success probability. Multiplying these densities gives a joint prior that treats the arms as independent.',
   terms:{'Beta distribution':beta,'success probability':mu,Multiplying:product,'joint prior':prior},aliases:['factored independent beta prior shape parameters figure 1.4']},
  {id:'1.26',page:20,name:'Update the two shapes · as printed',
   latex:posterior+'='+product+dist(annotate(a0+'+'+zero,at),annotate(b0+'+'+one,bt)),
   links:[[a0,'transition'],[b0,'signal'],[mu,'weight']],ref:['1.25','transition','Prior shapes'],
   explanation:'The printed formula adds failures to α and successes to β. With μ defined as the success probability, these counts appear reversed relative to Figure 1.4, whose convention we use in Concrete.',
   terms:{failures:zero,'α':a0,successes:one,'β':b0,'μ':mu},aliases:['posterior factored beta printed error reversed counts alpha beta underbraces discrepancy']},
  {id:'1.27',page:20,name:'Count only matching observations',latex:count+T`=\sum_{i=1}^{t-1}`+matches,
   links:[[count,'weight']],ref:['1.26','transition','Counts in 1.26'],
   explanation:'For each earlier round, count one only when both the arm and reward match. The upper limit stops before round t, so this count uses one fewer round than the history through t defined above.',
   terms:{'earlier round':'i',arm:'a_i',reward:'r_i','upper limit':'t-1'},aliases:['counts trials indicator success failure history indices before round t']},
  {...demo,id:'bs-shapes',name:'Follow the branches in Figure 1.4',
   latex:at+'='+success+','+bt+'='+failure,links:[[at,'transition'],[bt,'signal']],ref:['1.27','weight','Use the counts'],
   explanation:'In the figure a success moves the curve toward larger probabilities, so add successes to the first shape and failures to the second. Only the chosen arm changes.',
   terms:{successes:one,'first shape':at,failures:zero,second:bt},aliases:['figure 1.4 beta bernoulli update success alpha failure beta corrected counts']},
  {...demo,id:'bs-predict',name:'Predict the next success',latex:T`p_R(r=1\mid a,\mathcal{D}_t)=`+ratio,
   links:[[at,'transition'],[bt,'signal']],ref:['1.24','weight','Evaluate 1.24'],
   explanation:'Averaging the success probability over the updated Beta distribution gives its mean. Divide the first shape by the sum of the shapes to predict a success on the next pull.',
   terms:{'success probability':T`p_R(r=1\mid a,\mathcal{D}_t)`,mean:ratio,Divide:'/','first shape':at,'sum of the shapes':denominator},
   aliases:['posterior predictive mean next pull probability closed form beta distribution']},
  {...more,id:'bs-gaussian',name:'What if rewards are continuous?',scopes:{'μ':'gaussian-mean'},latex:T`p_R(r\mid a)=`+normal+T`(r\mid\mu_a,\sigma_a^2)`,
   explanation:'A Gaussian arm has a mean and a variance. Its reward can take a range of values, so success and failure counts alone no longer summarize the evidence.',
   terms:{Gaussian:normal,mean:T`\mu`,variance:T`\sigma_a^2`,reward:'r'},aliases:['Gaussian bandit continuous rewards variance']},
  {...more,id:'bs-linear',name:'Share information across contexts',latex:rewardLaw+'='+normal+T`(r\mid`+linear+T`,\sigma^2)`,links:[[w,'weight']],
   explanation:'A linear bandit combines features of the state and action with shared weights to predict the mean. With a Gaussian prior and known noise variance, Bayesian linear regression gives an exact update.',
   terms:{features:context,'shared weights':w,mean:linear,'noise variance':T`\sigma^2`},aliases:['linear regression features weights Gaussian bandit closed form']},
  {...more,id:'bs-logistic',name:'Predict binary outcomes from features',scopes:{'σ':'logistic'},latex:rewardLaw+'='+ber+T`(r\mid`+signal+')',links:[[w,'weight']],
   explanation:'Logistic regression turns the linear score into a success probability before drawing a binary reward. Computing the posterior typically requires an approximation.',
   terms:{'linear score':linear,'success probability':signal,'binary reward':'r'},aliases:['approximate Bayesian logistic regression bandit sigmoid']},
  {...more,id:'bs-neural',name:'Allow nonlinear relationships',latex:rewardLaw+'='+normal+T`(r\mid f(s,a;\mathbf{w}))`,links:[[w,'weight']],
   explanation:'A neural bandit uses a nonlinear function to model rewards. Tracking uncertainty over all its weights is harder because many different networks can fit the same observations.',
   terms:{'nonlinear function':'f',rewards:'r',weights:w},aliases:['Bayesian neural network bandits nonlinear posterior inference Thompson sampling UCB upper confidence bound']}
];
export const reference={...source,figure,extensions,equations:equations.map(({id,page,latex,derived})=>({id,page,latex,derived})),
  context:'In §1.2.6 the parameters w are hidden and the context is observed. Equation 1.23 is deterministic conditional on the new observation, chosen action and realized reward. Equation 1.24 averages over parameter uncertainty. Equation 1.26 as printed adds N^0 to alpha and N^1 to beta. For the stated success probability mu and Figure 1.4 this order appears reversed. Distinguish the printed equation from our figure-based update (alpha plus successes, beta plus failures). In 1.27, t labels the upcoming pull, whereas the earlier h_t includes the reward at t. The demo uses observations through t−1. Each trial records the arm and outcome. Curves are Beta densities, and the next-success forecast is the posterior mean. The demo formulas are derived. The neural example omits a separate variance argument as printed.'};


export const glossary={...syntax,
  '𝐰':['Model parameters','The unknown quantities that govern rewards. In the two-arm example these are the two success probabilities.'],
  '𝐛':['Belief state','The distribution over model parameters given the evidence so far. It is the state the agent uses for planning.'],
  h:['History','The observations, chosen actions and rewards collected through the indicated round.'],
  ':':['Index range','Include all rounds between these two indices, including both endpoints.'],
  ';':['Parameter separator','The inputs come before this separator. The parameters of the model come after it.'],
  '+':['Addition','Add the indicated amount to a time index or shape parameter.'],
  BayesRule:['Bayes’ rule','Update a distribution by weighting each possible model by how well it predicts the new observation and reward, then normalize.'],
  '𝕀':['Indicator','Returns one when every stated condition holds and zero otherwise.'],
  '∫':['Integration','Combine predictions over all possible values of the continuous model parameters, weighting them by their posterior density.'],
  d:['Differential','Indicates the parameters over which the integral runs.'],
  Ber:['Bernoulli distribution','A model for a binary reward. The probability of one is the success probability and the remaining probability belongs to zero.'],
  'μ':['Success probability','The unknown chance that a particular arm pays one. It is also the expected reward of that Bernoulli arm.'],
  K:['Number of arms','The number of available actions and therefore the number of unknown success probabilities.'],
  '…':['Remaining arms','Include a separate success probability for each of the other arms.'],
  '0':['Initial index','The subscript zero refers to a prior, before any outcomes have been observed.'],
  '∏':['Product over arms','Multiply the individual densities to obtain the joint density. This factorization means that the arms are independent under the model.'],
  Beta:['Beta distribution','A distribution over a probability between zero and one. Two positive shape parameters determine how the density is spread across the interval.'],
  'α':['First shape','A larger first shape shifts the Beta distribution toward higher probabilities when the second shape stays fixed. A success increases it in Figure 1.4.'],
  'β':['Second shape','A larger second shape shifts the distribution toward lower probabilities when the first shape stays fixed. A failure increases it in Figure 1.4.'],
  '𝒟':['Observed data','The actions and rewards available for the update. Equation 1.27 counts the completed rounds before round t.'],
  N:['Outcome count','Count how often the specified arm gave the specified reward before this round. The superscript identifies the reward.'],
  '⏟':['Underbrace','The label underneath names the expression above. Here it names a shape parameter after the observations.'],
  '∑':['Sum over earlier pulls','Add one for each earlier round that matches both the chosen arm and the specified reward.'],
  i:['Past round','A running index for each already completed pull.'],
  '/':['Posterior mean','Divide the first shape by the total of both shapes to get the predicted chance of success.'],
  '𝒩':['Normal distribution','A continuous reward model with a bell-shaped density. The mean locates its center and the variance sets its spread.'],
  'σ':['Standard deviation','The typical scale of variation around the mean. Squaring it gives the variance.'],
  '2':['Square','Raise the standard deviation to the second power to obtain a variance.'],
  s:['Observed state','The context seen by the agent before selecting an arm.'],
  'ϕ':['Features','A vector that describes the state and action together so a model can share information across similar situations.'],
  '⊤':['Transpose','Turn the column of features into a row so multiplying by the weight vector produces a single score.']
};
export function contextualGloss(symbol,id,type,index) {
  if (symbol==='1' && id==='bs-vector') return ['First arm','This index identifies the first arm’s unknown success probability.'];
  if (symbol==='R' && type==='Label') return ['Reward distribution label','This subscript labels the probability law for a reward.'];
  if (symbol==='p' && id==='1.25') return ['Joint prior','The starting density over the unknown arm probabilities before the first observation.'];
  if (symbol==='p' && id==='1.23') return ['Belief transition','The conditional probability that a particular candidate belief is the next state.'];
  if (symbol==='p' && id==='1.26') return ['Joint posterior','The updated density over the unknown arm probabilities after using the available data.'];
  if (symbol==='μ' && id==='bs-gaussian') return ['Mean reward','The center of the Gaussian distribution for this arm. It can be any real number.'];
  if (symbol==='σ' && id==='bs-logistic') return ['Logistic function','Maps a real-valued model score to a probability between zero and one.'];
  if (symbol==='r' && ['bs-ber','bs-mean','bs-predict','bs-logistic','1.27'].includes(id)) return ['Binary reward','A success has value one and a failure has value zero.'];
  if ((symbol==='0'||symbol==='1') && ['1.26','bs-shapes'].includes(id)) {
    const eq=equations.find(q=>q.id===id);
    if (parseLatex(eq.latex).tokens[index-2]?.symbol==='N')
      return symbol==='0'?['Failure','Count outcomes where this arm paid zero.']:['Success','Count outcomes where this arm paid one.'];
  }
}
const shape=(label,when)=>[label+' shape',when+' value of the '+label.toLowerCase()+' shape for the specified arm.','Parameter','Variable'];
const numericCount=(name)=>[name+' count','The number of '+name.toLowerCase()+' outcomes for this arm among earlier pulls.','Integer','Function'];
const prediction=T`p_R(r=1\mid a,\mathcal{D}_t)`;
export const termGlosses={
  'R(o,a)':glossary.R,[history]:glossary.h,
  'o_{1:t}':['Observation history','All contexts seen through this round.','Observations','Variable'],
  'a_{1:t}':['Action history','The arm selected at each round through this one.','Actions','Variable'],
  'r_{1:t}':['Reward history','The corresponding outcomes in time order.','Rewards','Variable'],
  [b]:glossary['𝐛'],[next]:['Next belief','The updated distribution after one more observation, action and reward.','Belief state','Variable'],
  [post]:['Posterior distribution','How the observed history changes the relative plausibility of each possible set of parameters.','Distribution','Function'],
  'o_{t+1}':glossary.o,'a_{t+1}':glossary.a,'r_{t+1}':glossary.r,
  [law]:['Conditional reward distribution','The reward probabilities or densities given a particular choice of the model parameters.','Distribution','Function'],
  [density]:['Belief density','How much weight the belief assigns near each possible set of model parameters.','Density','Function'],
  [predictive]:['Posterior predictive distribution','The reward law after accounting for uncertainty about the parameters.','Distribution','Function'],
  [mu]:glossary['μ'],[T`\mu_1`]:['First arm’s chance','The unknown probability of success on the first arm.','probability','Variable'],
  'r=1':['Success event','The observed reward equals one.','Logic','Statement'],'R(a)':glossary.R,
  [prior]:['Joint prior','A density over all the unknown arm probabilities before observing data.','Density','Function'],
  [product]:[...glossary['∏'],'Operator','Product'],[a0]:shape('First','Initial'),[b0]:shape('Second','Initial'),
  [at]:shape('First','Updated'),[bt]:shape('Second','Updated'),[one]:numericCount('Successful'),[zero]:numericCount('Failed'),
  'a_i':['Earlier arm','The action taken in round i.','Action','Variable'],'r_i':['Earlier reward','The outcome recorded for round i.','{1, 0}','Variable'],
  't-1':['Last completed round','One round before the upcoming decision.','Integer','Expression'],
  [ratio]:['Beta mean','The expected success probability under the current belief.','probability','Expectation'],
  [denominator]:['Total shape','The sum of the prior shapes plus the number of observed pulls for this arm.','Number','Sum'],
  [prediction]:['Next success','The probability that this arm will pay one on its next pull, given the evidence so far.','probability','Function'],
  [T`\sigma_a^2`]:['Arm variance','The average squared deviation of rewards from this arm’s mean.','Variance','Variable'],
  [T`\sigma^2`]:['Noise variance','Variation in the reward around the fitted linear prediction.','Variance','Variable'],
  [context]:[...glossary['ϕ'],'Vector','Function'],[linear]:['Linear score','A sum of the features multiplied by their corresponding weights.','Number','Expression'],
  [signal]:['Success probability','The logistic function converts the score to the chance of a binary success.','probability','Function']
};

export const controls=[
  ['a1','First shape',1,8,1,1,'binary','α₀','prior-a1'],['b1','Second shape',1,8,1,1,'binary','β₀','prior-b1'],
  ['a2','First shape',1,8,1,2,'binary','α₀','prior-a2'],['b2','Second shape',1,8,1,2,'binary','β₀','prior-b2']
];
export const headings={a1:'Arm 1 · prior',a2:'Arm 2 · prior'};
export const defaults={a1:1,b1:1,a2:2,b2:2,trials:[]};
export const resetTitle='Restore both priors from Figure 1.4 and clear the simulated outcomes';
export const initialRole='mean-1';
export function restoreInputs(v,saved) {
  if (Array.isArray(saved?.trials)) v.trials=saved.trials.filter(x=>/^[12][01]$/.test(x) && typeof x==='string');
}
export function evaluate(v) {
  const arms=[1,2].map(id=>({id,priorA:v['a'+id],priorB:v['b'+id],wins:0,losses:0}));
  for (const code of v.trials) arms[Number(code[0])-1][code[1]==='1'?'wins':'losses']++;
  for (const arm of arms) {
    arm.alpha=arm.priorA+arm.wins;
    arm.beta=arm.priorB+arm.losses;
    arm.mean=arm.alpha/(arm.alpha+arm.beta);
  }
  return {arms,nextRound:v.trials.length+1};
}
const role=roleFactory(equations);
const plus=role('update-shape','+','Incorporate evidence','Add the count for this arm and outcome to the matching prior shape.',['bs-shapes'],'Operator');
const total=role('total',denominator,...termGlosses[denominator].slice(0,2),['bs-predict'],'Operator');
const divide=role('mean-rule','/',...glossary['/'],['bs-predict'],'Operator');
const equal=role('equal','=',...syntax['='],['bs-shapes','bs-predict'],'Logic');
const rounded=role('approx','=','Rounded prediction','The formula uses the exact ratio. Its displayed decimal is rounded to four places.',['bs-predict'],'Logic');
function armRoles(id) {
  const parameter=(key,latex,name,definition,ids)=>role(key+id,latex,name+' · arm '+id,definition,ids,'Parameter','Variable',['Number','Shape']);
  const amount=(event,latex,key)=>role(key+id,latex,event+' · arm '+id,
    'Count only '+event.toLowerCase()+' on arm '+id+' before the next pull. This is the count used in the figure-based update.',
    ['bs-shapes','1.26',['1.27',count]],'Integer','Function',['Count']);
  return {
    a:parameter('prior-a',a0,'Prior α','Starting weight for successes before you see any results.',['1.25','bs-shapes','1.26']),
    b:parameter('prior-b',b0,'Prior β','Starting weight for failures before you see any results.',['1.25','bs-shapes','1.26']),
    wins:amount('Successes',one,'wins-'),losses:amount('Failures',zero,'losses-'),
    alpha:parameter('alpha-',at,'Updated α','The prior first shape plus observed successes. This follows Figure 1.4.',['bs-shapes','bs-predict','1.26']),
    beta:parameter('beta-',bt,'Updated β','The prior second shape plus observed failures. This follows Figure 1.4.',['bs-shapes','bs-predict','1.26']),
    mean:role('mean-'+id,prediction,'Next success · arm '+id,'The probability of success on the next pull, averaged over your current beliefs about this arm. This is equation 1.24 for a reward of one in a bandit without context.',['bs-predict',['1.24',predictive]],'probability','Function',['Posterior predictive','Expectation'])
  };
}
const roles=[armRoles(1),armRoles(2)];
export function workedLines(v) {
  return evaluate(v).arms.flatMap(({id,priorA,priorB,wins,losses,alpha,beta,mean})=>{
    const r=roles[id-1],a=value(alpha,r.alpha),b=value(beta,r.beta);
    const row=(name,label,result,pairs)=>calculation('arm-'+id+'-'+name,'Arm '+id,label,result,pairs);
    const relation=Math.abs(Number(fmt(mean))-mean)<1e-12?['=',equal]:[T`\approx`,rounded];
    const pred=row('predict','Next success',r.mean,[a,['/',divide],a,['+',total],b,relation,value(mean,r.mean)]);
    pred.latex=T`\frac{`+alpha+'}{'+alpha+'+'+beta+'}'+relation[0]+fmt(mean);
    return [
      row('alpha','First shape',r.alpha,[value(priorA,r.a),['+',plus],value(wins,r.wins),['=',equal],a]),
      row('beta','Second shape',r.beta,[value(priorB,r.b),['+',plus],value(losses,r.losses),['=',equal],b]),pred
    ];
  });
}
