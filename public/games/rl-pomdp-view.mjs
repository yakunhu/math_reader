import {evaluate,source} from './rl-pomdp.mjs';

export function renderForecast(root,values,lines,{el,workedProse,numericalRow,alias}) {
  const result=evaluate(values);
  const [first,cross,sensor,pair,paths,unfiltered,right,left,belief,prediction,forecast]=lines.map(numericalRow);
  const setup=el('section','book-example');
  const heading=el('div','section-row');
  const link=el('a','example-source','Murphy · pp. 17–18 ↗');
  Object.assign(link,{href:source.url,target:'_blank',rel:'noopener'});
  heading.append(el('h2','','Will the next reading be blue?'),el('span','small-label','Illustrative example'),link);
  setup.append(heading,workedProse('The left lamp is amber and the right lamp is blue. You read the sensor, try to cross from left to right, then read it again. If you start on the right, you stay there.',
    {'read the sensor':'cue','cross from left to right':'cross','start on the right':'prior','stay there':'stay'}));
  const comparison=el('div','forecast-panel');
  first.className='first-signal '+result.firstReading;
  first.querySelector('.line-label').textContent='First reading';
  const graph=el('div','forecast-graph');
  graph.append(el('h3','','Chance of a blue reading next'));
  for (const [label,key,n] of [['Actions alone','actions-only',result.actionsOnly],['With first reading','with-evidence',result.withEvidence]]) {
    const row=el('div','bar');
    const track=el('i'),fill=el('i'),amount=el('button','',Number((n*100).toFixed(2))+'%');
    fill.style.width=n*100+'%';
    track.append(fill);
    alias(amount,key,label+' '+amount.textContent);
    row.append(el('span','',label),track,amount);
    graph.append(row);
  }
  comparison.append(first,graph);
  setup.append(comparison);
  const effect=(text,terms)=>workedProse(text,terms,'path-note');
  if (values.accuracy===50) setup.append(effect(
    'The sensor is equally likely to report either color in either room. The first reading gives no information.',
    {sensor:'accuracy','first reading':'cue'}));
  else if (values.prior===0 || values.prior===100) setup.append(effect(
    'The starting room is already known, so the noisy first reading cannot change your belief.',
    {'starting room':'prior','first reading':'cue',belief:'belief'}));
  else if (values.cross===100) setup.append(effect(
    'The attempt always ends on the right. Learning where you started no longer changes the forecast.',
    {attempt:'cross',forecast:'with-evidence'}));
  else if (values.cue) setup.append(effect(
    'Seeing blue makes a start on the right more likely. That raises the chance of seeing blue again.',
    {'Seeing blue':'cue','chance of seeing blue again':'with-evidence'}));
  else setup.append(effect(
    'Seeing amber makes a start on the left more likely. That lowers the chance of seeing blue next.',
    {'Seeing amber':'cue','chance of seeing blue next':'with-evidence'}));
  function section(title,text,terms,...rows) {
    const part=el('section','book-example');
    part.append(el('h3','',title),workedProse(text,terms),...rows);
    return part;
  }
  const models=section('From noise to probabilities',
    'A successful crossing scores one and a failed attempt scores zero. The sensor uses the same test for reporting blue from the right room. Weight each outcome by its probability.',
    {'successful crossing':'crossed',one:'crossed','failed attempt':'blocked',zero:'blocked','reporting blue from the right room':'accuracy'},cross,sensor,pair);
  const actions=section('Use only the action',
    'There are two ways to end up on the right. Start there and stay, or start on the left and cross. Equation 1.17 adds these paths, and the printed right side of 1.16 uses that total.',
    {'end up on the right':'before','Start there':'prior',stay:'stay',cross:'cross','that total':'before'},paths,unfiltered);
  const adjust=section('Use the first reading too',
    'Multiply each starting probability by the chance of seeing '+result.firstReading+' in that room. Divide the right room’s weight by the sum of both weights to get your revised belief.',
    {Divide:'normalize','right room’s weight':'right-evidence','revised belief':'belief'},right,left,belief);
  adjust.append(workedProse('Run the same prediction again using this belief. Only the starting weights have changed.',
    {prediction:'with-evidence',belief:'belief'}),prediction,forecast);
  root.replaceChildren(setup,models,actions,adjust);
}
