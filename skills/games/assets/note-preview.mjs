import {Marked} from './vendor/marked.mjs';
import {render as renderTex} from './vendor/katex.mjs';

// Recognize math before Markdown interprets underscores, brackets or backslashes.
// Single dollars must hug the expression to leave ordinary prices alone.
const markdown = new Marked({gfm:true, breaks:true, extensions:[{
  name:'formula', level:'inline',
  start(src) { return src.search(/\$|\\[([]/); },
  tokenizer(src) {
    const match = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|\$(?![\s$])((?:\\.|[^\n$\\])+?)(?<!\s)\$(?!\d))/.exec(src);
    if (match) return {type:'formula',raw:match[0],text:match.slice(1).find(Boolean),display:!!(match[1] || match[2])};
  }
}]});

function element(tag, cls, text) {
  const node=document.createElement(tag);
  if (cls) node.className=cls;
  if (text!==undefined) node.textContent=text;
  return node;
}

// Chromium ignores MathML's double-struck variant. Keep the same 𝔼 as on
// the equation sheet, including the letters in older Unicode ranges.
const capitals=Array.from('𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ');
function doubleStruck(char) {
  if (/[A-Z]/.test(char)) return capitals[char.charCodeAt(0)-65];
  return String.fromCodePoint(char<'a'?0x1d7d8+Number(char):0x1d552+char.charCodeAt(0)-97);
}

function formula(tex,display,raw) {
  const box=element('span',display?'note-math display':'note-math');
  try {
    renderTex(tex,box,{output:'mathml',displayMode:display,trust:false,strict:'ignore',maxExpand:500,maxSize:8});
    box.querySelector('annotation')?.remove();
    for (const symbol of box.querySelectorAll('mi[mathvariant="double-struck"],mn[mathvariant="double-struck"]')) {
      symbol.textContent=symbol.textContent.replace(/[a-zA-Z0-9]/g,doubleStruck);
      symbol.removeAttribute('mathvariant');
    }
  } catch {
    box.replaceChildren(element('code','',raw));
  }
  return box;
}

// Selections saved by Add note, including older entries, have no delimiters.
// Only infer math for a whole expression. Leave prose and Markdown to the lexer.
function bareFormula(line) {
  if (!/\\[a-zA-Z]+|[\w})][_^][\w{\\*]/.test(line) || /[$`]|\\[()[\]]/.test(line)) return false;
  const rest=line.replace(/\\(?:operatorname|text|mathrm|mathbb)\{[^{}]*\}|\\[a-zA-Z]+/g,'');
  return !/[a-zA-Z]{3,}|[\u00c0-\u02af]{3,}|\*\*/.test(rest);
}

// Construct a fixed set of DOM nodes. Never put note HTML into the page.
function appendTokens(parent,tokens) {
  for (const t of tokens) {
    const nested=(tag,children=t.tokens)=>{
      const node=element(tag);
      appendTokens(node,children);
      parent.append(node);
      return node;
    };
    switch (t.type) {
      case 'space': case 'def': break;
      case 'paragraph': nested('p'); break;
      case 'heading': nested('h'+t.depth); break;
      case 'strong': case 'em': case 'del': case 'blockquote': nested(t.type); break;
      case 'br': case 'hr': parent.append(element(t.type)); break;
      case 'text':
        if (t.tokens) appendTokens(parent,t.tokens);
        else parent.append(t.text);
        break;
      case 'escape': parent.append(t.text); break;
      case 'formula': parent.append(formula(t.text,t.display,t.raw)); break;
      case 'codespan': parent.append(element('code','',t.text)); break;
      case 'code': {
        if (/^(latex|tex|math)$/i.test(t.lang)) parent.append(formula(t.text,true,t.raw));
        else {
          const pre=element('pre');
          pre.append(element('code','',t.text));
          parent.append(pre);
        }
        break;
      }
      case 'link': {
        if (!/^(https?:\/\/|mailto:)/i.test(t.href)) {parent.append(t.raw); break;}
        const a=nested('a');
        a.href=t.href;
        a.target='_blank';
        a.rel='noopener noreferrer';
        break;
      }
      case 'list': {
        const list=nested(t.ordered?'ol':'ul',t.items);
        if (t.ordered) list.start=t.start;
        break;
      }
      case 'list_item': nested('li'); break;
      case 'checkbox': parent.append(t.checked?'☑ ':'☐ '); break;
      case 'table': {
        const table=element('table');
        for (const [i,row] of [t.header,...t.rows].entries()) {
          const tr=table.insertRow();
          for (const cell of row) {
            const td=element(i?'td':'th');
            appendTokens(td,cell.tokens);
            tr.append(td);
          }
        }
        parent.append(table);
        break;
      }
      default: parent.append(t.raw);
    }
  }
}

function noteSection(speaker,text,start) {
  const section=element('div','note-section');
  section.dataset.start=start;
  if (speaker) {
    section.dataset.speaker=speaker;
    section.append(element('span','note-speaker',speaker+':'));
  }
  const lines=text.split('\n');
  if (lines.length && lines.every(bareFormula)) {
    for (const line of lines) section.append(formula(line,true,line));
  } else {
    appendTokens(section,markdown.lexer(text));
    // Match the tutor's automatic emphasis on plain replies. Authored
    // Markdown and rendered equations retain their own formatting.
    if (speaker==='Chat') for (const passage of section.querySelectorAll('p,li,td,th,h1,h2,h3,h4,h5,h6')) {
      passage.dataset.notePassage='';
      if (passage.matches('p') && !passage.firstElementChild) passage.dataset.gameProse='';
    }
  }
  return section;
}

function renderNote(preview,source) {
  const fragment=document.createDocumentFragment();
  let speaker='',start=0,fence='';
  function add(end) {
    const text=source.slice(start,end).trim();
    if (text || speaker) fragment.append(noteSection(speaker,text,start));
  }
  try {
    for (const match of source.matchAll(/^(?:(Hu|Chat):[ \t]*| {0,3}(`{3,}|~{3,}))/gm)) {
      if (match[2]) {
        if (!fence) fence=match[2];
        else if (match[2].startsWith(fence)) fence='';
      } else if (!fence) {
        add(match.index);
        start=match.index+match[0].length;
        speaker=match[1];
      }
    }
    add(source.length);
    preview.replaceChildren(fragment);
  } catch {
    // An unfinished edit must always remain readable and editable.
    preview.textContent=source;
  }
}

// Keep the original textarea as the only source of edits, including table
// insertion offsets. Viewing a saved note never writes to the notebook.
export function bindNotePreview(part,field,mirror) {
  const preview=element('div','note-preview');
  preview.tabIndex=0;
  preview.setAttribute('aria-label','Edit '+field.getAttribute('aria-label').toLowerCase());
  part.append(preview);
  function read() {
    const populated=!!field.value.trim();
    preview.hidden=!populated;
    field.hidden=mirror.hidden=populated;
    if (populated) renderNote(preview,field.value);
  }
  function edit(at) {
    field.hidden=false;
    field.focus({preventScroll:true});
    field.setSelectionRange(at,at);
  }
  // A shorter preview can move a toolbar button between pointerdown and
  // click. Leave the editor in place until that gesture has finished.
  let leaving=false;
  function outside(event) {
    if (event.target===field || leaving) return;
    if (event.target.closest('.notes-emoji-toggle,.notes-emoji-menu') &&
        part.closest('[data-notes="panel"]')?.contains(event.target)) return;
    leaving=true;
    function finish() {
      document.removeEventListener('pointerup',finish,true);
      document.removeEventListener('pointercancel',finish,true);
      setTimeout(()=>{
        leaving=false;
        if (!part.isConnected) return;
        if (document.activeElement===field) field.blur();
        else read();
      },0);
    }
    document.addEventListener('pointerup',finish,true);
    document.addEventListener('pointercancel',finish,true);
  }
  function beginEditing() {
    mirror.hidden=false;
    preview.hidden=true;
    document.addEventListener('pointerdown',outside,true);
  }
  field.addEventListener('focus',beginEditing);
  field.addEventListener('blur',()=>{
    document.removeEventListener('pointerdown',outside,true);
    if (!leaving) read();
  });
  field.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !event.isComposing) {
      field.blur();
      if (!preview.hidden) preview.focus({preventScroll:true});
    }
  });
  preview.addEventListener('keydown',event=>{
    if (event.target===preview && ['Enter',' '].includes(event.key)) {
      event.preventDefault();
      edit(field.value.length);
    }
  });
  preview.addEventListener('click',event=>{
    if (event.target.closest('a,.define-passages [data-note-passage]')) return;
    const selection=document.getSelection();
    if (selection && !selection.isCollapsed && preview.contains(selection.anchorNode)) return;
    const section=event.target.closest('.note-section');
    const start=Number(section?.dataset.start || 0);
    const end=Number(section?.nextElementSibling?.dataset.start ?? field.value.length);
    const point=document.caretPositionFromPoint?.(event.clientX,event.clientY);
    const node=point?.offsetNode;
    if (node?.nodeType===Node.TEXT_NODE && section?.contains(node) && !event.target.closest('math')) {
      const offset=field.value.indexOf(node.data,start);
      if (offset>=start && offset<end) return edit(offset+point.offset);
    }
    edit(event.target.closest('.note-math,.note-speaker') ? start : end);
  });
  if (document.activeElement===field) beginEditing();
  else read();
}
