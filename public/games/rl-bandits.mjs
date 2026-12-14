// Murphy §1.2.5, pp. 19–20. The book gives inline expressions, no equation numbers.
import {bookInfo,page,syntax,roleFactory,calculation,value} from './rl-bandit-common.mjs';
export {groupedRole} from './rl-bandit-common.mjs';

export const scenarioId='contextual-bandits';
export const title='1.2.5 Contextual bandits';
export const source={...bookInfo,id:'murphy-2025-125',url:page(19),section:'§1.2.5 · pp. 19–20 · Contextual bandits',
  findText:'world state transition function is independent',text:'the world state transition function is independent of the action of the agent and the previous state',
  summary:'The context is observed. Actions affect the reward, and experience changes the agent’s beliefs about the reward model.'};
const ads={...bookInfo,id:'murphy-2025-125-ads',title:'Advertising and click-through rate',url:page(20),
  section:'§1.2.5 · p. 20 · Applications',findText:'online advertising system',text:'the relevance of the ad depends on the page',
  summary:'The agent sees page features and chooses an ad. The probability of a click can depend on both.'};
export const sources=[source,ads];
export const example={id:'two-pages',title:'One ad per page',section:'Worked example for §1.2.5',basis:'authored-illustration',
  summary:'Use Murphy’s advertising example with illustrative traffic and click probabilities. Trail and recipe pages each offer boots or pans. Each click pays one. Rates are known here so the learner can compare a policy that uses the page with both fixed ads. All inputs are percentages. The page mix is independent of the ad.'};

const T=String.raw;
const context='w_t',observation='o_t',action='a_t',freq='p(w_t)',reward='R(o,a)',rate='R(s_t,a_t)';
const conditional=T`p(w_t\mid w_{t-1},a_t)`, click=T`p(r_t=1\mid s_t,a_t)`;
const policy=T`\pi(s)`,choice='R(s,'+policy+')',score=T`V(\pi)`,weighted=T`\sum_s p(s)`+choice;
export const intro='In the game for §1.2.4 the wind was hidden. Here you see the page before deciding which ad to show, and the next page arrives independently of your choice.';
export const introTerms={'see the page':['ad-see',observation],'next page':['ad-draw',context]};
export const equations=[
  {id:'ad-draw',page:19,badge:'p. 19',name:'What determines the next context?',
   latex:conditional+'='+freq,links:[[context,'transition'],[freq,'weight']],
   explanation:'The environment draws the current context from the same distribution regardless of the previous context or the action. An ad choice can give you a clue about the page that prompted it, but it cannot change which page arrives next.',
   terms:{'current context':context,distribution:freq,'previous context':'w_{t-1}',action},
   aliases:['contextual bandit independent world state transition function exogenous context']},
  {id:'ad-see',page:19,badge:'p. 19',name:'Observe the context before acting',latex:observation+'='+context,
   links:[[context,'transition']],ref:['ad-draw','transition','Same context'],
   explanation:'The observation tells the agent exactly which context it faces. It can use that information to choose an action on this round.',
   terms:{observation,context},aliases:['observable context observation fully observed world state']},
  {id:'ad-reward',page:19,badge:'p. 19',name:'What the agent learns',latex:reward,links:[[reward,'signal']],
   explanation:'The expected reward can depend on both the observation and the action. The agent learns from the reward it receives for the chosen action, while the other possible outcomes remain unknown.',
   terms:{'expected reward':reward,observation:'o',action:'a'},aliases:['reward function internal belief learn feedback chosen action only']},
  {id:'ad-arms',page:19,badge:'p. 19',name:'A finite menu of actions',latex:T`\mathcal{A}=\{a_1,\ldots,a_K\}`,
   explanation:'Each available action is called an arm. If the context is constant or absent, choosing among these arms gives the ordinary multi-armed bandit.',
   terms:{'available action':'a_1',arms:T`\mathcal{A}`},aliases:['regular bandit finite set K arms multi armed slot machines constant context']},
  {id:'ad-fixed',page:20,badge:'p. 20',name:'What if the page carries no information?',latex:'R(a)=f(w_a)',scopes:{w:'arm-parameters'},
   links:[['R(a)','signal']],ref:['ad-reward','signal','Drop the context'],
   explanation:'With no useful context, each arm has its own parameters that determine its expected reward. Trying different arms helps identify which one pays most on average.',
   terms:{parameters:'w_a','expected reward':'R(a)'},aliases:['context free bandit parameters explore exploit reward model']},
  {id:'ad-ctr',page:20,badge:'Demo',derived:true,name:'One click is one unit of reward',latex:rate+'='+click,links:[[rate,'signal']],
   ref:['ad-reward','signal','Apply the reward'],
   explanation:'For an ad, the observed state describes the page and the action selects the ad. A click pays one and no click pays zero, so the expected reward is the click probability for that pair.',
   terms:{'observed state':'s_t',action,click:'r_t=1','expected reward':rate,'click probability':click},
   aliases:['online advertising web page click through rate CTR binary reward contextual bandits clinical trials']},
  {id:'ad-average',page:20,badge:'Demo',derived:true,name:'Average across the pages people visit',
   latex:score+'='+weighted,links:[['p(s)','weight'],[choice,'signal']],ref:['ad-ctr','signal','Weight each rate'],
   explanation:'A policy picks an ad for each page. Multiply each page’s share of traffic by the click rate for its chosen ad, then add the contributions to get the overall click-through rate.',
   terms:{policy,'share of traffic':'p(s)','click rate':choice,add:T`\sum_s`,'overall click-through rate':score},
   aliases:['traffic weighted average contextual policy value compare best fixed ad'] }
];
export const reference={...source,ads,equations:equations.map(({id,page,latex,derived})=>({id,page,latex,derived})),
  context:'Murphy uses a_t in the printed independence statement. Read this as the environment’s transition law. The context is observed before choosing the ad, so conditioning on the chosen ad in logged data can reveal its context. The ad cannot affect the arriving page, but it can affect clicks. A regular bandit has fixed context. In R(a)=f(w_a), w_a denotes arm parameters, distinct from the world state w_t. Murphy also gives treatment choice given patient features as an application. The last two equations are derived for binary clicks and a deterministic policy. The concrete choices are named by the trail and recipe fields, and rates are percentages. Only selected ads would yield feedback in a real bandit.'};
export const glossary={...syntax,
  w:['World state','The context drawn for a round. Here it describes the page a visitor is reading.'],
  s:['Observed state','Features of the page that can help predict which ad will be relevant.'],
  '𝒜':['Action set','The complete set of ads that the agent can choose from.'],
  K:['Number of arms','The finite number of actions in the menu. The final choice carries this index.'],
  '…':['Other arms','Continue listing the available choices up to the last arm.'],
  'π':['Policy','The rule that assigns an ad to each page type. A fixed policy can assign the same ad everywhere.'],
  V:['Value of the policy','The average probability of a click across all pages when this policy is used.'],
  '∑':['Sum over contexts','Add the contribution of each page type to the total click probability.']
};
export function contextualGloss(symbol,id) {
  if (symbol==='w' && id==='ad-fixed') return ['Arm parameters','Properties of this particular arm that determine its average reward. The subscript identifies the arm.'];
  if (symbol==='1' && id==='ad-arms') return ['First arm','Index the first action in the menu.'];
  if (symbol==='p' && id==='ad-ctr') return ['Click probability','The chance that a visitor clicks this ad on this page.'];
}
export const termGlosses={
  [context]:glossary.w,'w_{t-1}':['Previous context','The page that arrived one round earlier.','Context','Variable'],
  [freq]:['Context distribution','How frequently each context occurs independently of the ad choices.','Distribution','Function'],
  [observation]:glossary.o,[action]:glossary.a,'a_1':['First action','One of the possible arms.','Action','Variable'],
  'w_a':contextualGloss('w','ad-fixed'),[reward]:glossary.R,'R(a)':glossary.R,'s_t':glossary.s,
  [rate]:['Expected clicks per visit','The click probability for this page and ad.','probability','Function'],
  'r_t=1':['Click event','The visitor clicked the ad on this round.','Logic','Statement'],
  [click]:contextualGloss('p','ad-ctr'),[policy]:['Ad choice','Which ad the policy assigns to this page.','Action','Function'],
  'p(s)':['Traffic share','The fraction of visits that land on this type of page.','probability','Function'],
  [choice]:['Chosen click rate','The probability of a click on a page when you use the ad selected by the policy.','probability','Function'],
  [T`\sum_s`]:[...glossary['∑'],'Operator','Summation'],[score]:[...glossary.V,'probability','Function']
};

export const controls=[
  ['mix','Trail guide visits',0,100,5,60,'%','p','mix'],
  ['trailBoots','Boots ad',0,100,1,12,'%','R','trailBoots'],
  ['trailPans','Pans ad',0,100,1,4,'%','R','trailPans'],
  ['recipeBoots','Boots ad',0,100,1,3,'%','R','recipeBoots'],
  ['recipePans','Pans ad',0,100,1,10,'%','R','recipePans']
];
export const headings={mix:'Page traffic',trailBoots:'Trail guides · click rate',recipeBoots:'Recipes · click rate'};
export const defaults={...Object.fromEntries(controls.map(([k,,,,,v])=>[k,v])),trail:'Boots',recipe:'Boots'};
export const resetTitle='Restore the original traffic, click rates and ad choices';
export const initialRole='chosen';
export function restoreInputs(values,saved) {
  for (const key of ['trail','recipe']) if (saved?.[key]==='Pans') values[key]='Pans';
}
export function evaluate(v) {
  const avg=(x,y)=>(v.mix*x+(100-v.mix)*y)/10000;
  const boots=avg(v.trailBoots,v.recipeBoots),pans=avg(v.trailPans,v.recipePans);
  const chosen=avg(v['trail'+v.trail],v['recipe'+v.recipe]);
  const optimal=avg(Math.max(v.trailBoots,v.trailPans),Math.max(v.recipeBoots,v.recipePans));
  return {boots,pans,chosen,optimal,bestFixed:Math.max(boots,pans)};
}
const role=roleFactory(equations);
const share=(key,name)=>role(key,'p(s)',name+' traffic','The fraction of visits to '+name.toLowerCase()+'. Choosing another ad leaves this share unchanged.',['ad-average',['ad-draw',freq]]);
const trail=share('mix','Trail guides'),recipe=share('remaining','Recipes');
const rates=Object.fromEntries(controls.slice(1).map(([key])=>{
  const ad=key.endsWith('Boots')?'boots':'pans',page=key.startsWith('trail')?'a trail guide':'a recipe';
  const r=role(key,rate,'Click rate for '+ad,'The probability of a click when someone reading '+page+' sees the '+ad+' ad. Each click pays one unit.',['ad-ctr',['ad-average',choice]],'probability','Function',['Reward']);
  return [key,r];
}));
const multiply=role('weighted','p(s)'+choice,'Weight one page type','Multiply its traffic share by the probability of a click on this type of page.',['ad-average'],'Operator');
const add=role('sum',T`\sum_s`,...glossary['∑'],['ad-average'],'Operator');
const equal=role('equal','=',...glossary['='],['ad-average','ad-ctr'],'Logic');
const scores=Object.fromEntries([['boots','Always show boots'],['pans','Always show pans'],['chosen','Your policy'],['optimal','Best by page']].map(([key,label])=>[key,
  role(key,score,label,'The expected fraction of visits that lead to a click '+({boots:'using boots on both pages.',pans:'using pans on both pages.',chosen:'using your two ad choices.',optimal:'using the higher click rate on each page.'})[key],['ad-average'],'probability','Function',['Reward'])]));
export function workedLines(v) {
  const out=evaluate(v);
  function row(key,label,x,y) {
    const result=scores[key];
    return calculation('ads-'+key,'CTR',label,result,[value(v.mix/100,trail),[T`\times`,multiply],value(v[x]/100,rates[x]),['+',add],
      value(1-v.mix/100,recipe),[T`\times`,multiply],value(v[y]/100,rates[y]),['=',equal],value(out[key],result)]);
  }
  return [row('boots','Always boots','trailBoots','recipeBoots'),row('pans','Always pans','trailPans','recipePans'),
    row('chosen','Your choices','trail'+v.trail,'recipe'+v.recipe),
    row('optimal','Best by page',v.trailBoots>=v.trailPans?'trailBoots':'trailPans',v.recipeBoots>=v.recipePans?'recipeBoots':'recipePans')];
}
