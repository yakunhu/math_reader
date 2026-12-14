import {evaluate,figure,tabular,tableLines} from './rl-mdp.mjs';

function sourceLink(el,item,text) {
  return Object.assign(el('a','example-source',text+' ↗'),{href:item.url,target:'_blank',rel:'noopener'});
}

export function renderMDPSummary(root,{el,prose,linkAbstract}) {
  // The R on p_R and s on the noise are labels, separate from reward and state.
  for (const label of root.querySelectorAll('msub > [data-symbol=R],msubsup > [data-symbol=s]')) {
    label.dataset.symbolScope='label';
  }
  const block=el('section','book-example mdp-summary');
  const heading=el('div','section-row');
  heading.append(el('h3','','When the model fits in a table'),sourceLink(el,tabular,'Murphy · p. 19'));
  const intro=prose('States and actions can be continuous or discrete. When both sets are finite, a table can store the transition probabilities and mean rewards for every state and action.');
  linkAbstract(intro,{'transition probabilities':['1.18','p_S'],'mean rewards':['1.19','R(s_t,a_t,s_{t+1})']});
  const end=prose('With a known finite model, dynamic programming can find an optimal policy. When the model is unknown, the agent can learn from experience.');
  linkAbstract(end,{policy:['1.21','\\pi']});
  const note=prose('In control theory, the environment is the plant and the agent is the controller. The state is often called x, the action u, and a cost replaces the reward.','path-note');
  linkAbstract(note,{state:['mdp-step','s_t'],action:['mdp-step','a_t'],reward:['mdp-step','r_t']});
  block.append(heading,intro,end,note);
  root.append(block);
}

const percent=n=>Number((n*100).toFixed(6))+'%';
const number=n=>String(+n.toFixed(6));
export function renderMDP(root,values,lines,{el,workedProse,numericalRow,alias}) {
  const v=evaluate(values);
  const [chance,branch,action,first,second,path]=lines.map(numericalRow);
  const setup=el('section','book-example');
  const heading=el('div','section-row');
  heading.append(el('h2','','Two moves through three states'),sourceLink(el,figure,'Figure 1.3 · p. 18'));
  setup.append(heading,workedProse('Start in S₁ and take action a₀. The bars show the possible destinations in Figure 1.3. Subscripts on capital S name places, while those on lowercase s in the equations count steps.',
    {'Start in S₁':'start','take action a₀':'first'}));
  function value(key,label,n) {
    const button=el('button','',n);
    alias(button,key,label+' '+n);
    return button;
  }
  const panel=el('div','mdp-panel');
  const chart=el('div','mdp-branches');
  const headers=el('div','mdp-row small-label');
  headers.append(el('span','','To'),el('span','','Chance'),el('span','','Mean reward'));
  chart.append(headers);
  for(const [state,key,p,r,meanKey] of [['S₀','reach',v.toZero,v.mean,'branch-mean'],['S₁','stay',v.stay,0,'empty-mean'],['S₂','other',v.toTwo,0,'empty-mean']]) {
    const row=el('div','mdp-row'),track=el('i'),fill=el('i');
    fill.style.width=percent(p);
    track.append(fill);
    row.append(el('b','',state),track,value(key,'Chance of '+state,percent(p)),value(meanKey,'Mean reward in '+state,number(r)));
    chart.append(row);
  }
  const results=el('div','mdp-results');
  for (const [label,key,amount] of [['Mean for a₀','action-mean',number(v.actionMean)],['Exact path','path',percent(v.pathProbability)]]) {
    const metric=el('div');
    metric.append(el('span','small-label',label),value(key,label,amount));
    results.append(metric);
  }
  panel.append(chart,results);
  setup.append(panel,workedProse('The chance of staying in S₁ is fixed at 10%. Moving probability toward S₀ takes it from S₂.',
    {'staying in S₁':'stay','toward S₀':'reach','from S₂':'other'},'path-note'));
  const section=(title,text,terms,...rows)=>{
    const part=el('section','book-example');
    part.append(el('h3','',title),workedProse(text,terms),...rows);
    return part;
  };
  const moves=section('Which moves reach S₀?',
    'Score a move to S₀ as one and either other move as zero. The weighted average of these scores is the chance of reaching S₀.',
    {one:'indicator-hit',zero:'indicator-miss','weighted average':'average-noise','chance of reaching S₀':'reach'},chance);
  const rewards=section('What is a₀ worth before we move?',
    'Figure 1.3 gives a mean reward of +5 for reaching S₀. To illustrate how that could happen, we start with equal chances of receiving 10 or zero on that branch.',
    {'mean reward':'branch-mean','reaching S₀':'reach','receiving 10':'pay',zero:'zero'},branch);
  rewards.append(workedProse('Now include all three destinations. The other two pay zero, so only the first branch contributes to the average for this action.',
    {'other two pay zero':'empty-mean','first branch':'branch-mean','average for this action':'action-mean'}),action);
  const trajectory=section('What is the chance of this exact path?',
    'Suppose the agent chooses a₀ in S₁, reaches S₀ and receives 10. It then chooses a₁ in S₀, which always leads to S₂ and pays zero in this example.',
    {'chooses a₀':'first','reaches S₀':'reach','receives 10':'pay','chooses a₁':'second','leads to S₂':'arrive','pays zero':'certain-zero'},first,second);
  trajectory.append(workedProse('Multiply the starting probability by the two step probabilities. The illustrative policy changes the chance of this path, while the mean for a₀ assumes we already chose it.',
    {'starting probability':'start','two step probabilities':'path-product','chance of this path':'path','mean for a₀':'action-mean'}),path);
  const model=el('section','book-example mdp-table');
  const title=el('div','section-row');
  title.append(el('h3','','All six state and action pairs'),sourceLink(el,tabular,'Tabular models · p. 19'));
  const grid=el('table');
  grid.setAttribute('aria-label','Transition probabilities and conditional mean rewards for Figure 1.3 with the current inputs');
  const head=grid.createTHead().insertRow();
  for (const label of ['From','Action','To S₀','To S₁','To S₂','Mean if S₀']) head.append(el('th','',label));
  const body=grid.createTBody();
  for (const cells of tableLines(values)) {
    const row=body.insertRow();
    if (cells[2].result.key==='reach') row.className='mdp-focus';
    for (const line of cells) {
      const cell=row.insertCell();
      if (line) cell.append(numericalRow(line).querySelector('.formula'));
      else cell.textContent='—';
    }
  }
  model.append(title,workedProse('The table starts with Figure 1.3. In the highlighted row, the environment controls change the chance of reaching S₀ and the mean reward on arrival.',
    {'chance of reaching S₀':'reach','mean reward':'branch-mean'}),grid,
    workedProse('The last column gives the mean only for moves into S₀. The dash marks an impossible move. All moves into S₁ or S₂ have zero mean reward.',{},'path-note'));
  root.replaceChildren(setup,moves,rewards,trajectory,model);
}
