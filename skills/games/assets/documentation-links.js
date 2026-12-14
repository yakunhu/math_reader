(function () {
  'use strict';

  function createDocumentationLinks(decks, {referencePrefix = '/references/'} = {}) {
    const byLabel = new Map(decks.flatMap(deck => deck.labels.map(label => [label.toLowerCase(), deck])));
    const escapePattern = label => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const labels = Array.from(byLabel.keys()).sort((first, second) => second.length - first.length);
    const boundary = '[\\p{L}\\p{N}_]';
    const pattern = labels.length
      ? new RegExp('(?<!' + boundary + ')(?:' + labels.map(escapePattern).join('|') + ')(?!' + boundary + ')', 'giu')
      : null;

    function findSlideReferences(citation) {
      if (!pattern) return [];
      return Array.from(citation.matchAll(pattern), match => {
        const title = match[0];
        const start = match.index;
        const tail = citation.slice(start + title.length);
        const slide = Number(tail.match(/^\s*,?\s*slides?\s+(\d+)\b/i)?.[1]);
        const deck = byLabel.get(title.toLowerCase());
        const jump = deck.slides.includes(slide) ? '#slide-' + slide : '';
        return {title, start, localHref: referencePrefix + deck.id + jump};
      });
    }

    function renderSourceCitation(element, label, {local = false, references = []} = {}) {
      const matches = local ? findSlideReferences(label) : [];
      for (const reference of references) {
        const start = label.indexOf(reference.title);
        if (start < 0 || !reference.title) continue;
        const end = start + reference.title.length;
        for (let index = matches.length - 1; index >= 0; index--) {
          const match = matches[index];
          if (match.start < end && start < match.start + match.title.length) matches.splice(index, 1);
        }
        matches.push({...reference, start});
      }

      const document = element.ownerDocument;
      const citation = document.createDocumentFragment();
      let cursor = 0;
      for (const {title, start, localHref, driveHref} of matches.sort((a, b) => a.start - b.start)) {
        const href = localHref ? (local ? localHref : null) : driveHref;
        if (start < cursor || !href || !URL.canParse(href, document.baseURI)) continue;
        const url = new URL(href, document.baseURI);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = title;
        citation.append(label.slice(cursor, start), link);
        cursor = start + title.length;
      }
      citation.append(label.slice(cursor));
      element.replaceChildren(citation);
    }

    return {findSlideReferences, renderSourceCitation};
  }

  const api = {createDocumentationLinks};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.ArcadeDocumentationLinks = api;
})();
