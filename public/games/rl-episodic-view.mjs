import {evaluate,example} from './rl-episodic.mjs';

// The horizontal axis is a fixed 0–40 step range. Both markers share the
// same scale, including when the order of the two delays is reversed.
function discountPlot(values,result,alias) {
  const ns='http://www.w3.org/2000/svg';
  function svg(name,attrs) {
    const node=document.createElementNS(ns,name);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    return node;
  }
  const graph=svg('svg',{viewBox:'0 0 640 82',class:'discount-plot',role:'group','aria-label':'Discounted return by delay, from zero to forty steps'});
  const x=n=>14+15.3*n, y=n=>68-(values.reward>0?54*result.discount**n:0);
  const coords=Array.from({length:41},(_,i)=>x(i)+','+y(i));
  graph.append(svg('polygon',{points:[x(0)+',68',...coords,x(40)+',68'].join(' '),fill:'#d5ebe0'}));
  for (let i=0;i<=40;i++) graph.append(svg('line',{x1:x(i),x2:x(i),y1:68,y2:i%5?71:75,stroke:'#829e97'}));
  graph.append(svg('line',{x1:14,x2:626,y1:68,y2:68,stroke:'#a0bcb3'}),
    svg('polyline',{points:coords.join(' '),fill:'none',stroke:'#478e7e','stroke-width':2.3,'stroke-linejoin':'round'}));
  for (const [id,color] of [['a','#62469e'],['b','#006a58']]) {
    const delay=values[id],cx=x(delay),cy=y(delay);
    const marker=svg('g',{class:'delay-point'});
    alias(marker,'result-'+id,'Return at finish '+id.toUpperCase());
    marker.append(svg('line',{x1:cx,y1:cy,x2:cx,y2:68,stroke:color,'stroke-width':1.5,'stroke-dasharray':'3 3'}),
      svg('circle',{cx,cy,r:values.a===values.b && id==='a'?10:6,fill:color,stroke:'#fffdf6','stroke-width':2}));
    graph.append(marker);
  }
  return graph;
}

export function renderExamples(root,values,lines,{el,workedProse,numericalRow,alias,expanded}) {
  const result=evaluate(values);
  const [a,b,both,stop,length,duration]=lines.map(numericalRow);
  function section(name) {
    const box=el('section','book-example');
    const header=el('div','section-row');
    const source=el('a','example-source','Murphy · p. 15 ↗');
    source.href=example.url;
    source.target='_blank';
    source.rel='noopener';
    header.append(el('h2','',name),source);
    box.append(header);
    return box;
  }
  const payoff=section('One reward, two delays');
  payoff.append(workedProse('The agent earns nothing until the last step. Compare the same reward arriving after delay A or delay B.',
    {'same reward':'prize','delay A':'delay-a','delay B':'delay-b'}));
  const card=el('div','discount-card');
  const axis=el('div','section-row plot-axis');
  axis.append(el('span','','Immediate reward'),el('span','','Longer delay →'));
  a.classList.add('finish-a');
  b.classList.add('finish-b');
  card.append(discountPlot(values,result,alias),axis,a,b);
  payoff.append(card);
  const note=(text,terms)=>payoff.append(workedProse(text,terms,'path-note'));
  if (values.reward===0) note('A zero payoff leaves both returns at zero.',{'zero payoff':'prize'});
  else if (values.gamma===0) note('Only an immediate reward counts. At zero delay its weight is one, even when γ is zero.',{reward:'prize',γ:'discount'});
  else if (values.gamma===100) note('Without discounting, waiting makes no difference in a finite episode.',{discounting:'discount'});
  else if (values.a===values.b) note('Equal delays give the same return at A and B.',{A:'result-a',B:'result-b'});
  else if (result.first.toFixed(2)===result.second.toFixed(2))
    note('The two returns look equal at this precision. The earlier reward still has greater value before rounding.',
      {'earlier reward':values.a<values.b?'result-a':'result-b'});
  const extension=el('details','extra-example');
  extension.open=expanded;
  extension.append(el('summary','','Try 1.9 with equally likely finishes'),
    workedProse('Extra assumption for this illustration. The same policy finishes at A or B with equal probability. Average the two returns before rounding.',
      {A:'result-a',B:'result-b',Average:'value'}),both);
  payoff.append(extension);
  const time=section('How long does the task last?');
  time.append(workedProse('Here γ is the chance of continuing at each step. The last step counts toward the duration.',
    {γ:'keep','chance of continuing':'keep',duration:'seconds'}));
  const calculation=el('div','duration-card');
  calculation.append(stop,length,duration);
  time.append(calculation);
  if (values.keep===100) time.append(workedProse('The task never stops under this assumption. Its expected duration is infinite.',
    {'never stops':'chance','expected duration':'seconds'},'path-note'));
  else if (!Number.isInteger(result.steps)) time.append(workedProse('A single episode lasts a whole number of steps. The average over episodes can be fractional.',
    {'average over episodes':'steps'},'path-note'));
  root.replaceChildren(payoff,time);
}
