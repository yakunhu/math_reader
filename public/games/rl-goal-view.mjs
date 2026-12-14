import {evaluate,source,stops} from './rl-goal.mjs';

export function renderGoalSummary(root,{el,prose,linkAbstract}) {
  const block=el('section','book-example mdp-summary');
  const end=prose('In multi-goal learning, you might change the destination while keeping the same trails. In multi-task learning, a different environment can change both where an action takes you and what reward you receive.');
  linkAbstract(end,{destination:['goal-policy','g'],action:['goal-policy','a'],reward:['goal-dense','R']});
  const note=prose('Notation on page 19. Murphy prints R(s, a | s) in the indicator example. We use R(s, a | g) to match the goal in the surrounding definition.','path-note');
  linkAbstract(note,{'R(s, a | g)':['goal-sparse',String.raw`R(s,a\mid g)`],goal:['goal-sparse','g']});
  block.append(el('h3','','Multiple goals or multiple tasks?'),end,note);
  root.append(block);
}

// Three equally spaced stops. The brackets mark the photograph and the pin marks the goal.
function coast(el,{state,goal}) {
  const scene=el('div','goal-scene');
  const x=i=>100+200*(i-1);
  scene.innerHTML=`<svg viewBox="0 0 600 142" role="img" aria-label="Coastal trail, left to right. Lighthouse, windmill, cabin. Camera at the ${stops[state-1]}. Goal at the ${stops[goal-1]}." xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="coast-sky" x2="0" y2="1"><stop stop-color="#c0e2df"/><stop offset="1" stop-color="#fff2ca"/></linearGradient>
      <g id="coast-pine"><path fill="#235a52" d="M0 0l-10 22h5l-10 19h30L5 22h5z"/><path stroke="#234a43" stroke-width="3" d="M0 38v8"/></g>
      <g id="coast-sail"><path d="M0 0V-35" stroke="#573e30" stroke-width="2"/><path d="M0-11H8V-35H0Z" fill="#fff9dc" stroke="#7d5f43" stroke-width="1.3"/></g>
    </defs>
    <path fill="url(#coast-sky)" d="M0 0h600v142H0z"/>
    <circle cx="190" cy="38" r="17" fill="#fff2b4"/>
    <path fill="#fffdf0" opacity=".85" d="M5 34q0-7 12-7 8-17 23-5 10-3 19 12zm348 12q3-8 17-9 8-19 28-5 14-4 22 14z"/>
    <path fill="none" stroke="#497a7b" stroke-width="1.6" d="M140 47q5-4 10 1 4-6 10-4m-3-12q4-3 7 1 3-5 8-3m253 0q5-4 10 1 4-6 10-4"/>
    <path fill="#87b9b4" d="M0 76l33-10 30 10 30-3 15 5 46-10 35 9 28-10 30 12 140 3 58-24 28 11 46-26 40 20 41-33v90H0z"/>
    <path fill="#64a9af" d="M0 79h600v63H0z"/><path stroke="#cae6d8" stroke-width="2" d="M5 86h46m73 4h54m-39-6h12m33 3h37M3 98h29"/>
    <path fill="#629686" d="M170 122q152-41 190-34 95-40 240-21v75H170z"/>
    <path fill="#8caa6c" d="M0 117q85-47 155-12 36 14 71-3 79-36 150 0 25 9 60-3 82-32 164 4v39H0z"/>
    <path fill="#447c64" d="M0 124q82-34 180 0t174-3q109-20 246-4v25H0z"/>
    <path fill="none" stroke="#ffe2ab" stroke-linecap="round" stroke-width="7" d="M0 135Q36 129 100 120T218 124Q246 126 300 120T411 121Q450 132 500 120T600 130"/>
    <g transform="translate(100 101)">
      <path fill="#fff7dd" stroke="#365c5e" stroke-width="2" d="M-14 0l6-50H8l6 50z"/>
      <path fill="#c86341" d="M-10-36h20l1 11h-22zM-12-13h24l2 12h-28z"/>
      <path fill="#ffdf92" stroke="#244c50" stroke-width="2.4" d="M-8-51v-12H8v12z"/>
      <path fill="#294d50" d="M-13-63L0-71l13 8zm0 11h26v4h-26zM-3 0v-10h6V0zM-2-44h4v6h-4z"/>
    </g>
    <g transform="translate(300 66)">
      <path fill="#edc182" stroke="#624c37" stroke-width="1.7" d="M-17 35l6-40h22l6 40z"/>
      <path fill="#9f5435" d="M-17-3L0-18 17-3z"/><path fill="#644638" d="M-4 35V23h8v12z"/>
      <g transform="rotate(36)"><use href="#coast-sail"/><use href="#coast-sail" transform="rotate(90)"/><use href="#coast-sail" transform="rotate(180)"/><use href="#coast-sail" transform="rotate(270)"/></g>
      <circle r="4" fill="#644638"/>
    </g>
    <use href="#coast-pine" x="451" y="56"/><use href="#coast-pine" x="547" y="48"/><use href="#coast-pine" x="568" y="62"/>
    <path fill="#90553b" d="M515 68V44h9v24z"/><path fill="#f7d79a" stroke="#864c33" stroke-width="2" d="M470 102V72l30-23 30 23v30z"/>
    <path fill="none" stroke="#a54a32" stroke-width="7" d="M462 76l38-29 38 29"/><path fill="#674634" d="M493 102V81h14v21zM477 80h9v10h-9zm37 0h9v10h-9z"/>
    ${[1,2,3].map(i=>`<circle cx="${x(i)}" cy="120" r="5" fill="white" stroke="#264d45" stroke-width="2"/>`).join("")}
    <path transform="translate(${x(state)} 0)" fill="none" stroke="#075c54" stroke-width="3.5" stroke-linecap="round" d="M-28 26h-17v16m90 0V26H28m-56 82h-17V92m90 0v16H28"/>
    <g transform="translate(${x(goal)} 0)"><path fill="#663e93" stroke="#fff" stroke-width="1.5" d="M0 31Q-11 19-11 14a11 11 0 1 1 22 0Q11 19 0 31Z"/><circle cy="14" r="4" fill="white"/></g>
  </svg>`;
  return scene;
}

export function renderGoal(root,values,lines,{el,workedProse,numericalRow,alias,setInput}) {
  const v=evaluate(values);
  const [sparse,image,text,dot,imageSize,textSize,dense,policy]=lines.map(numericalRow);
  const setup=el('section','book-example');
  const heading=el('div','section-row');
  heading.append(el('h2','','A camera on a coastal trail'),Object.assign(el('a','example-source','Based on p. 19 ↗'),
    {href:source.url,target:'_blank',rel:'noopener'}));
  const panel=el('div','goal-panel');
  const measures=el('div','goal-measures');
  for (const [key,label,value] of [
    ['state','Camera',values.state+' · '+v.stateName],['goal','Goal',values.goal+' · '+v.goalName],
    ['success','Sparse reward',v.success],['score','Dense reward',v.score]
  ]) {
    const cell=el('div'),button=el('button','',String(value).replace('-','−'));
    alias(button,key,label+' '+value);
    cell.append(el('span','small-label',label),button);
    measures.append(cell);
  }
  const scene=coast(el,values);
  // Position the two targets in scene coordinates. Using separate vertical
  // bands keeps the pin selectable when it is above the camera's landmark.
  for (const [key,index,label] of [['state',values.state,'Camera at '+v.stateName],['goal',values.goal,'Goal at '+v.goalName]]) {
    const hotspot=el('button','landmark-link');
    hotspot.style.left=((index-.5)*100/3)+'%';
    alias(hotspot,key,label);
    hotspot.title=label;
    scene.append(hotspot);
  }
  panel.append(scene,measures);
  const current='the '+v.stateName.toLowerCase(),prompt='Find the '+v.goalName.toLowerCase();
  setup.append(heading,workedProse('The camera frames '+current+'. Your instruction is “'+prompt+'.” The pin marks your destination.',
    {[current]:'state',[prompt]:'goal'}),panel);
  const move=el('button','goal-move',v.success?'Goal reached':v.action==='Right'?'Move right →':'← Move left');
  move.disabled=!!v.success;
  move.onclick=()=>setInput('state',v.next);
  const step=el('div','goal-step');
  step.append(workedProse(v.success?'The landmark matches the goal. The policy now chooses to stay.':'The policy moves one stop toward the goal. The rewards above describe the current photograph.',
    v.success?{landmark:'state',goal:'goal',policy:'choose',stay:'action'}:{policy:'choose','one stop':'action',goal:'goal',photograph:'state'}),move);
  setup.append(step);
  const section=(title,copy,terms,...rows)=>{
    const node=el('section','book-example');
    node.append(el('h3','',title),workedProse(copy,terms),...rows);
    return node;
  };
  const exact=section('Check for an exact match',
    'The numbers identify stops from left to right. The indicator compares the photographed landmark with the requested landmark and pays one only if they match.',
    {indicator:'success','photographed landmark':'state','requested landmark':'goal',match:'match'},sparse);
  const vectors=section('Turn the photo and instruction into vectors',
    'Each landmark has a pair of invented coordinates. Scale the image vector while keeping the text vector fixed to see what changes.',
    {'invented coordinates':'base',Scale:'scale','image vector':'photo','text vector':'target'},image,text);
  const calculation=section('Compute the similarity',
    'Multiply the corresponding entries and add to get the dot product. To find each length, square the entries, add them and take the square root.',
    {'corresponding entries':'photo','dot product':'product','square root':'image-length'},dot,imageSize,textSize);
  const interpretation=v.success?'The vectors point in the same direction, so the cosine is one.':
    v.score<0?'The angle exceeds 90°, so the cosine is negative.':'The vectors partly align, so the cosine gives partial credit even though the sparse reward is zero.';
  calculation.append(workedProse('Divide by both lengths to cancel the image scale. '+interpretation,
    {Divide:'divide','both lengths':'lengths','image scale':'scale',cosine:'score',...(!v.success && v.score>0?{'sparse reward':'success'}:{})}),dense);
  const choice=section('Which action does the policy choose?',
    'This rule always chooses the indicated action, so its probability is one. Change the goal while keeping the camera still to see when the action changes.',
    {rule:'choose','indicated action':'action',probability:'chance',goal:'goal',camera:'state'},policy);
  root.replaceChildren(setup,exact,vectors,calculation,choice);
}
