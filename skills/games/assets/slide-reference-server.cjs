'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const POWERPOINT = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const TEXT = 'text/plain; charset=utf-8';
const HTML = 'text/html; charset=utf-8';
const entities = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};

function escapeText(text) {
  return text.replace(/[&<>"']/g, character => entities[character]);
}

async function optional(read, fallback) {
  try {
    return await read();
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

function createSlideReferenceHandler({decks, sourceDirectory, previewDirectory, origin, referencePrefix = '/references/'}) {
  const host = new URL(origin).host;
  const byId = new Map(decks.map(deck => [deck.id, deck]));

  return async function handleSlideReference(request, response) {
    const route = request.url.split('?')[0];
    if (request.method !== 'GET' || !route.startsWith(referencePrefix)) return false;

    function send(status, type, body, headers = {}) {
      response.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
        ...headers
      });
      response.end(body);
      return true;
    }

    if (request.headers.host !== host) return send(403, TEXT, 'Open course references from the local Arcade.');
    const [id, asset, ...rest] = route.slice(referencePrefix.length).split('/');
    const deck = byId.get(id);
    if (!deck || rest.length) return send(404, TEXT, 'Unknown slide reference.');
    const source = path.join(sourceDirectory, deck.filename);
    const previews = path.join(previewDirectory, id);

    try {
      if (asset === 'powerpoint') {
        return send(200, POWERPOINT, await fs.readFile(source), {
          'Content-Disposition': "attachment; filename*=UTF-8''" +
            encodeURIComponent(deck.filename).replace(/['()*]/g, character => '%' + character.charCodeAt(0).toString(16))
        });
      }

      if (asset) {
        const slide = Number(asset.match(/^slide-(\d+)\.png$/)?.[1]);
        if (!deck.slides.includes(slide)) return send(404, TEXT, 'Unknown slide reference.');
        return send(200, 'image/png', await fs.readFile(path.join(previews, asset)));
      }

      await fs.access(source);
      const files = new Set(await optional(() => fs.readdir(previews), []));
      const slideText = JSON.parse(await optional(() => fs.readFile(path.join(previews, 'slides.json'), 'utf8'), '{}'));
      const deckRoute = referencePrefix + id;
      const title = escapeText(deck.filename);
      const shortcuts = deck.slides.map(number => '<a href="#slide-' + number + '">' + number + '</a>').join(' ');
      const slides = deck.slides.map(number => {
        const file = 'slide-' + number + '.png';
        const text = slideText[number];
        const body = files.has(file)
          ? '<img src="' + deckRoute + '/' + file + '" alt="Slide ' + number + '">'
          : text ? '<p class="preview-label">Slide text</p><pre>' + escapeText(text) + '</pre>'
            : '<p>Open the PowerPoint to view this slide.</p>';
        return '<section id="slide-' + number + '"><h2>Slide ' + number + '</h2>' + body + '</section>';
      }).join('');

      return send(200, HTML, '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title>' +
        '<style>body{margin:0 auto;max-width:70rem;padding:1.5rem;font:1rem system-ui,sans-serif}' +
        '.deck-download{position:sticky;top:0;background:#fff;padding:.65rem 0}' +
        'section{margin:2rem 0;scroll-margin-top:3rem}nav a{display:inline-block;margin-right:.5rem}' +
        '.preview-label{font-size:.85rem;color:#526263;margin-bottom:.4rem}' +
        'pre{margin-top:0;padding:1rem;border:1px solid #ddd;border-radius:6px;font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}' +
        'img{display:block;width:100%;height:auto}</style></head><body><main><h1>' + title + '</h1>' +
        '<p class="deck-download"><a href="' + deckRoute + '/powerpoint">Download the repository PowerPoint</a></p>' +
        '<nav aria-label="Cited slides">Slides ' + shortcuts + '</nav>' + slides + '</main></body></html>');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return send(404, TEXT, 'The repository file or slide preview is missing.');
    }
  };
}

module.exports = {createSlideReferenceHandler};
