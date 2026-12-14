import {mathKind,mathType,parseLatex} from '../assets/math-analyzer.mjs';

// In Murphy, δ is an indicator, ∗ marks an optimum, and the two examples
// use γ as a weight and as a continuation probability, respectively.
const functionTypes={
  p:'probability',δ:'{1, 0}',π:'Policy',V:'Number',R:'Number',U:'State',
  M:'World state',O:'Observation',SU:'Belief state',P:'Belief state',E:'Embedding',
  D:'Predicted observation',A:'Parameters',W:'World state','𝕀':'{1, 0}',
  'ϕ':'Embedding','ψ':'Embedding',sim:'Number',f:'Number',BayesRule:'Belief state',
  Ber:'Distribution',Beta:'Distribution','𝒩':'Distribution'
};
const symbolTypes={
  ...functionTypes,s:'State',a:'Action',o:'Observation',env:'Label','∗':'Notation',
  r:'Number',G:'Number',γ:'Number',N:'Integer',T:'Integer',t:'Integer',
  j:'Integer',k:'Integer',τ:'Duration',Δ:'Duration',
  w:'World state',z:'Belief state',h:'History',θ:'Parameters',ϵ:'Random variable',ô:'Predicted observation',
  b:'Belief state',g:'Goal',c:'Context',d:'Context',y:'Observation',
  '𝒜':'Set',K:'Integer','𝐰':'Parameters','𝐛':'Belief state','𝒟':'Data',
  'α':'Parameter','β':'Parameter','μ':'probability','σ':'Number',i:'Integer'
};
const isBelief=id=>id?.startsWith('bs-') || ['1.23','1.24','1.25','1.26','1.27'].includes(id);

// A function with its arguments is still traced to that function in Concrete.
// A product of calls, a sum or a longer selection is a compound expression.
function formulaKind(latex) {
  const {items}=parseLatex(latex).tree;
  const base=items[0]?.base.symbol;
  if (latex==='\\Delta t') return 'Variable';
  if (items.length===1) {
    if (base in functionTypes) return 'Function';
    if (items[0].scripts.some(s=>s.op==='^') || ['𝔼','∑','∏'].includes(base)) return 'Expression';
    return mathKind(base);
  }
  if ((base in functionTypes || base==='b') && items[1]?.base.symbol==='(') {
    let depth=0;
    for (let i=1;i<items.length;i++) {
      if (items[i].base.symbol==='(') depth++;
      if (items[i].base.symbol===')' && --depth===0) return i===items.length-1?'Function':'Expression';
    }
  }
  return 'Expression';
}

export function abstractKind({keys,chunks},type) {
  if (keys.length!==1) {
    if (type==='Logic') return 'Statement';
    if (chunks.length!==1 || type==='Expression') return 'Multiple terms';
    return formulaKind(chunks[0].latex);
  }
  if (type==='Label') return 'Notation';
  const [symbol]=keys;
  if ((chunks[0].id==='bs-logistic' && symbol==='σ') || (isBelief(chunks[0].id) && symbol==='N')) return 'Function';
  if (isBelief(chunks[0].id) && symbol==='d') return 'Differential';
  const fn=symbol in functionTypes || (symbol==='b' && type==='probability');
  return mathKind(symbol,fn?'Function':undefined);
}

export function concreteKind(symbol,role) {
  if (!role) return 'Multiple terms';
  return mathKind(symbol,role.kind || formulaKind(role.latex));
}

// Keep the primary type for context-sensitive definitions. The Type row also
// shows what the term represents and the broader classes it belongs to.
const parents={
  Integer:['Number'],'{1, 0}':['Number','Integer'],Duration:['Number'],
  'World state':['State'],'Belief state':['State'],'Predicted observation':['Observation']
};
function labels(type,extra=[]) {
  const types=new Set(extra);
  for (const label of [...types,type]) {
    for (const parent of parents[label] || []) types.add(parent);
  }
  // A distribution assigns probabilities. An individual probability is a number.
  if (type==='probability' && !types.has('Distribution')) types.add('Number');
  types.add(type);
  return [...types];
}

const meanings={
  V:'Policy value',R:'Reward',r:'Reward',G:'Return',γ:'Discount factor',
  t:'Time index',T:'Time index',j:'Time index',k:'Delay',N:'Random variable',
  '𝕀':'Indicator',δ:'Indicator',π:'Policy',sim:'Similarity'
};
export function abstractTypes(selection,type,kind) {
  const {keys,chunks}=selection;
  const {id,latex}=chunks[0],symbol=keys[0];
  if (chunks.length!==1 || ['Expression','Label','Logic','Notation','Delimiter'].includes(type)) return labels(type);
  const extra=[];
  if (isBelief(id)) {
    if (symbol==='𝐛' || symbol==='BayesRule') extra.push('Distribution','Posterior');
    if (symbol==='𝐰') extra.push('Vector','Random variable');
    if (symbol==='h') return labels(type,['Observations','Actions','Rewards']);
    if (symbol==='d') return labels(type);
    if (symbol==='N') return labels(type,['Count']);
    if (symbol==='α' || symbol==='β') extra.push('Shape','Number');
    if (symbol==='μ') extra.push('Mean reward','Parameter');
    if (symbol==='σ' && type==='Number') extra.push('Standard deviation');
    if (symbol==='p' && ['1.25','1.26'].includes(id)) return labels('Distribution',['Density',id==='1.25'?'Prior':'Posterior']);
    if (symbol==='p' && type==='Density') extra.push('Distribution');
    if (symbol==='ϕ') extra.push('Features');
    if (symbol==='i') extra.push('Time index');
    if (symbol==='K') extra.push('Count');
  }
  if (id?.startsWith('ad-')) {
    if (symbol==='w' && id!=='ad-fixed') extra.push('Context','Random variable');
    if (['s','o'].includes(symbol)) extra.push('Context');
    if (symbol==='𝒜') extra.push('Actions');
    if (symbol==='K') extra.push('Count');
    if (symbol==='π' && kind==='Function' && type==='Action') extra.push('Policy');
  }
  if (id?.startsWith('ctx-') && type==='Context') extra.push('Hidden parameter','Random variable');
  if (id?.startsWith('ctx-') && symbol==='b' && keys.length>1 && type==='probability')
    return labels(type,['Posterior']);
  if (id==='goal-sparse' && symbol==='R') extra.push('Indicator');
  if (id==='goal-dense' && symbol==='R') extra.push('Similarity');
  if (type==='Embedding' && ['ϕ','ψ'].includes(symbol)) extra.push('Vector');
  const meaning=meanings[symbol];
  if (meaning && meaning!==type && !(symbol==='t' && type==='Duration')) extra.push(meaning);
  if (symbol==='h' && type==='History') extra.push('Pair');
  if (symbol==='p' && kind==='Function' && type==='probability') {
    extra.push('Distribution');
    if (id==='pomdp-belief') extra.push('Belief state');
  }
  if (symbol==='π' && type==='probability' && kind==='Function' && (id!=='goal-policy'||keys.length===1)) extra.push('Distribution');
  if (id==='pomdp-belief' && symbol==='s') extra.push('Belief state','Distribution');
  if (symbol==='b' && (keys.length===1 || latex==='b_t')) {
    if (type!=='Belief state') extra.push('Belief state');
    extra.push('Distribution');
  }
  return labels(type,extra);
}

export function concreteTypes(symbol,role) {
  const type=mathType(symbol,role?.type);
  // Syntax keeps its own types even if the same role also labels a result.
  if (!role || ['Operator','Logic','Notation','Delimiter'].includes(type)) return labels(type);
  const extra=[...(role.types || [])];
  const {items}=parseLatex(role.latex).tree;
  const base=items[0]?.base.symbol;
  const meaning=meanings[base];
  if (meaning && meaning!==type && role.kind!=='Constant' && !(base==='N' && role.types?.includes('Count')) &&
      (items.length===1 || formulaKind(role.latex)==='Function')) extra.push(meaning);
  if (items.length===1 && ['a','z','θ','ô'].includes(base)) extra.push(symbolTypes[base]);
  if (type==='{1, 0}' && base==='E') extra.push('Embedding');
  return labels(type,extra);
}

// Noise can appear on its own or inside the subscript of an expectation.
function noiseLabel(node,index) {
  return node.items?.some(({base,scripts})=>noiseLabel(base,index) || scripts.some(({op,body})=>
    (base.symbol==='ϵ' && op==='^' && body.index===index) || noiseLabel(body,index)));
}

export function abstractType(selection) {
  const {keys,chunks}=selection;
  if (chunks.length!==1) return 'Expression';
  const {id,from,equation}=chunks[0];
  const [symbol]=keys;
  if (keys.length===1) {
    if (id==='ad-fixed' && symbol==='w') return 'Parameters';
    if (id==='ad-ctr' && symbol==='r') return '{1, 0}';
    if (isBelief(id)) {
      if (symbol==='d') return 'Notation';
      if (symbol==='μ' && id==='bs-gaussian') return 'Number';
      if (symbol==='σ' && id==='bs-logistic') return 'probability';
      if (symbol==='r' && ['bs-ber','bs-mean','bs-predict','bs-logistic','1.27'].includes(id)) return '{1, 0}';
      if (symbol==='ϕ') return 'Vector';
    }
  }
  if (id==='goal-sparse' && symbol==='R' && (keys.length===1 || keys.at(-1)===')' && !keys.includes('='))) return '{1, 0}';
  if (id?.startsWith('ctx-') && symbol==='b' && keys.length===1) return 'probability';
  if (keys.length===1) {
    if (id==='joint-pair' && (from===1 || from===2)) return 'Label';
    if (symbol==='τ' && (id==='mdp-trajectory'||id==='1.21')) return 'Trajectory';
    if ((symbol==='R'||symbol==='S') && parseLatex(equation).tokens[from-1]?.symbol==='p') return 'Label';
    if (['w','o','s'].includes(symbol) && equation.includes('\\epsilon') &&
        noiseLabel(parseLatex(equation).tree,from)) return 'Label';
    if (id==='p15') {
      if (symbol==='γ' || (symbol==='1' && parseLatex(equation).tokens[from+1]?.symbol==='−')) return 'probability';
      if (symbol==='t') return 'Duration';
    }
    if (symbol==='U' && ['1.11','1.12'].includes(id)) return 'Belief state';
    if (symbol==='b' && id==='belief-prediction') return 'probability';
    if (symbol==='π') {
      const {tokens}=parseLatex(equation);
      if (tokens[from+1]?.symbol==='(' && tokens[from+2]?.symbol==='a') return 'probability';
    }
    if (/^\d+$/.test(symbol)) return 'Integer';
    return mathType(symbol,symbolTypes[symbol]);
  }
  // An equality inside δ or a summation limit is part of the expression.
  // Use the top-level relation only when the whole selection is a statement.
  const tree=parseLatex(chunks[0].latex).tree;
  let depth=0;
  for (const {base} of tree.items) {
    if (['(','['].includes(base.symbol)) depth++;
    else if ([')',']'].includes(base.symbol)) depth--;
    else if (depth===0 && ['=','≜','≈'].includes(base.symbol)) return 'Logic';
  }
  if (id==='p15' && keys.join('')==='1−γ') return 'probability';
  if (id==='ad-fixed' && symbol==='w') return 'Parameters';
  if (isBelief(id)) {
    if (symbol==='μ') return id==='bs-gaussian'?'Number':'probability';
    if (symbol==='𝐛' || symbol==='BayesRule') return 'Belief state';
    if (['α','β'].includes(symbol)) return keys.includes('+')?'Number':'Parameter';
    if (symbol==='𝒟') return 'Data';
    if (symbol==='N') return 'Integer';
    if (symbol==='r' && keys.includes(':')) return 'Rewards';
    if (symbol==='h') return 'History';
  }
  if (id==='1.22' || id?.startsWith('goal-')) {
    if (symbol==='sim' || symbol==='‖' || keys.includes('⊤') && keys.includes('ψ')) return 'Number';
    if (['ϕ','ψ'].includes(symbol) && !keys.includes(',')) return 'Embedding';
  }
  if (keys.join('')==='Δt') return 'Duration';
  if (tree.items.length===1 && ['s','o','a','ϵ'].includes(symbol)) {
    if (keys.includes(':')) return symbol==='o'?'Observations':'Actions';
    return symbolTypes[symbol];
  }
  if (tree.items.length===1 && symbol==='p') return 'probability';
  if (symbol==='π' && keys[1]==='∗') return 'Policy';
  if ((symbol==='δ'||symbol==='𝕀') && keys.at(-1)===')') return '{1, 0}';
  if (symbol==='b') return keys.at(-1)===')'?'probability':'Belief state';
  if (['1.14','1.15','1.18'].includes(id) && symbol==='𝔼' && keys.at(-1)===']') return 'probability';
  if ((symbol==='p'||symbol==='π') && keys.at(-1)===')') return 'probability';
  if (['z','P','SU'].includes(symbol)) return 'Belief state';
  if (['w','θ','h','ô'].includes(symbol)) return symbolTypes[symbol];
  if (symbol==='E' && keys.at(-1)===')') return 'Embedding';
  if (symbol==='A' && keys.at(-1)===')') return 'Parameters';
  if (symbol==='U' && keys.at(-1)===')') return ['1.11','1.12'].includes(id)?'Belief state':'State';
  if (['V','G','R','r','γ','𝔼','∑'].includes(symbol)) return 'Number';
  return 'Expression';
}
