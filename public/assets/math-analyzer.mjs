// Small, offline LaTeX-to-MathML renderer. Retain the syntax tree so a selection
// of a subexpression can be copied with its scripts and braces intact.
const names = {
  '\\pi':'π', '\\delta':'δ', '\\sum':'∑', '\\times':'×', '\\cdot':'·',
  '\\ldots':'…', '\\dots':'…', '\\mid':'∣', '\\vert':'|', '\\ast':'∗',
  '\\approx':'≈', '\\to':'→', '\\le':'≤', '\\ge':'≥', '\\in':'∈',
  '\\alpha':'α', '\\beta':'β', '\\gamma':'γ', '\\mu':'μ', '\\sigma':'σ',
  '\\theta':'θ', '\\lambda':'λ', '\\infty':'∞', '\\prod':'∏',
  '\\mathbb{E}':'𝔼', '\\mathbb{I}':'𝕀', '\\mathbb{R}':'ℝ', '-':'−', '*':'∗',
  '\\triangleq':'≜', '\\cdots':'⋯', '\\Delta':'Δ', '\\tau':'τ',
  '\\epsilon':'ϵ', '\\hat{o}':'ô', '\\phi':'ϕ', '\\psi':'ψ', '\\top':'⊤',
  '\\Vert':'‖', '\\surd':'√', '\\sim':'∼', '\\int':'∫',
  '\\{':'{', '\\}':'}', '\\mathcal{A}':'𝒜', '\\mathcal{D}':'𝒟', '\\mathcal{N}':'𝒩',
  '\\mathbf{w}':'𝐰', '\\mathbf{b}':'𝐛'
};

// A clicked operator keeps its own type even if its explanation shows a
// larger expression. A value's role, not its magnitude, determines its type.
export function mathType(symbol,roleType) {
  if (['∣','|','and','∧','∨','¬','=','≜','≈','≠','≤','≥','<','>','∈','∼'].includes(symbol)) return 'Logic';
  if (['+','−','-','×','·','/','÷','∑','∏','∫','𝔼','arg max','⊤','‖','√'].includes(symbol)) return 'Operator';
  if (['(',')','[',']','{','}'].includes(symbol)) return 'Delimiter';
  if ([',',':',';','…','⋯','⏟'].includes(symbol)) return 'Notation';
  if (roleType) return roleType;
  if (!symbol) return 'Expression';
  return /^\d/.test(symbol) ? 'Number' : 'Symbol';
}

// Syntax keeps its own meaning, even when a numerical operator is mapped
// to a larger formula. For a value, use the role of its abstract counterpart.
const syntaxKinds = new Map(Object.entries({
  '+':'Addition','−':'Subtraction','-':'Subtraction','×':'Multiplication','·':'Multiplication',
  '/':'Division','÷':'Division','∑':'Summation','∏':'Product','𝔼':'Expectation','arg max':'Optimization',
  '⊤':'Transpose','‖':'Norm','√':'Square root','∼':'Sampled from','∫':'Integration','⏟':'Underbrace',
  '=':'Equality','≈':'Approximation','≜':'Definition','∣':'Conditioning','|':'Conditioning',
  '≠':'Comparison','≤':'Comparison','≥':'Comparison','<':'Comparison','>':'Comparison','∈':'Membership',
  'and':'Conjunction','∧':'Conjunction','∨':'Disjunction','¬':'Negation','→':'Mapping',
  '(':'Opening',')':'Closing','[':'Opening',']':'Closing','{':'Opening','}':'Closing',
  ',':'Separator',';':'Separator',':':'Range','…':'Ellipsis','⋯':'Ellipsis','∗':'Marker'
}));

export function mathKind(symbol,kind) {
  if (syntaxKinds.has(symbol)) return syntaxKinds.get(symbol);
  if (kind) return kind;
  if (!symbol) return 'Multiple terms';
  return /^\d/.test(symbol) || symbol==='∞' ? 'Constant' : 'Variable';
}

export function renderMathType(description,type,kind) {
  const doc=description.ownerDocument;
  let row=description.nextElementSibling;
  if (!row?.classList.contains('element-type')) {
    row=doc.createElement('div');
    row.className='element-type';
    const label=doc.createElement('span');
    label.textContent='Type';
    row.append(label);
    description.after(row);
  }
  // Keep the row in place for attached actions. Accept one label or a list
  // in either argument, and drop duplicates across both lists.
  const seen=new Set(),nodes=[row.firstElementChild];
  for (const [labels,cls] of [[kind,'element-kind'],[type,'element-value-type']]) {
    for (const label of [labels].flat()) {
      if (!label || seen.has(label)) continue;
      seen.add(label);
      const tag=doc.createElement('span');
      tag.className=cls;
      tag.textContent=label;
      nodes.push(' ',tag);
    }
  }
  row.replaceChildren(...nodes);
  return row;
}

export function parseLatex(latex) {
  const parts = latex.match(/\\(?:mathbb|mathcal|mathbf|mathrm|text|operatorname|hat)\{[^{}]*\}|\\[a-zA-Z]+|\\.|\d+(?:\.\d+)?|[^\s]/gu) || [];
  const tokens = [];
  let pos = 0;
  function atom() {
    const raw = parts[pos++];
    if (raw==='\\underbrace') {
      const expression=atom();
      const brace={raw:'\\underbrace{}',symbol:'⏟',tag:'mo',index:tokens.length};
      tokens.push(brace);
      return {expression,brace};
    }
    if (raw==='\\frac') {
      // Give the fraction rule its own place in reading order, between the two groups.
      const numerator=atom();
      const bar={raw:'/',symbol:'/',tag:'mtd',index:tokens.length};
      tokens.push(bar);
      return {numerator,bar,denominator:atom()};
    }
    if (raw === '{') {
      const body = row();
      if (parts[pos++] !== '}') throw Error('Unclosed TeX group');
      return body;
    }
    if (!raw || ['}', '_', '^'].includes(raw)) throw Error('Missing TeX atom');
    const word = raw.match(/^\\(mathrm|text|operatorname)\{(.+)\}$/);
    const symbol = names[raw] ?? word?.[2].replace(/\\,/g,' ') ?? raw;
    if (symbol.startsWith('\\')) throw Error('Unsupported math command ' + raw);
    const tag = word ? (word[1] === 'operatorname' ? 'mo' : 'mtext') :
      /^\d/.test(symbol) ? 'mn' : /^\p{L}/u.test(symbol) ? 'mi' : 'mo';
    const node = {raw, symbol, tag, index:tokens.length};
    tokens.push(node);
    return node;
  }
  function row() {
    const items = [];
    while (pos < parts.length && parts[pos] !== '}') {
      const base = atom();
      const scripts = [];
      while (['_','^'].includes(parts[pos])) {
        const op = parts[pos++];
        scripts.push({op, body:atom()});
      }
      items.push({base,scripts});
    }
    return {items};
  }
  const tree = row();
  if (pos !== parts.length) throw Error('Unexpected closing brace');
  function slice(first=0,last=tokens.length-1) {
    const lo = Math.min(first,last), hi = Math.max(first,last);
    function visit(node) {
      if (node.raw) return node.index >= lo && node.index <= hi ? node.raw : '';
      if (node.brace) {
        const expression=visit(node.expression);
        return visit(node.brace) ? '\\underbrace{'+expression+'}' : expression;
      }
      if (node.bar) {
        const top=visit(node.numerator),bottom=visit(node.denominator);
        return top && bottom ? '\\frac{'+top+'}{'+bottom+'}' : top+visit(node.bar)+bottom;
      }
      return node.items.map(({base,scripts}) => {
        const head = visit(base);
        return head + scripts.map(({op,body}) => {
          const text = visit(body);
          return text && head ? op + (body.items ? '{' + text + '}' : text) : text;
        }).join('');
      }).reduce((text,part)=>text + (/\\[a-zA-Z]+$/.test(text) && /^[a-zA-Z]/.test(part) ? ' ' : '') + part, '');
    }
    return visit(tree);
  }
  return {tree,tokens,slice};
}

const ns = 'http://www.w3.org/1998/Math/MathML';
const element = name => document.createElementNS(ns,name);
const formulas = new WeakMap();

export function showMathMode(concrete,symbolic,worked,inputs) {
  symbolic.hidden=concrete;
  worked.hidden=inputs.hidden=!concrete;
}

// Match f(x) and f(g(x)), but not products such as f(x)g(y).
function singleCall(items) {
  if (items[1]?.base.symbol!=='(') return false;
  let depth=0;
  for (let i=1;i<items.length;i++) {
    const symbol=items[i].base.symbol;
    if (symbol==='(') depth++;
    if (symbol===')' && --depth===0) return i===items.length-1;
  }
  return false;
}

// Annotate authored phrases before applying prose emphasis. All other words
// stay ordinary text, so the dictionary can still span a link boundary.
export function linkMathTerms(paragraph,terms,{id,concrete=false}={}) {
  if (!terms) return;
  const text=paragraph.textContent,parts=[];
  let cursor=0;
  for (const [phrase,target] of Object.entries(terms)) {
    const start=text.indexOf(phrase,cursor);
    if (!phrase || start<0) throw Error('Missing phrase in description: '+phrase);
    const term=paragraph.ownerDocument.createElement('span');
    term.className='math-term';
    term.textContent=phrase;
    term.tabIndex=0;
    term.setAttribute('role','button');
    term.setAttribute('aria-pressed','false');
    if (concrete) term.dataset.key=target;
    else {
      const [formula,latex]=Array.isArray(target)?target:[id,target];
      term.dataset.equation=formula;
      const parsed=parseLatex(latex);
      term.dataset.latex=parsed.slice();
      // A click on G can point back to G_t. A click on t should not.
      const {items}=parsed.tree;
      const head=items[0]?.base;
      const named=head?.tag==='mi' || head?.raw?.startsWith('\\operatorname');
      if (['∑','∏','𝔼'].includes(head?.symbol) || (named && (items.length===1 || singleCall(items))))
        term.dataset.head=head.raw;
    }
    parts.push(text.slice(cursor,start),term);
    cursor=start+phrase.length;
  }
  paragraph.replaceChildren(...parts,text.slice(cursor));
}

export function renderEquation(body,eq) {
  const header=document.createElement('div');
  header.className='eq-header';
  const title=document.createElement('h3');
  title.textContent=eq.name;
  header.append(title);
  const text=document.createElement('p');
  text.dataset.gameProse='';
  text.textContent=eq.explanation;
  linkMathTerms(text,eq.terms,{id:eq.id});
  const formula=document.createElement('div');
  formula.className='formula';
  renderMath(formula,eq.latex,eq);
  body.replaceChildren(header,text,formula);
  return header;
}

// Bind the reference to an occurrence when constructing the numerical formula.
// Comparing formatted numbers would confuse unrelated terms with equal values.
export function concreteFormula(pairs) {
  const latex=pairs.map(([raw,,script])=>script ? script+'{'+raw+'}' : raw).join('');
  const tokens=parseLatex(latex).tokens;
  if (tokens.length!==pairs.length) throw Error('Expected one mapping per visible token');
  const roles=pairs.map(([raw,role],i)=>{
    if (tokens[i].raw!==String(raw) || !role?.key || !role.latex || !role.definition || !role.targets?.length)
      throw Error('Missing abstract element at position '+i);
    return role;
  });
  return {latex,roles};
}

export function abstractSpan(equation,fragment,occurrence=0) {
  const parts=parseLatex(equation.latex).tokens;
  const pattern=parseLatex(fragment).tokens;
  for (let i=0;i<parts.length;i++) {
    if (pattern.every((t,j)=>parts[i+j]?.raw===t.raw) && occurrence--===0)
      return {id:equation.id,from:i,to:i+pattern.length-1};
  }
  throw Error('Unknown abstract element '+fragment+' in '+equation.id);
}

export function renderMath(host, latex, {id='', links=[], interactive=true,roles=null}={}) {
  const parsed = parseLatex(latex);
  if (roles && roles.length!==parsed.tokens.length) throw Error('Incomplete mapping for '+id);
  parsed.roles=roles;
  const math = element('math');
  // Gaps and MathML containers need the same touch behavior as the glyphs.
  if (interactive) math.style.touchAction='pinch-zoom';
  math.setAttribute('display','block');
  math.setAttribute('aria-label',latex);
  math.dataset.formula = id;
  formulas.set(math,parsed);
  const glyphs = [];
  function render(node) {
    if (node.brace) {
      const under=element('munder');
      under.setAttribute('accentunder','true');
      const body=render(node.expression),brace=render(node.brace);
      brace.setAttribute('stretchy','true');
      brace.setAttribute('aria-label','Underbrace');
      under.append(body,brace);
      return under;
    }
    if (node.bar) {
      // A native mfrac rule has no target for clicks or keyboard focus.
      const stack=element('mtable');
      stack.classList.add('math-fraction');
      for (const part of [node.numerator,node.bar,node.denominator]) {
        const row=element('mtr');
        const cell=part===node.bar ? render(part) : element('mtd');
        if (part!==node.bar) cell.append(render(part));
        row.append(cell);
        stack.append(row);
      }
      return stack;
    }
    if (node.raw) {
      const el = element(node.tag);
      if (node.tag==='mtd') {
        el.classList.add('fraction-bar');
        el.setAttribute('aria-label','Division');
      } else el.textContent = node.symbol;
      if (node.tag === 'mo') el.setAttribute('stretchy','false');
      if (interactive) {
        el.dataset.symbol = node.symbol;
        el.dataset.index = node.index;
        if (roles) el.dataset.roleKey=roles[node.index].key;
        el.setAttribute('tabindex','0');
        el.setAttribute('role','button');
        if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label',node.symbol);
        el.setAttribute('aria-pressed','false');
      }
      glyphs.push(el);
      return el;
    }
    const group = element('mrow');
    for (const {base,scripts} of node.items) {
      const child = render(base);
      if (!scripts.length) {group.append(child); continue;}
      const limits = base.brace || ['∑','∏','arg max'].includes(base.symbol);
      const nodes = Object.fromEntries(scripts.map(({op,body})=>[op,render(body)]));
      const sub = nodes._, sup = nodes['^'];
      const tag = limits ? sub && sup ? 'munderover' : sub ? 'munder' : 'mover'
        : sub && sup ? 'msubsup' : sub ? 'msub' : 'msup';
      const wrapper = element(tag);
      wrapper.append(child,...[sub,sup].filter(Boolean));
      group.append(wrapper);
    }
    return group;
  }
  math.append(render(parsed.tree));
  for (const [fragment, name] of links) {
    const wanted = parseLatex(fragment).tokens;
    const start = parsed.tokens.findIndex((_,i)=>wanted.every((t,j)=>t.raw === parsed.tokens[i+j]?.raw));
    if (start === -1) throw Error('Unknown linked expression ' + fragment);
    // Keep a scroll target without coloring the linked expression.
    glyphs[start].dataset.equationAnchor = name;
  }
  host.replaceChildren(math);
  return math;
}

export function tutorContext(source, selection, values, extra={}) {
  if (!source?.url || !source.section || !source.text) throw Error('Missing reference material');
  return {...extra,source,selection,mode:values ? 'concrete' : 'abstract',values:values ?? null};
}

function copyLatex(text) {
  const fallback = () => {
    const previous = document.activeElement;
    const pad = document.createElement('textarea');
    pad.value = text;
    pad.style.cssText = 'position:fixed;left:-10000px;top:0;opacity:0';
    document.body.append(pad);
    pad.select();
    try { document.execCommand('copy'); } finally { pad.remove(); previous?.focus({preventScroll:true}); }
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(fallback);
  else fallback();
}

// Pointer capture lets a drag cross the space between symbols, even on touch.
export function bindAnalyzer(root, {inspect, explain, inputs, onClear, onPhrase, findValue}) {
  let anchor, last, pointer, selected;
  const doc=root.ownerDocument;
  const unavailable='[hidden], details:not([open])';
  const all = () => [...root.querySelectorAll('math[data-formula]')];
  function highlightLinks(active,latex,matchedFormulas) {
    for (const control of inputs?.querySelectorAll('[data-role-key]') || []) {
      const on=active.has(control.dataset.roleKey);
      control.toggleAttribute('data-highlighted',on);
      if (control.matches('button')) control.setAttribute('aria-pressed',String(on));
    }
    for (const term of root.querySelectorAll('.math-term')) {
      const {key,equation,head}=term.dataset;
      const on=key ? active.has(key) : matchedFormulas ?
        matchedFormulas.has(equation) && (term.dataset.latex===latex || head===latex) :
        term.dataset.latex===latex;
      term.setAttribute('aria-pressed',String(on));
    }
  }
  function glyphFor(key,term) {
    return findValue?.(key,term) || [...root.querySelectorAll('[data-symbol][data-role-key]')]
      .find(el=>el.dataset.roleKey===key && !el.closest(unavailable));
  }
  function fromInput(event) {
    const control=event.target.closest('[data-role-key]');
    if (!control) return;
    const glyph=glyphFor(control.dataset.roleKey);
    if (glyph) commit(glyph,glyph,control.matches('button'));
  }
  inputs?.addEventListener('click',fromInput);
  inputs?.addEventListener('input',fromInput);
  function clear() {
    selected=null;
    for (const el of root.querySelectorAll('[data-symbol][aria-pressed=true], [data-symbol].origin')) {
      el.setAttribute('aria-pressed','false');
      el.classList.remove('origin');
    }
    highlightLinks(new Set());
    onClear?.();
  }
  // Pointer capture retargets a completed formula click to the board. Check
  // where the gesture began, and never clear on a scroll or a text drag.
  const keep='[data-symbol],.math-term,[data-keep-selection],.define-passages p,.define-words,button,[role=button],a,input,output,label,textarea,select,summary,[contenteditable]';
  let awayStart,termStart;
  const dragged=(start,event)=>Math.hypot(event.clientX-start.x,event.clientY-start.y)>6;
  doc.addEventListener('pointerdown',event=>{
    if (!event.isPrimary) return;
    const start=event.button===0 ? {x:event.clientX,y:event.clientY} : null;
    awayStart=event.target.closest(keep) ? null : start;
    termStart=event.target.closest('.math-term') ? start : null;
  },true);
  doc.addEventListener('click',event=>{
    if (event.detail && (!awayStart || dragged(awayStart,event))) return;
    if (selected && !event.target.closest(keep) && doc.getSelection()?.isCollapsed) clear();
  },true);
  // A prose link names a complete term. Do not match w_t inside w_{t+1}
  // or an action history ending at t inside one ending at t-1.
  function matchesTerm(math,glyphs,i,length,latex) {
    const end=i+length-1;
    if (!glyphs[end] || formulas.get(math).slice(i,end)!==latex) return false;
    // A single index such as T in the exponent T−t−1 is selectable by itself.
    if (length===1) return true;
    const script=glyphs[end].closest('msub,msup,msubsup');
    return !script || script.firstElementChild===glyphs[end] || !script.contains(glyphs[end+1] || null);
  }
  function range(start,end,phrase) {
    const ordered = [...root.querySelectorAll('[data-symbol]')].filter(el=>!el.closest(unavailable));
    const a = ordered.indexOf(start), b = ordered.indexOf(end);
    const inRange = ordered.slice(Math.min(a,b), Math.max(a,b)+1);
    const keys = inRange.map(t=>t.dataset.symbol);
    const mapped=inRange.map(t=>formulas.get(t.closest('math')).roles?.[t.dataset.index]);
    const active=new Set(mapped.filter(Boolean).map(role=>role.key));
    const targets=mapped.flatMap(r=>r?.targets||[]);
    const chunks = [];
    const marked = new Set(inRange);
    for (const math of all()) {
      const glyphs = [...math.querySelectorAll('[data-symbol]')];
      const hits = glyphs.filter(t=>marked.has(t));
      if (hits.length) {
        const from = +hits[0].dataset.index, to = +hits.at(-1).dataset.index;
        chunks.push({id:math.dataset.formula,from,to,latex:formulas.get(math).slice(from,to),equation:math.getAttribute('aria-label')});
      }
    }
    for (const math of all()) {
      const glyphs = [...math.querySelectorAll('[data-symbol]')];
      if (targets.length) {
        for (const target of targets) {
          if (target.id===math.dataset.formula) {
            for (const el of glyphs.slice(target.from,target.to+1)) marked.add(el);
          }
        }
      }
      if (active.size) {
        for (const glyph of glyphs) if (active.has(glyph.dataset.roleKey)) marked.add(glyph);
      } else if (chunks.length === 1) glyphs.forEach((el,i)=>{
        if (keys.every((s,j)=>!glyphs[i+j]?.dataset.roleKey && glyphs[i+j]?.dataset.symbol===s &&
          glyphs[i+j].dataset.symbolScope===inRange[j].dataset.symbolScope)) {
          if (phrase && !matchesTerm(math,glyphs,i,keys.length,chunks[0].latex)) return;
          for (const hit of glyphs.slice(i,i+keys.length)) marked.add(hit);
        }
      });
      for (const glyph of glyphs) {
        glyph.setAttribute('aria-pressed', String(marked.has(glyph)));
        glyph.classList.toggle('origin',inRange.includes(glyph));
      }
    }
    const latex=chunks.map(c=>c.latex).join('\n');
    const matchedFormulas=keys.length===1 && !phrase && !active.size ?
      new Set([...marked].map(node=>node.closest('math').dataset.formula)) : null;
    highlightLinks(active,latex,matchedFormulas);
    return {chunks,latex,keys,...(phrase && {phrase})};
  }
  function commit(start,end,manual=true,phrase) {
    selected = range(start,end,phrase);
    if (manual && !phrase) copyLatex(selected.latex);
    inspect(selected,manual);
    if (manual && !phrase && selected.keys.length > 1) explain(selected);
  }
  function selectPhrase(math,latex,phrase) {
    const glyphs=[...math.querySelectorAll('[data-symbol]')];
    const {tokens,slice}=parseLatex(latex);
    const exact=slice();
    const start=glyphs.findIndex((g,i)=>g.dataset.symbol===tokens[0].symbol &&
      matchesTerm(math,glyphs,i,tokens.length,exact));
    if (start<0) throw Error('Unknown phrase target '+latex+' in '+math.dataset.formula);
    commit(glyphs[start],glyphs[start+tokens.length-1],true,phrase);
  }
  let contact;
  function point(event,starting=false) {
    const {clientX:x,clientY:y}=event;
    const target=doc.elementFromPoint(x,y);
    const hit=target?.closest('[data-symbol]');
    if (hit && root.contains(hit)) return hit;
    if (event.pointerType!=='touch') return null;
    // Mobile browsers may retarget a touch to a neighbouring button. Resolve
    // the actual contact first, then bridge small gaps within this formula.
    const math=target?.closest('math') || (starting ?
      event.target.closest('math') || target?.closest('.formula')?.querySelector('math') :
      anchor.closest('math'));
    if (!math || !root.contains(math)) return null;
    let nearest=null,best=Infinity;
    for (const glyph of math.querySelectorAll('[data-symbol]')) {
      const r=glyph.getBoundingClientRect();
      const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom);
      // A finger can drift vertically while following a row of small indices.
      const distance=dx*2+dy;
      if (dx<=12 && dy<=16 && distance<best) {
        nearest=glyph;
        best=distance;
      }
    }
    return nearest;
  }
  function endpoint(e) {
    // A slight wobble on a tiny subscript is still a tap.
    if (contact && Math.hypot(e.clientX-contact.x,e.clientY-contact.y)<5) return anchor;
    contact=null;
    return point(e) || last;
  }
  root.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary) return;
    const touch=e.pointerType==='touch';
    const hit=touch ? point(e,true) : e.target.closest('[data-symbol]');
    if (!hit) return;
    e.preventDefault();
    awayStart=null;
    contact=touch ? {x:e.clientX,y:e.clientY} : null;
    pointer = e.pointerId;
    root.setPointerCapture(pointer);
    anchor = last = hit;
    range(hit,hit);
  });
  root.addEventListener('pointermove',e=>{
    if (pointer !== e.pointerId) return;
    const hit = endpoint(e);
    if (hit !== last) range(anchor,last=hit);
  });
  root.addEventListener('pointerup',e=>{
    if (pointer !== e.pointerId) return;
    pointer = undefined;
    commit(anchor,endpoint(e));
  });
  function cancel(e) {
    if (pointer !== e.pointerId) return;
    pointer = undefined;
    // Only the live highlight changed. Keep the previous reply and any request.
    if (selected) restore(selected,true);
    else clear();
  }
  root.addEventListener('pointercancel',cancel);
  root.addEventListener('lostpointercapture',cancel);
  root.addEventListener('contextmenu',e=>{if (e.target.closest('[data-symbol]')) e.preventDefault();});
  root.addEventListener('keydown',e=>{
    const hit = e.target.closest('[data-symbol],.math-term');
    if (!hit || !['Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (!e.repeat) {
      if (hit.matches('.math-term')) hit.click();
      else commit(hit,hit);
    }
  });
  root.addEventListener('click',e=>{
    const term=e.target.closest('.math-term');
    if (term) {
      if (term.closest('.define-passages')) return;
      if (e.detail && (!doc.getSelection().isCollapsed || (termStart && dragged(termStart,e)))) return;
      const {key,equation,latex}=term.dataset;
      const target=key?glyphFor(key,term):all().find(m=>m.dataset.formula===equation);
      if (!target || target.closest(unavailable)) return;
      if (key) commit(target,target,true,term.textContent);
      else selectPhrase(target,latex,term.textContent);
      onPhrase?.(target);
      return;
    }
    const hit = e.target.closest('[data-symbol]');
    if (hit && e.detail===0 && !e.pointerType) commit(hit,hit);
  });
  function restore(saved,highlightOnly=false) {
    const at = (id,index)=>all().find(m=>m.dataset.formula === id)?.querySelector('[data-index="'+index+'"]');
    const a = saved?.chunks[0], b = saved?.chunks.at(-1);
    const start = a && at(a.id,a.from), end = b && at(b.id,b.to);
    if (!start || !end || start.closest(unavailable) || end.closest(unavailable)) return false;
    if (highlightOnly) range(start,end,saved.phrase);
    else commit(start,end,false,saved.phrase);
    return true;
  }
  return {clear,restore,selectPhrase,select:(glyph,manual=false,phrase)=>commit(glyph,glyph,manual,phrase),current:()=>selected};
}

// Text picking is independent of the formula selection and never changes its clipboard entry.
export function wordSpan(text, a, b=a) {
  const words=[...text.matchAll(/[\p{L}\p{M}\p{N}]+(?:[’'\-‐‑.][\p{L}\p{M}\p{N}]+)*/gu)];
  const first=Math.min(a,b), last=Math.max(a,b);
  const hits=words.filter(w=>w.index<=last && w.index+w[0].length>=first);
  if (!hits.length) return null;
  const from=hits[0].index, to=hits.at(-1).index+hits.at(-1)[0].length;
  return {phrase:text.slice(from,to),from,to,explanation:text};
}

// A phrase drag can suppress the next synthetic click on touch screens.
// Accept a short tap on the button or its icon, but leave scrolls alone.
export function bindTapAfterDrag(button) {
  let start;
  button.addEventListener('touchstart',event=>{
    start=event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  button.addEventListener('touchend',event=>{
    const end=event.changedTouches[0];
    if (!start || !event.cancelable || end.identifier!==start.identifier ||
        Math.hypot(end.clientX-start.clientX,end.clientY-start.clientY)>10 ||
        !button.contains(button.ownerDocument.elementFromPoint(end.clientX,end.clientY))) return;
    event.preventDefault();
    button.click();
  },{passive:false});
}

export function bindDefinitionPicker({button, areas, lookup, reset}) {
  const doc=button.ownerDocument;
  // Delegate paragraphs to a stable parent so new examples and replies
  // work while the dictionary stays on. Measure offsets in one passage.
  const sources=areas.map(area=>area.selector ? area : {root:area});
  let enabled=false, gesture, generation=0;
  const ranges=globalThis.CSS?.highlights;
  function clear() {
    generation++;
    gesture=null;
    ranges?.delete('picked-words');
    if (!ranges && sources.some(({root})=>root.contains(doc.getSelection()?.anchorNode))) doc.getSelection()?.removeAllRanges();
    reset();
  }
  function toggle(on) {
    enabled=on;
    button.setAttribute('aria-pressed',String(on));
    for (const {root,selector} of sources) root.classList.toggle(selector?'define-passages':'define-words',on);
    if (!on) clear();
  }
  function offset(area,event) {
    const {clientX:x,clientY:y}=event;
    const hit=doc.caretPositionFromPoint?.(x,y);
    const fallback=hit?null:doc.caretRangeFromPoint?.(x,y);
    const node=hit?.offsetNode||fallback?.startContainer;
    if (!node || !area.contains(node)) return null;
    const r=doc.createRange();
    r.selectNodeContents(area);
    r.setEnd(node,hit?.offset ?? fallback.startOffset);
    return r.toString().length;
  }
  // Work in text offsets so a drag can span bold, italic and underlined words.
  function highlight(area,span) {
    const walker=doc.createTreeWalker(area,NodeFilter.SHOW_TEXT);
    const range=doc.createRange();
    let i=0;
    while (walker.nextNode()) {
      const node=walker.currentNode, end=i+node.length;
      if (i<=span.from && span.from<end) range.setStart(node,span.from-i);
      if (i<span.to && span.to<=end) {
        range.setEnd(node,span.to-i);
        if (ranges) ranges.set('picked-words',new Highlight(range));
        else {const selection=doc.getSelection();selection.removeAllRanges();selection.addRange(range);}
        return;
      }
      i=end;
    }
  }
  function finish(root,area,span) {
    if (!span || !enabled) return;
    const current=++generation;
    highlight(area,span);
    lookup({...span,area:root.id},()=>enabled && current===generation && root.contains(area));
  }
  for (const {root,selector} of sources) {
    function passage(target) {
      if (!selector) return root;
      if (target.closest('a,button,textarea,input,select,math,[contenteditable]')) return null;
      const area=target.closest(selector);
      return area && root.contains(area) ? area : null;
    }
    function move(e) {
      if (gesture?.pointer!==e.pointerId || gesture.root!==root) return;
      const {area}=gesture;
      const to=offset(area,e);
      if (to===null) return;
      const span=wordSpan(area.textContent,gesture.start,to);
      if (span) {gesture.span=span;highlight(area,span);}
    }
    root.addEventListener('pointerdown',e=>{
      if (!enabled || !e.isPrimary || e.button!==0) return;
      const area=passage(e.target);
      if (!area || area.closest('[aria-busy="true"]')) return;
      const start=offset(area,e);
      if (start===null || !wordSpan(area.textContent,start)) return;
      e.preventDefault();
      area.setPointerCapture(e.pointerId);
      gesture={pointer:e.pointerId,root,area,start};
      move(e);
    });
    root.addEventListener('pointermove',move);
    root.addEventListener('pointerup',e=>{
      if (gesture?.pointer!==e.pointerId || gesture.root!==root) return;
      move(e);
      const {span,area}=gesture;
      gesture=null;
      finish(root,area,span);
    });
    root.addEventListener('lostpointercapture',e=>{if (gesture?.pointer===e.pointerId && gesture.root===root) clear();});
    root.addEventListener('contextmenu',e=>{if (enabled && passage(e.target)) e.preventDefault();});
  }
  button.onclick=()=>toggle(!enabled);
  bindTapAfterDrag(button);
  doc.addEventListener('keydown',e=>{if (enabled && e.key==='Escape') toggle(false);});
  return {clear,toggle,active:()=>enabled};
}
