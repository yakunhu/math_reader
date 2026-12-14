import {bindAnalyzer,renderMath} from './math-analyzer.mjs';
import {tourExample} from '../games/rl-scenarios.mjs';

const {scenario,equation}=tourExample;
const definitions={
  c:'The hidden wind for this level. It can be a headwind or a tailwind, and it stays the same until the next level.',
  '∼':'The game randomly chooses a wind direction using the probabilities in p(c).',
  p:'This function gives the probability of each possible wind direction.',
  '(':'This marks the start of the input to p. Here the input is a possible wind direction.',
  ')':'This marks the end of the input to p. Together, p(c) describes the probabilities of the possible winds.'
};

export function bindQuickTour(explainSelection) {
  const byId=id=>document.getElementById(id);
  const start=byId('tourStart'),dialog=byId('tourHighlight'),tip=byId('tourScenarios');
  const select=byId('roundSelect'),example=byId('tourExample'),practice=byId('tourPractice');
  const heading=byId('tourHeading'),instructions=byId('tourInstructions'),feedback=byId('tourFeedback');
  const focus=element=>element.focus({preventScroll:true});
  const touch=matchMedia('(pointer: coarse)').matches;
  if (touch) {
    byId('tourChooseText').textContent='Tap the title or the down arrow above, then choose another section from the list.';
  }

  // Use the lesson's selection engine, but keep practice separate from the lesson.
  byId('tourSource').textContent=scenario.title;
  renderMath(example,equation.latex,{id:equation.id});
  let step,request;
  function cancelRequest() {
    request?.abort();
    request=undefined;
  }
  function showAnswer(label,text,busy=false) {
    byId('tourTerm').textContent=label;
    byId('tourMeaning').textContent=text;
    feedback.setAttribute('aria-busy',String(busy));
  }
  function stopPreview() {
    delete practice.dataset.preview;
  }
  const sample=bindAnalyzer(example,{
    inspect({keys}) {
      cancelRequest();
      stopPreview();
      if (keys.length===1) {
        const symbol=keys[0];
        showAnswer(symbol+' · '+scenario.glossary[symbol][0],definitions[symbol]);
      } else if (step===1) {
        showAnswer('','Try one symbol here. The next step covers dragging.');
      }
    },
    async explain(selection) {
      if (step!==2) return;
      const controller=new AbortController();
      request=controller;
      const label=selection.keys.join('').replace('∼',' ∼ ').trim()+' · AI explanation';
      showAnswer(label,'Reading your selection…',true);
      try {
        const reply=await explainSelection(selection,controller.signal);
        if (!controller.signal.aborted) showAnswer(label,reply);
      } catch (error) {
        if (!controller.signal.aborted) showAnswer(label,error.message);
      }
    },
    onClear() {
      cancelRequest();
      showAnswer('',step===1?'Matching symbols light up together.':'When you release, AI explains the highlighted part.');
    }
  });
  example.addEventListener('pointerdown',stopPreview,true);
  example.addEventListener('focusin',stopPreview);

  function hideTip() {
    tip.hidden=true;
    select.removeAttribute('aria-describedby');
  }
  function showPractice(number) {
    hideTip();
    step=number;
    byId('tourStep').textContent='Quick tour · '+step+' of 3';
    byId('tourPrev').hidden=step===1;
    if (step===1) {
      heading.textContent=touch?'Tap to define a symbol':'Click to define a symbol';
      instructions.textContent=touch?'Tap c to see what stays hidden during a level.':'Click c to see what stays hidden during a level.';
    } else {
      heading.textContent='Drag to highlight multiple terms';
      instructions.textContent=(touch?'Drag your finger':'Click and drag')+' across p(c), from p to the closing parenthesis.';
    }
    sample.clear();
    practice.dataset.preview=step===1?'click':'drag';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    focus(heading);
  }
  start.onclick=()=>showPractice(1);
  byId('tourPrev').onclick=()=>showPractice(1);
  byId('tourBack').onclick=()=>showPractice(2);
  dialog.addEventListener('close',cancelRequest);
  byId('tourSkip').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  byId('tourNext').onclick=()=>{
    if (step===1) return showPractice(2);
    dialog.close();
    tip.hidden=false;
    select.setAttribute('aria-describedby','tourChoose tourChooseText');
    focus(select);
    select.scrollIntoView({block:'nearest'});
  };
  function finish() {
    hideTip();
    focus(select);
  }
  byId('tourDone').onclick=finish;
  select.addEventListener('change',hideTip);
  document.addEventListener('keydown',event=>{
    if (!tip.hidden && event.key==='Escape') finish();
  });
  for (const name of ['pointerdown','focusin']) {
    document.addEventListener(name,event=>{
      if (!tip.hidden && !event.target.closest('.scenario-name,#tourScenarios')) hideTip();
    });
  }
  // Open once per tab, independent of the last lesson saved in this browser.
  try {
    if (sessionStorage.getItem('math-reader.tour')) return;
    sessionStorage.setItem('math-reader.tour','seen');
  } catch {
    // Scenario changes reload the page, so don't interrupt those when storage is blocked.
    if (performance.getEntriesByType('navigation')[0]?.type!=='navigate') return;
  }
  showPractice(1);
}
