import {evaluate,fmt,source} from './rl-context.mjs';

export function renderContextSummary(root,{el,prose,linkAbstract}) {
  root.classList.add('context-model');
  root.querySelector('.sheet-heading h2').textContent='Illustrative equations';
  const block=el('section','book-example mdp-summary');
  const general=prose('Learning to handle a new starting position on a familiar level means generalizing across states. Succeeding when a new level changes the rules means generalizing across environments.');
  linkAbstract(general,{'starting position':['ctx-state','s_t'],rules:['ctx-draw','c']});
  const hidden=prose('Here the agent is uncertain about the model itself. That makes this an epistemic POMDP, a partially observed decision process with hidden model parameters.');
  linkAbstract(hidden,{'hidden model parameters':['ctx-state','c']});
  const contrast=prose('In the contextual bandit in §1.2.5, the agent sees the context before choosing each action. Here it must infer the setting from experience.');
  linkAbstract(contrast,{action:['ctx-transition','a_t'],setting:['ctx-state','c']});
  block.append(el('h3','','When does learning transfer?'),general,hidden,contrast);
  root.append(block);
}

// The scene shows only public information. No visual cue encodes the wind before the choice.
function valley(el,{clue,result}) {
  const scene=el('div','wind-scene');
  const landed=result && result.points>0;
  const flight=clue==='none'?'':clue==='crossed'?'M177 70Q291 11 460 72':'M177 70Q260 40 310 142';
  const label=clue==='none'?'Glider ready':clue==='crossed'?'Glider crossed':'Glider fell short';
  scene.innerHTML=`<svg viewBox="0 0 640 166" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Two cliffs with a rope bridge. ${label}.">
    <defs>
      <linearGradient id="pass-sky" x2="0" y2="1"><stop stop-color="#99cbd9"/><stop offset=".65" stop-color="#ffe9bd"/><stop offset="1" stop-color="#ffe0aa"/></linearGradient>
      <g id="pass-pine"><path d="M0-47L-10-24H-6L-15-7H15L6-24H10Z" fill="#245b57"/><path d="M0-11V1" stroke="#334e41" stroke-width="4"/></g>
      <g id="pass-rock">
        <path d="M0 89H194L187 104L169 112L159 142L137 166H0Z" fill="#9b624d"/>
        <path d="M0 112L80 123L107 166H0ZM121 102L153 121L136 166L114 140Z" fill="#714944"/>
        <path d="M38 102L105 109L133 129L111 122L59 119ZM151 100H187L169 111L157 140Z" fill="#c98456"/>
        <path d="M0 79Q36 75 63 84H191L196 91L185 99L145 97L99 103L0 98Z" fill="#719860"/>
        <path d="M0 79Q36 74 64 82H190L196 90H0Z" fill="#b7c974"/>
        <use href="#pass-pine" transform="translate(41 81) scale(1.4)"/><use href="#pass-pine" transform="translate(16 80) scale(.9)"/>
        <use href="#pass-pine" transform="translate(73 83) scale(.75)"/>
      </g>
      <g id="pass-player" stroke="#26484b" stroke-width="1.8" stroke-linejoin="round">
        <path d="M-5-10L-7 0H-1M4-10L7 0H12" fill="none" stroke-width="3.5"/>
        <rect x="-13" y="-23" width="9" height="16" rx="3" fill="#563f65"/>
        <path d="M-7-26H5L9-7H-8Z" fill="#db6c3d"/><path d="M-2-22L5-15L11-17" fill="none" stroke-width="3"/>
        <circle cx="1" cy="-31" r="9.5" fill="#f5c380"/><path d="M-10-32Q-8-47 7-41L10-34H14V-31Z" fill="#126563"/>
        <circle cx="6" cy="-30" r="1.2" fill="#253742" stroke="none"/>
      </g>
    </defs>
    <path fill="url(#pass-sky)" d="M0 0H640V166H0Z"/>
    <circle cx="388" cy="41" r="23" fill="#fff7ce"/>
    <path fill="#fff9e9" opacity=".85" d="M57 34q8-10 18-7 7-22 28-13 9 3 12 12 15-4 22 8zm409-1q4-7 16-7 9-18 23-7 18-2 20 14z"/>
    <path d="M0 96L94 41L130 64L200 14L266 78L304 48L333 69L367 50L410 82L485 39L550 88L640 22V166H0Z" fill="#92b4b6"/>
    <path d="M156 45L200 14L237 50L211 39L204 47L190 34ZM269 75L304 48L331 68L305 60L299 65L291 61Z" fill="#e7f0e6"/>
    <path d="M0 98L60 60L149 109L239 69L320 110L419 64L508 93L586 46L640 67V166H0Z" fill="#5c8d90"/>
    <path d="M0 99L148 85L261 135L391 114L477 84L640 103V166H0Z" fill="#397073"/>
    <path d="M170 82Q320 173 470 82" fill="none" stroke="#65483b" stroke-width="8"/>
    <path d="M170 80Q320 171 470 80" fill="none" stroke="#e7b36e" stroke-width="6" stroke-dasharray="9 2"/>
    <path d="M170 60Q320 151 470 60M208 80v20m37-5v20m37-12v20m38-18v21m38-23v20m37-28v20m37-35v20" fill="none" stroke="#5f4938" stroke-width="2"/>
    <use href="#pass-rock"/><use href="#pass-rock" transform="translate(640 0) scale(-1 1)"/>
    <path d="M171 90V56M469 90V56M548 83V32" stroke="#604939" stroke-width="5" stroke-linecap="round"/>
    <path d="M550 33L584 43L550 55Z" fill="#ba492c"/>
    ${flight?`<path d="${flight}" fill="none" stroke="#293e57" stroke-width="2.2" stroke-dasharray="4 5"/>`:""}
    <g transform="${clue==="none"?"translate(116 58)":clue==="crossed"?"translate(454 66) rotate(13)":"translate(310 141) rotate(60)"}">
      <path d="M-15-7L15-4L-4 8L-6 0Z" fill="#fffaf0" stroke="#304f63" stroke-width="1.6"/><path d="M-6 0L15-4L-4 8Z" fill="#a2cadb" stroke="#304f63"/>
    </g>
    <use href="#pass-player" transform="${landed?"translate(504 83)":result?"translate(351 162) rotate(25)":"translate(145 83)"}"/>
  </svg>`;
  return scene;
}

export function renderContext(root,values,lines,{el,workedProse,numericalRow,alias,episode,refresh}) {
  const v=evaluate(values),{clue,result}=values;
  const setup=el('section','book-example');
  const heading=el('div','section-row');
  heading.append(el('h2','','Jump or take the bridge?'),Object.assign(el('a','example-source','Based on p. 19 ↗'),
    {href:source.url,target:'_blank',rel:'noopener'}));
  const intro=workedProse('Each level draws a hidden wind that stays fixed. Send a free test glider for a clue, or pick a route now. Changing a slider starts a new level.',
    {'draws a hidden wind':'prior'});
  const panel=el('div','wind-panel');
  const measures=el('div','goal-measures wind-measures');
  const amount=(key,label,n)=>{
    const button=el('button','',n);
    alias(button,key,label+' '+n);
    return button;
  };
  for (const [key,label,n] of [
    ['tail-belief','Tailwind chance',fmt(v.beliefA*100)+'%'],['jump','Jump · mean',fmt(v.jump)],['bridge','Bridge · sure',v.bridge]
  ]) {
    const cell=el('div');
    cell.append(el('span','small-label',label),amount(key,label,n));
    measures.append(cell);
  }
  const status=el('div','wind-status');
  status.setAttribute('role','status');
  const message=clue==='none'?'No test flight':clue==='crossed'?'Glider crossed':'Glider fell short';
  status.append(el('span','',message));
  if (result) {
    const {action,wind,points}=result;
    const route=action==='bridge'?'Bridge taken':points?'Jump landed':'Jump missed';
    const key=action==='bridge'?'bridge':points?wind+'-prize':'miss-pay';
    const score=el('span','',route+' · ');
    score.append(amount(key,'Points earned',points+(points===1?' point':' points')));
    status.append(score);
  }
  status.append(el('strong','',result?(result.wind==='tail'?'Tailwind':'Headwind'):'Wind hidden'));
  panel.append(valley(el,values),status,measures);
  const buttons=el('div','wind-actions');
  for (const [id,label] of [['test','Send glider'],['jump','Jump'],['bridge','Take bridge'],['reset','New level']]) {
    const button=el('button','',label);
    button.dataset.play=id;
    button.disabled=id!=='reset' && (!!result || id==='test' && clue!=='none');
    button.onclick=()=>{
      if (id==='reset') episode.restart();
      else episode.act(id);
      refresh();
      const next=values.result?'reset':id==='test'?'jump':'test';
      root.querySelector('[data-play="'+next+'"]').focus({preventScroll:true});
    };
    buttons.append(button);
  }
  setup.append(heading,intro,panel,buttons);
  if (result) setup.append(workedProse('The wind is now revealed. The jump estimate above uses only the information available before you chose a route.',{'jump estimate':'jump'},'path-note'));

  const [tail,head,tailWeight,headWeight,tailBelief,headBelief,jump,bridge]=lines.map(numericalRow);
  const section=(name,copy,terms,...rows)=>{
    const part=el('section','book-example');
    part.append(el('h3','',name),workedProse(copy,terms),...rows);
    return part;
  };
  const pay=section('What would a jump earn in each wind?',
    'A successful jump pays 6 points with a tailwind or 10 points with a headwind. A miss pays zero, so the larger prize can still have the lower average payout.',
    {'6 points':'tail-prize','10 points':'head-prize',zero:'miss-pay'},tail,head);
  const info=clue==='none'?
    ['Before a test flight, both winds get a multiplier of one. Sending the glider replaces each multiplier with the chance of that flight result under the corresponding wind.',
      {'multiplier of one':'no-clue'}]:
    clue==='crossed'?
      ['The glider crossed. Multiply each wind’s starting chance by how likely the glider was to cross with a tailwind or cross with a headwind.',
        {'starting chance':'prior','cross with a tailwind':'tail-cross','cross with a headwind':'head-cross'}]:
      ['The glider fell short. Weight each wind by the probability of a miss with a tailwind or a miss with a headwind.',
        {'miss with a tailwind':'tail-miss','miss with a headwind':'head-miss'}];
  const evidence=section('How does the flight change your estimate?',...info,tailWeight,headWeight);
  evidence.append(workedProse('Divide each weight by the sum of both weights. The resulting chances tell you how much support the evidence gives each wind.',
    {Divide:'divide','sum of both weights':'total'}),tailBelief,headBelief);
  const decision=section('Compare the two routes',
    'Weight the mean for a tailwind and the mean for a headwind by their respective probabilities. The bridge pays the same amount in either wind.',
    {'mean for a tailwind':'tail-mean','mean for a headwind':'head-mean',bridge:'bridge'},jump,bridge);
  decision.append(workedProse('A glider and a jump have the same crossing chance for a given wind. Their outcomes are independent once you know that wind, so a successful test never guarantees a successful jump.',{},'path-note'));
  root.replaceChildren(setup,pay,evidence,decision);
}
