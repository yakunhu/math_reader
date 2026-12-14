import {evaluate,figure} from './rl-universal.mjs';

function maze(values,v,el,alias) {
  const panel=el('div','maze-panel');
  const map=el('div','maze-map');
  // The drawing shows the two possibilities, without revealing a true location.
  map.innerHTML=`<svg viewBox="0 0 272 113" aria-hidden="true">
    <path d="M10 94V19H104V45H168V19H262V94H168V72H104V94Z" fill="#fffdf6" stroke="#a5beb1" stroke-width="2"/>
    <path d="M112 59H158m-7-6 7 6-7 6" fill="none" stroke="#297564" stroke-width="2.2" stroke-linecap="round"/>
    <g fill="#cee1d8" stroke="#305d57" stroke-width="2">
      <path d="M37 79V53a20 20 0 0 1 40 0v26Z"/><path d="M195 79V53a20 20 0 0 1 40 0v26Z"/>
    </g>
    <path d="M57 34V79M215 34V79" stroke="#71958a" stroke-width="1.5"/>
    <g fill="#305d57"><circle cx="67" cy="61" r="2.5"/><circle cx="225" cy="61" r="2.5"/></g>
    <circle cx="57" cy="19" r="8" fill="#eaa947" stroke="#97622e"/><circle cx="215" cy="19" r="8" fill="#599dde" stroke="#315d8f"/>
    <g text-anchor="middle" fill="#244949" font-size="12" font-weight="600"><text x="57" y="109">Left</text><text x="215" y="109">Right</text></g>
  </svg>`;
  const reading=el('button','lamp '+(values.cue?'blue':'amber'),values.cue?'Blue reading':'Amber reading');
  alias(reading,'reading','Observed color');
  map.append(reading);
  const beliefs=el('div','maze-beliefs');
  beliefs.append(el('h3','','Chance of being on the right'));
  for (const [label,key,n] of [['Before moving','prior',v.z],['After action','predicted',v.predicted],['After reading','posterior',v.posterior]]) {
    const row=el('div','bar');
    const track=el('i'),fill=el('i'),amount=el('button','',Number((100*n).toFixed(1))+'%');
    fill.style.width=100*n+'%';
    track.append(fill);
    alias(amount,key,label+' '+amount.textContent);
    row.append(el('span','',label),track,amount);
    beliefs.append(row);
  }
  panel.append(map,beliefs);
  return panel;
}

export function renderMaze(root,values,lines,{el,workedProse,numericalRow,alias}) {
  const v=evaluate(values);
  const [predict,decode,encode,right,left,revise,learn,choose]=lines.map(numericalRow);
  const room=el('section','book-example');
  const heading=el('div','section-row');
  const link=el('a','example-source','Figure 1.2 ↗');
  link.href=figure.url;
  link.target='_blank';
  link.rel='noopener';
  heading.append(el('h2','','Two doors in a maze'),el('span','small-label','Illustrative example'),link);
  room.append(heading,workedProse('The rooms look alike. The left lamp is amber and the right lamp is blue, but the sensor can report the wrong color.',
    {'wrong color':'error'}),
    maze(values,v,el,alias));
  const forecast=el('section','book-example');
  forecast.append(el('h3','','Predict the effect of the action'),
    workedProse('A crossing attempt from the left succeeds half the time. Waiting keeps you in place, and once you reach the right room you stay there.',
      {'crossing attempt':'move','half the time':'cross'}),
    predict,decode);
  const update=el('section','book-example');
  update.append(el('h3','','Use the new evidence'),
    workedProse('The sensor reports a pair of indicators for amber and blue. The encoder keeps only the blue indicator.',
      {'pair of indicators':'reading',encoder:'encode','blue indicator':'encoded'}),
    encode,workedProse('Weight each room by its chance of producing this reading. Divide the right room’s weight by the total to update the belief.',
      {'this reading':'reading',Divide:'update','right room’s weight':'right',belief:'posterior'}),
    right,left,revise);
  const message=values.accuracy===50?'Both rooms are equally likely to give this reading. The sensor adds no information.':
    v.predicted===0 || v.predicted===1?'The prediction rules out one room entirely. A noisy reading cannot restore a possibility assigned zero probability.':
    values.cue?'Blue is more likely in the right room, so the reading raises its probability.':'Amber is more likely in the left room, so the reading lowers the probability of the right room.';
  const terms=values.accuracy===50 ? {'this reading':'reading',sensor:'accuracy'} :
    v.predicted===0 || v.predicted===1 ? {prediction:'predicted',reading:'reading'} :
    {reading:'reading',probability:'posterior'};
  update.append(workedProse(message,terms,'path-note'));
  const learning=el('section','book-example');
  learning.append(el('h3','','Learn from the reward'),
    workedProse('In this example, a reward nudges the move tendency toward the action taken. The adjustment is larger when the agent thought it was on the left.',
      {reward:'reward','move tendency':'old','action taken':'move'}),
    learn,workedProse('The next crossing chance uses both the learned tendency and the updated probability of still being on the left.',
      {'next crossing chance':'nextMove','learned tendency':'updated'}),choose);
  root.replaceChildren(room,forecast,update,learning);
}
