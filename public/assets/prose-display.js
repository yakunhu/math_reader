// Games skill, selective-prose-emphasis. Use whole sentences to choose the
// marks, then render each text node separately to preserve controls and links.
(() => {
  "use strict";
  const {selectEmphasis} = window.ArcadeProseWords;
  const tags = {noun:"strong", verb:"em", adjective:"u"};
  const kinds = {strong:"noun", em:"verb", u:"adjective"};
  const blocks = [
    "#roundGoal", "#questionPrompt", "#questionTitle", "#stepHint", "#correctRationale",
    "#revealedSolution", "#feedbackDetail", "#clarificationStatus", "#caseSearchStatus",
    "#notesPanel .notes-review", "#notesPanel [data-calculator-explanation]",
    "#boardContent p", "#boardContent caption", "#boardContent summary",
    ".paper-choices button", ".network-choice", ".blosum-choice", ".paper-manual label",
    ".paper-section-heading h3", ".paper-records > div > span",
    ".sandbox-transition > span:first-of-type", ".sandbox-transition > small", ".sandbox-rule",
    ".blosum-board-note", ".blosum-score-copy", ".blosum-counterfactual-copy",
    ".blosum-handoff-copy", ".blosum-alignment-caption",
    "#arcadeSourceDialog p", "#stepExcerptPanel p", "[data-game-prose]"
  ].join(",");
  const excluded = [
    "a", "select", "input", "textarea", "[contenteditable=true]", "svg", "code", "kbd",
    "blockquote", "mark", "sup", "[data-prose-label]", ".source-location", ".source-basis", ".source-detail-section",
    ".paper-source-status", ".sandbox-annotation-status", ".paper-dialog-actions",
    ".paper-source-row", ".paper-input-sequence", ".network-formula", "p:has(> mark)",
    "[data-paper-vector]", "[data-paper-epochs]", "[data-paper-ed-score]", ".paper-equation"
  ].join(",");

  function renderSelectiveEmphasis(element, text, marks) {
    const accepted = marks.filter(m => Object.hasOwn(tags, m.kind) && Number.isInteger(m.start)
      && Number.isInteger(m.end) && m.start >= 0 && m.end > m.start && m.end <= text.length);
    const nodes = [];
    let cursor = 0;
    for (const mark of accepted.sort((a,b) => a.start - b.start)) {
      if (mark.start < cursor) continue;
      if (mark.start > cursor) nodes.push(document.createTextNode(text.slice(cursor,mark.start)));
      const tag = document.createElement(tags[mark.kind]);
      tag.dataset.proseMark = "";
      tag.textContent = text.slice(mark.start,mark.end);
      nodes.push(tag);
      cursor = mark.end;
    }
    if (cursor < text.length) nodes.push(document.createTextNode(text.slice(cursor)));
    element.replaceChildren(...nodes);
  }

  function styleBlock(block) {
    if (!block.isConnected || block.closest(excluded)) return;
    // A source heading, a numerical readout, and learner input have different
    // jobs from prose. Only replace formatting in the authored text itself.
    for (const tag of block.querySelectorAll("b,strong,em,u")) {
      if (tag.closest(blocks) !== block || tag.closest(excluded)) continue;
      if (tag.attributes.length === 0 || tag.hasAttribute("data-prose-mark")) tag.replaceWith(...tag.childNodes);
    }
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const chunks = [], excludedRanges = [];
    let text = "";
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const start = text.length;
      text += node.data;
      if (node.parentElement.closest(excluded) || node.parentElement.closest(blocks) !== block) {
        excludedRanges.push({start, end:text.length});
      } else {
        chunks.push({node, start, end:text.length});
      }
    }
    // A live reply may have several paragraphs. Budget them independently.
    const marks = [];
    for (const part of text.matchAll(/[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g)) {
      const offset = part.index;
      const exclude = excludedRanges.map(r => ({start:r.start-offset, end:r.end-offset}));
      for (const m of selectEmphasis(part[0], {exclude})) {
        marks.push({start:m.start+offset, end:m.end+offset, kind:kinds[m.tag]});
      }
    }
    for (const chunk of chunks) {
      const local = marks.filter(m => m.start >= chunk.start && m.end <= chunk.end)
        .map(m => ({start:m.start-chunk.start,end:m.end-chunk.start,kind:m.kind}));
      if (!local.length) continue;
      const fragment = document.createDocumentFragment();
      renderSelectiveEmphasis(fragment,chunk.node.data,local);
      chunk.node.replaceWith(fragment);
    }
  }

  // Boards rerender on each move. Annotation dialogs and tutor replies arrive
  // separately, so watch their display elements without touching saved drafts.
  const options = {subtree:true,childList:true,characterData:true};
  const observer = new MutationObserver(records => {
    const changed = new Set();
    for (const record of records) {
      const parent = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
      const containing = parent?.closest(blocks);
      if (containing) changed.add(containing);
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(blocks)) changed.add(node);
        node.querySelectorAll(blocks).forEach(b => changed.add(b));
      }
    }
    observer.disconnect();
    try { changed.forEach(styleBlock); }
    finally { observer.observe(document.body, options); }
  });
  document.querySelectorAll(blocks).forEach(styleBlock);
  observer.observe(document.body, options);
})();
