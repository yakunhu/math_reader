import {bindAnalyzer,renderMath} from './math-analyzer.mjs';

export function bindQuickTour({firstVisit}) {
  const byId=id=>document.getElementById(id);
  const start=byId('tourStart'),dialog=byId('tourHighlight'),tip=byId('tourScenarios');
  const select=byId('roundSelect'),example=byId('tourExample'),practice=byId('tourPractice');
  const feedback=byId('tourFeedback');
  const focus=element=>element.focus({preventScroll:true});
  const touch=matchMedia('(pointer: coarse)').matches;
  if (touch) {
    byId('tourInstructions').textContent='Tap a symbol to highlight every match. Then drag your finger across x + y.';
    byId('tourChooseText').textContent='Tap the title or the down arrow above, then choose another section from the list.';
  }

  // Practice with the lesson's selection engine, without an AI request or a change to the lesson.
  renderMath(example,'x+y=y+x',{id:'practice'});
  const hint='In a lesson, dragging asks AI to explain the highlighted expression.';
  const stopPreview=()=>practice.classList.remove('previewing');
  const sample=bindAnalyzer(example,{
    inspect({keys}) {
      stopPreview();
      feedback.textContent=keys.length>1
        ? 'You highlighted '+keys.join(' ')+'. In a lesson, AI explains your selection.'
        : (keys[0]==='='?'You selected the equals sign.':'Both copies are highlighted.')+' Now drag across x + y.';
    },
    explain() {},
    onClear() {feedback.textContent=hint;}
  });
  example.addEventListener('pointerdown',stopPreview,true);
  example.addEventListener('focusin',stopPreview);

  function hideTip() {
    tip.hidden=true;
    select.removeAttribute('aria-describedby');
  }
  function showPractice() {
    hideTip();
    sample.clear();
    practice.classList.add('previewing');
    dialog.showModal();
  }
  start.onclick=showPractice;
  byId('tourBack').onclick=showPractice;
  byId('tourSkip').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  byId('tourNext').onclick=()=>{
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
  // The reader already remembers the last scenario across visits, including deep links.
  if (firstVisit) {
    try {
      if (sessionStorage.getItem('math-reader.tour')) return;
      sessionStorage.setItem('math-reader.tour','seen');
    } catch { return; } // With storage blocked, leave the tour available on demand.
    showPractice();
  }
}
