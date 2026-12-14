function mountStepSources(button, panel, readStep, onAddSource = () => {}) {
  function reset() {
    button.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    panel.replaceChildren();
  }

  function message(text) {
    const status = document.createElement('p');
    status.textContent = text;
    return status;
  }

  function link(title, url) {
    if (!url) return document.createTextNode(title || 'Source link unavailable');
    const anchor = document.createElement('a');
    anchor.textContent = title || url;
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    return anchor;
  }

  function renderSource(source) {
    const article = document.createElement('article');
    article.className = 'source-item';

    const heading = document.createElement('h4');
    heading.append(link(source.title || source.citation || 'Source', source.url || source.href));
    article.append(heading);

    const findText = source.findText || source.quote || '';
    const location = [source.section || source.page, findText ? `Ctrl+F: “${findText}”` : '']
      .filter(Boolean).join(' · ');
    if (location) {
      const place = document.createElement('p');
      place.className = 'source-location';
      place.textContent = location;
      article.append(place);
    }

    if (source.summary) {
      const summary = document.createElement('p');
      summary.textContent = source.summary;
      article.append(summary);
    }

    if (source.kind === 'quote' && source.text) {
      const quote = document.createElement('blockquote');
      quote.textContent = source.text;
      article.append(quote);
    } else if (source.kind === 'image' && source.src) {
      const image = document.createElement('img');
      image.alt = source.alt || source.title || 'Source figure';
      image.src = source.src;
      image.addEventListener('error', () => image.replaceWith(message('This source screenshot could not be loaded.')), {once: true});
      article.append(image);
    } else if (source.text) {
      const quote = document.createElement('blockquote');
      quote.textContent = source.text;
      article.append(quote);
    }

    const basis = document.createElement('p');
    basis.className = 'source-basis';
    basis.textContent = source.basis === 'authored-illustration'
      ? 'Authored illustration · this step is not a claim from the source.'
      : `Evidence basis: ${source.basis || 'source'}`;
    article.append(basis);

    if (source.id) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'source-add-button';
      add.textContent = 'Add to Ask';
      add.addEventListener('click', () => {
        onAddSource(source);
        add.textContent = 'Added to Ask';
        add.disabled = true;
      });
      article.append(add);
    }
    return article;
  }

  button.addEventListener('click', () => {
    if (!panel.hidden) {
      reset();
      return;
    }
    const step = readStep() || {};
    const sources = step.sources ?? step.sourceExcerpts ?? [];
    panel.replaceChildren(...(sources.length ? sources.map(renderSource) :
      [message('No source is saved for this step.')]));
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  });

  return {reset};
}

// Compatibility alias for games that still call the old helper name.
function mountStepExcerpts(button, panel, readStep, onAddSource) {
  return mountStepSources(button, panel, readStep, onAddSource);
}
