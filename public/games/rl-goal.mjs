// Murphy, Reinforcement Learning: An Overview, §1.2.3, p. 19.
import {source as book} from './rl-murphy.mjs';
import {abstractSpan,concreteFormula} from '../assets/math-analyzer.mjs';

export const scenarioId='goal-conditioned-mdps';
export const title='1.2.3 Goal-conditioned MDPs';
const T=String.raw;
const reward=T`R(s,a\mid g)`, indicator=T`\mathbb{I}(s=g)`;
const similarity=T`\operatorname{sim}(s,g)`;
const image=T`\phi(s)`, text=T`\psi(g)`;
const dot=image+T`^\top`+text;
const norm=v=>T`\Vert`+v+T`\Vert`;
const lengths=norm(image)+norm(text);
const policy=T`\pi(a\mid s,g)`;
export const source={
  id:'murphy-2025-123',title:book.title,author:book.author,edition:book.edition,
  url:book.url.split('#')[0]+'#page=19',section:'§1.2.3 · p. 19 · equation 1.22',
  basis:'book',kind:'quote',findText:'Goal-conditioned MDPs',
  text:'A goal-conditioned policy of the form π(a|s, g) is sometimes called a universal policy',
  summary:'A reward can test exact success or measure similarity. Murphy compares an image with a sentence using their vector embeddings, then describes a policy that takes a goal as input.'
};
export const intro='Imagine standing at a fork in a trail. The paths stay the same, but changing the goal can change both the reward and which action you choose.';
export const introTerms={goal:['goal-sparse','g'],reward:['goal-sparse',reward],action:['goal-policy','a']};
const inline={badge:'p. 19',page:19};
export const equations=[
  {...inline,id:'goal-sparse',name:'Did you reach the goal?',
   explanation:'The indicator pays one when the current state matches the goal and zero otherwise. This sparse reward gives the same score for a near miss as for a distant one.',
   latex:reward+'='+indicator,links:[[reward,'transition']],
   terms:{indicator:T`\mathbb{I}`,'current state':'s',goal:'g','sparse reward':reward},
   aliases:['goal conditioned Markov decision process MDP sparse reward binary indicator exact match goal state achieved']},
  {...inline,id:'goal-dense',name:'How close did you get?',
   explanation:'Replace the yes-or-no test with a similarity score. This dense reward can distinguish two states even when neither one meets the goal.',
   latex:reward+'='+similarity,links:[[reward,'transition'],[similarity,'signal']],
   ref:['goal-sparse','transition','Same reward inputs'],
   terms:{'yes-or-no test':['goal-sparse',indicator],'similarity score':similarity,'dense reward':reward,goal:'g'},
   aliases:['dense reward signal similarity metric partial credit shaping']},
  {...inline,id:'goal-vectors',name:'Compare an image with a sentence',
   explanation:'Suppose the state is a camera image and the goal is a written instruction. A vision-language model can turn them into an image vector and a text vector in the same coordinate system.',
   latex:image+','+text,links:[[image,'weight'],[text,'weight']],
   terms:{state:'s',goal:'g','image vector':image,'text vector':text},
   aliases:['vision language model VLM image text vector embeddings state abstraction phi psi sentence']},
  {id:'1.22',page:19,name:'Measure the angle between the vectors',
   explanation:'The dot product depends on both direction and length. Dividing by the product of the two lengths gives cosine similarity, which depends only on the angle between the nonzero vectors.',
   latex:similarity+T`=\frac{`+dot+'}{'+lengths+'}',
   links:[[similarity,'signal'],[image,'weight'],[text,'weight']],ref:['goal-dense','signal','Dense reward'],
   terms:{'dot product':dot,Dividing:'/','product of the two lengths':lengths,'cosine similarity':similarity},
   aliases:['cosine similarity angle dot product normalized norm vector length transpose image text embeddings dense reward']},
  {...inline,id:'goal-policy',name:'Choose an action for this goal',
   explanation:'The same state can call for different actions when the goal changes. A universal policy takes both inputs and gives the probability of each possible action.',
   latex:policy,ref:['goal-sparse','transition','Goal in the reward'],
   terms:{state:'s',goal:'g','universal policy':T`\pi`,probability:policy,action:'a'},
   aliases:['universal policy goal conditioned RL multi goal multi task dynamics different tasks action probability']}
];
export const printed=T`R(s,a\mid s)=\mathbb{I}(s=g)`;
export const reference={...source,printed,equations:equations.map(({id,page,latex})=>({id,page,latex})),
  context:'Only 1.22 is numbered. Page 19 writes R(s,a|g) before and after the indicator but R(s,a|s) in that example. The display uses g consistently and flags the discrepancy. The goal may be a state or a description of a desired state. Sparse reward checks goal achievement. Dense reward can use cosine similarity of nonzero shared-space embeddings from a vision-language model. A universal policy conditions on the state and the goal. Multi-goal RL can keep dynamics fixed while changing goals. Multi-task RL can change the entire MDP including rewards and dynamics. Stop before §1.2.4.'};
export const example={
  id:'goal-lookouts',title:'A camera on a coastal trail',section:'Illustration of §1.2.3',basis:'authored-illustration',
  summary:'Each stop has a unique landmark. Compare the current photograph with the instruction to find a landmark. The numbers 1, 2 and 3 identify the lighthouse, windmill and cabin. Exact success compares landmark IDs. Invented base vectors (4,3), (0,5), (−4,3) stand in for visual and text embeddings. Only the image vector is scaled, by a positive factor. The illustrative policy moves one stop toward the goal or stays when there. It is deterministic. These data and the policy are not from Murphy.'
};

export const glossary={
  R:['Goal-conditioned reward','The score for taking an action in a state with a particular goal. Here the score checks the current state, so the action can affect future scores by changing the next state.'],
  s:['Current state','What the agent observes now. In the image example this is the picture from the camera.'],
  a:['Action','A choice the agent can make in its current state. The goal helps the policy decide which choice to make.'],
  g:['Goal','The target the agent is trying to reach. It can be a desired state or a description of one, such as a sentence.'],
  '∣':['Conditioning','Read this as “given.” In the reward it identifies the goal. In the policy it separates the proposed action from the state and goal used to choose it.'],
  '𝕀':['Indicator','Returns one if the comparison inside the parentheses is true and zero if it is false.'],
  sim:['Similarity','A function that scores how well the state matches the goal. In 1.22 its value is the cosine of the angle between two vectors, from −1 to 1.'],
  'ϕ':['Image encoder','A function that converts an image into a vector of numbers. Its output uses the same coordinates as the text encoder’s output.'],
  'ψ':['Text encoder','A function that converts the goal sentence into a vector in the same space as the image vector.'],
  '⊤':['Transpose','Turns the image column vector into a row. Multiplying that row by the text column vector gives the sum of the products of corresponding entries.'],
  '‖':['Euclidean norm','The paired bars give the vector’s length. Square the entries, add them and take the square root.'],
  '/':['Division','Divide the dot product by both vector lengths multiplied together. This cancels the effect of scaling either vector by a positive amount.'],
  'π':['Universal policy','A single rule gives a distribution over actions for each state and goal. Changing the goal can change which action is most likely.'],
  '=':['Equality','The expressions on the two sides have the same value.'],
  '(':['Opening parenthesis','Starts the inputs of a function or the condition checked by the indicator.'],
  ')':['Closing parenthesis','Ends the function inputs or the test inside the indicator.'],
  ',':['Separator','Separates function inputs or the two embeddings shown side by side.']
};
export function contextualGloss(symbol,id,type,index) {
  if (id==='goal-sparse' && symbol==='=' && index>8)
    return ['Goal test','Does the current state equal the target state? This comparison is the test inside the indicator.'];
}
export const termGlosses={
  [reward]:glossary.R,[indicator]:glossary['𝕀'],[similarity]:glossary.sim,
  [image]:['Image embedding','The vector that represents the current image. Each entry is a coordinate in the shared image and text space.','Embedding','Vector'],
  [text]:['Text embedding','The vector that represents the goal sentence. Its coordinates can be compared directly with those of the image.','Embedding','Vector'],
  [dot]:['Dot product','Multiply corresponding coordinates of the two vectors and add those products. This measures alignment but also depends on the lengths.','Number','Dot product'],
  [lengths]:['Product of lengths','Multiply the image vector’s length by the text vector’s length. Both must be positive for cosine similarity to be defined.','Number','Product'],
  [policy]:['Action probability','The chance that the policy chooses this particular action, given the current state and the goal.','probability','Function']
};

export const stops=['Lighthouse','Windmill','Cabin'];
const vectors=[[4,3],[0,5],[-4,3]];
export const controls=[
  ['state','Camera location',1,3,1,1,'landmark','s','state'],
  ['goal','Target landmark',1,3,1,2,'landmark','g','goal'],
  ['scale','Image vector scale',1,4,1,1,'scale','×','scale']
];
export const defaults=Object.fromEntries(controls.map(([id,,,,,n])=>[id,n]));
export const headings={state:'On the trail',scale:'Embedding'};
export const resetTitle='Restore the lighthouse view, windmill goal and original image vector';
export const initialRole='score';
export const formatValue=(unit,n)=>unit==='landmark'?stops[n-1]:n+'×';
export function evaluate({state,goal,scale}) {
  const base=vectors[state-1],photo=base.map(x=>scale*x),target=vectors[goal-1];
  const imageLength=Math.hypot(...photo),textLength=Math.hypot(...target);
  const product=photo[0]*target[0]+photo[1]*target[1];
  const score=product/(imageLength*textLength);
  const direction=Math.sign(goal-state);
  return {base,photo,target,product,imageLength,textLength,score,success:Number(state===goal),
    stateName:stops[state-1],goalName:stops[goal-1],action:['Left','Stay','Right'][direction+1],next:state+direction};
}

const byId=new Map(equations.map(eq=>[eq.id,eq]));
function role(key,latex,title,definition,ids,type,kind,types=[]) {
  return {key,latex,title,definition,type,kind,types,targets:ids.map(id=>abstractSpan(byId.get(id),latex))};
}
const all=equations.map(e=>e.id);
const state=role('state','s',...glossary.s,all,'State','Variable');
const goal=role('goal','g',...glossary.g,all,'Goal','Variable');
const act=role('action','a',...glossary.a,['goal-policy','goal-sparse','goal-dense'],'Action','Variable');
const test=role('match','s=g','Same landmark','Compare the landmark in the image with the one named in the instruction. The numbers are labels for landmarks, not distances.',['goal-sparse'],'Logic','Comparison');
const binary=role('success',indicator,'Sparse reward','One for the requested landmark and zero for any other view. A change in vector length cannot alter this test.',['goal-sparse'],'{1, 0}','Function',['Reward']);
const vectorRole=(key,latex,title,definition,type='Embedding',kind='Vector')=>role(key,latex,title,definition,['goal-vectors','1.22'],type,kind);
const scale=vectorRole('scale',image,'Image vector scale','A positive multiplier on the image embedding. It scales the dot product and image length equally, leaving their ratio unchanged.','Number','Scalar');
const base=vectorRole('base',image,'Unscaled image coordinates','The two coordinates assigned to this photograph before applying the scale. These are illustrative values.','Number','Coordinate');
const photo=vectorRole('photo',image,'Image coordinates','The entries of the scaled image vector. The dot product and image length use these same entries.','Number','Coordinate');
const target=vectorRole('target',text,'Text coordinates','The entries of the vector for the goal sentence. These stay fixed when you rescale the image.','Number','Coordinate');
const calculated=(key,latex,title,definition,kind)=>role(key,latex,title,definition,['1.22'],'Number',kind);
const product=calculated('product',dot,...termGlosses[dot].slice(0,2),'Dot product');
const imageLength=calculated('image-length',norm(image),'Image length','The square root of the sum of the squared image coordinates. Doubling the image scale doubles this length.','Norm');
const textLength=calculated('text-length',norm(text),'Text length','The length of the goal vector. All three invented text vectors have length five.','Norm');
const score=role('score',similarity,'Cosine similarity','The dense reward measures the alignment of the image and goal vectors. Matching directions score one. Perpendicular vectors score zero and an obtuse angle gives a negative score.',['1.22','goal-dense'],'Number','Function',['Reward','Similarity']);
const chance=role('chance',policy,...termGlosses[policy].slice(0,2),['goal-policy'],'probability','Function',['Policy']);
const choose=role('choose',T`\pi`,...glossary['π'],['goal-policy'],'probability','Function',['Policy','Distribution']);
const given=role('given',T`\mid`,...glossary['∣'],['goal-policy','goal-sparse','goal-dense'],'Logic','Conditioning');
const equals=role('equals','=',...glossary['='],['goal-sparse','goal-dense','1.22'],'Logic','Equality');
const divide=role('divide','/',...glossary['/'],['1.22'],'Operator','Division');
const multiply=role('lengths',lengths,...termGlosses[lengths].slice(0,2),['1.22'],'Operator','Multiplication');
const times=T`\times`;
const num=(n,r)=>[String(n),r];
const signed=(n,r,wrap=false)=>n>=0?[num(n,r)]:[
  ...(wrap?[['(',r]]:[]),['-',r],num(-n,r),...(wrap?[[ ')',r]]:[])
];
const pair=([x,y],r)=>[['(',r],...signed(x,r),[',',r],num(y,r),[')',r]];
function line(id,label,result,pairs,ref='1.22') {
  return {id:'lookout-'+id,ref,label,result,...concreteFormula(pairs)};
}
function lengthLine(id,label,[x,y],coordinate,length,result) {
  return line(id,label,result,[[T`\surd`,result],['(',result],...signed(x,coordinate,true),['2',result,'^'],
    ['+',result],num(y,coordinate),['2',result,'^'],[')',result],['=',equals],num(length,result)]);
}
export function workedLines(values) {
  const v=evaluate(values);
  const a=num(values.state,state),b=num(values.goal,goal);
  const cosine=line('score','Dense reward',score,[
    ...signed(v.product,product),['/',divide],num(v.imageLength,imageLength),[times,multiply],num(v.textLength,textLength),
    ['=',equals],...signed(v.score,score)]);
  // The display uses the same numerator / bar / denominator token order as the clickable roles.
  cosine.latex=T`\frac{`+v.product+'}{'+v.imageLength+times+v.textLength+'}='+v.score;
  return [
    line('match','Sparse reward',binary,[[T`\mathbb{I}`,binary],['(',binary],a,['=',test],b,[')',binary],['=',equals],num(v.success,binary)],'p. 19'),
    line('image','Image vector',photo,[num(values.scale,scale),[times,scale],...pair(v.base,base),['=',equals],...pair(v.photo,photo)]),
    line('text','Text vector',target,pair(v.target,target)),
    line('dot','Dot product',product,[...signed(v.photo[0],photo),[times,product],...signed(v.target[0],target,true),['+',product],
      num(v.photo[1],photo),[times,product],num(v.target[1],target),['=',equals],...signed(v.product,product)]),
    lengthLine('photo-size','Image length',v.photo,photo,v.imageLength,imageLength),
    lengthLine('goal-size','Text length',v.target,target,v.textLength,textLength),
    cosine,
    line('policy','Action probability',chance,[[T`\pi`,choose],['(',chance],[T`\text{`+v.action+'}',act],[T`\mid`,given],a,[',',chance],b,[')',chance],['=',equals],num(1,chance)],'p. 19')
  ];
}
export function groupedRole(line,from,to) {
  if (!line) return;
  if (from===to || line.roles.slice(from,to+1).every(r=>r===line.roles[from])) return line.roles[from];
  if (from===0 && (to===line.roles.length-1 || line.roles[to+1]===equals)) return line.result;
}
