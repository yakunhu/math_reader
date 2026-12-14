(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ArcadeProseWords = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // This small, dependency-free selector is deliberately conservative. It
  // returns ranges for a safe DOM renderer instead of returning HTML. The
  // caller decides whether the text belongs in a paragraph, choice, or label.
  var nounWords = new Set((
    'alignment answer branch browser cell codon column concept distance diagram evidence exon explanation frame ' +
    'gene genome graph group hint intron label matrix model move node nucleotide operation path probability ' +
    'question sequence splice state step table topology transition tree value view ' +
    'boundary choice clue criterion direction fragment position result row strand track tutor ' +
    'algorithm allele base calculation candidate chromosome cluster comparison discrepancy emission ' +
    'genomics hmm junction markov observation otu parsimony phylogenetics substitution score site ' +
    'scenario source space phase junction assembly reference query sensitivity height root length ' +
    'entry average sum maximum difference equation coin comparison index vertex axis hypothesis analysis ' +
    'blosum blosum62 protease substrate residue cleavage activity output bias neuron unit feature vector ' +
    'network profile gradient weight subtotal loss assay prediction threshold sigmoid control encoding ' +
    'input embedding activation confidence label parameter measurement variant enzyme frequency accuracy ' +
    'pair signal cutoff outcome multiplier contribution connection dataset protein'
  ).split(/\s+/).map(function (word) { return word.toLowerCase(); }));
  var irregularPlurals = {
    matrices: 'matrix', indices: 'index', vertices: 'vertex', hypotheses: 'hypothesis',
    analyses: 'analysis', bases: 'base', axes: 'axis'
  };
  var verbWords = new Set((
    'accept add align apply ask calculate compare complete compute connect describe determine display enter explain ' +
    'follow identify include insert interpret join keep label leave match preserve read represent select separate ' +
    'show solve subtract use update check choose create draw fill find mark open place report resume reveal ' +
    'maintain infer inspect learn multiply review trace average begin contribute group replace start identify ' +
    'predict activate inhibit cleave encode refit train adjust convert measure fit change freeze ' +
    'concatenate combine optimize map rank estimate apply flip restore distinguish count recognize tell'
  ).split(/\s+/));
  var adjectiveWords = new Set((
    'accepted active adjacent aligned alternative apparent original current coding complete computed correct direct ' +
    'displayed observed initial internal terminal genomic hidden incomplete independent left right forward reverse ' +
    'possible previous selected shared synonymous nonsynonymous structured supplied unrooted valid visible ' +
    'biological statistical probabilistic molecular computational numeric quantitative qualitative unresolved ' +
    'held-out experimental fixed independent inactive trained learned separate negative positive raw ' +
    'unseen conserved variable corresponding fitted acidic neutral higher lower known unknown original ' +
    'calibrated linear nonlinear substrate-specific measured ordered harder missing fictional random common'
  ).split(/\s+/).map(function (word) { return word.toLowerCase(); }));
  var stopWords = new Set((
    'a an and are as at be been before both by can did do does for from has have how if in into is it its ' +
    'of on or should so than that the their them then these this through to two was we what when where which ' +
    'with you your each one only not no there'
  ).split(/\s+/));
  var stateWord = /^(?:[NPEFITA](?:init|term|sngl)?[+−-]?|E[012][+−-]?|I[012][+−-]?|[A-Z]{1,3}\d+|[A-Z]\d+|dN\/dS|N\/dS)$/i;
  var auxiliaryWords = new Set('to can should must will may let do does did'.split(/\s+/));

  const sentenceSegmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', {granularity: 'sentence'}) : null;

  function wordCount(text) {
    return (String(text ?? '').match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+|[.,]\p{N}+)*/gu) || []).length;
  }

  function eligibleEmphasisSentences(source) {
    // Older browsers can still show the full text without automatically adding emphasis.
    if (!sentenceSegmenter) return [];
    const ranges = [];
    for (const {index, segment} of sentenceSegmenter.segment(source)) {
      if (wordCount(segment) > 6) ranges.push({start: index, end: index + segment.length});
    }
    return ranges;
  }

  function tokens(text) {
    var source = String(text == null ? '' : text);
    var result = [];
    // Keep biological labels and formula-like identifiers intact. In
    // particular, Einit+, I1+, dN/dS, and N/dS must never be split into
    // partial words that could receive emphasis independently.
    var pattern = /[A-Za-z][A-Za-z0-9_]*(?:[-’'][A-Za-z]+)*(?:\/[A-Za-z][A-Za-z0-9_]*|[+−])?/g;
    var match;
    while ((match = pattern.exec(source))) {
      var value = match[0];
      var isWord = /^[A-Za-z]+(?:[-’'][A-Za-z]+)*$/.test(value) || value === 'BLOSUM62';
      result.push({
        value: value,
        lower: value.toLowerCase().replace(/[’]/g, "'"),
        isWord: isWord,
        start: match.index,
        end: match.index + value.length,
        index: result.length,
        sentenceStart: match.index === 0 || /[.!?]\s*$/.test(source.slice(0, match.index))
      });
    }
    return result;
  }

  function baseForm(word) {
    if (verbWords.has(word)) return word;
    if (word.endsWith('ies') && verbWords.has(word.slice(0, -3) + 'y')) return word.slice(0, -3) + 'y';
    if (word.endsWith('es') && verbWords.has(word.slice(0, -2))) return word.slice(0, -2);
    if (word.endsWith('s') && verbWords.has(word.slice(0, -1))) return word.slice(0, -1);
    for (const suffix of ['ed', 'ing']) {
      if (!word.endsWith(suffix)) continue;
      const stem = word.slice(0, -suffix.length);
      if (verbWords.has(stem)) return stem;
      if (verbWords.has(stem + 'e')) return stem + 'e';
    }
    return null;
  }

  function isLikelyVerb(token, previous) {
    if (!token.isWord) return false;
    if (baseForm(token.lower)) return true;
    return false;
  }

  function isLikelyAdjective(token) {
    if (!token.isWord) return false;
    if (adjectiveWords.has(token.lower)) return true;
    return /(?:ous|ive|al|ic|ary|able|ible)$/.test(token.lower) && token.lower.length > 5;
  }

  function normalizedNoun(word) {
    if (nounWords.has(word)) return true;
    if (Object.hasOwn(irregularPlurals, word) && nounWords.has(irregularPlurals[word])) return true;
    if (word.endsWith('es') && nounWords.has(word.slice(0, -2))) return true;
    if (word.endsWith('ies') && nounWords.has(word.slice(0, -3) + 'y')) return true;
    if (word.endsWith('s') && nounWords.has(word.slice(0, -1))) return true;
    return false;
  }

  function kindFor(token, previous) {
    if (!token.isWord || stateWord.test(token.value) || stopWords.has(token.lower)) return null;
    // In phrases such as “training target” the word training names the
    // context rather than an action. Prefer the target or the operative verb.
    if (token.lower === 'training') return null;
    var verb = isLikelyVerb(token, previous);
    var noun = normalizedNoun(token.lower);
    var adjective = isLikelyAdjective(token);
    // Words that are both nouns and verbs are verbs in an imperative or
    // after an auxiliary, as in “Label the row” or “Group these OTUs”.
    if (adjective && !token.sentenceStart && !(previous && auxiliaryWords.has(previous.lower))) return 'u';
    if (verb && (!noun || token.sentenceStart || (previous && auxiliaryWords.has(previous.lower)))) return 'em';
    if (noun) return 'strong';
    if (adjective) return 'u';
    if (verb) return 'em';
    return null;
  }

  function rank(token, kind) {
    var score = 0;
    if (normalizedNoun(token.lower)) score += 5;
    if (baseForm(token.lower)) score += 4;
    if (adjectiveWords.has(token.lower)) score += 3;
    if (token.lower.length > 7) score += 1;
    // Domain terms carry more instructional value than generic prose.
    if (/^(?:blosum(?:62)?|proteases?|substrates?|cleavage|residues?|predict\w*|learn\w*|bias(?:es)?|gradients?|weights?|labels?|sequence|substitution|held-out|experimental)$/.test(token.lower)) score += 3;
    if (/^(?:bias|biases)$/.test(token.lower)) score += 2;
    return score;
  }

  function overlapsExcluded(token, exclude) {
    return exclude.some(function (range) {
      return range && Number.isFinite(range.start) && Number.isFinite(range.end) &&
        token.start < range.end && token.end > range.start;
    });
  }

  // options.limit caps the number of marked words. options.exclude accepts
  // source ranges such as [{start: 0, end: 12}] and is useful when the caller
  // has already marked part of a block. Neither option changes the source
  // text or the positions returned by this helper.
  function selectEmphasis(text, options) {
    var source = String(text == null ? '' : text);
    var list = tokens(source);
    var target = Math.round(wordCount(source) / 10);
    var eligible = eligibleEmphasisSentences(source);
    if (!eligible.length) return [];
    var settings = options || {};
    var exclude = Array.isArray(settings.exclude) ? settings.exclude : [];
    if (Number.isFinite(settings.limit)) target = Math.min(target, Math.max(0, Math.floor(settings.limit)));
    if (target < 1) return [];
    var candidates = list.map(function (token, index) {
      if (overlapsExcluded(token, exclude) || !eligible.some(range => token.start >= range.start && token.end <= range.end)) return null;
      var kind = kindFor(token, list[index - 1]);
      return kind ? {token: token, tag: kind, score: rank(token, kind)} : null;
    }).filter(Boolean);
    if (!candidates.length) return [];
    candidates.sort(function (a, b) { return b.score - a.score || a.token.index - b.token.index; });
    var selected = [];
    var tags = new Set();
    for (var i = 0; i < candidates.length && selected.length < target; i += 1) {
      var candidate = candidates[i];
      // Fill one slot for each style first when the budget allows it. Then
      // continue with the strongest remaining words for long blocks.
      if (target >= 3 && tags.has(candidate.tag)) continue;
      selected.push({start: candidate.token.start, end: candidate.token.end, tag: candidate.tag});
      tags.add(candidate.tag);
    }
    if (selected.length < target) {
      candidates.forEach(function (candidate) {
        if (selected.length >= target || selected.some(function (part) { return part.start === candidate.token.start; })) return;
        selected.push({start: candidate.token.start, end: candidate.token.end, tag: candidate.tag});
      });
    }
    return selected.sort(function (a, b) { return a.start - b.start; });
  }

  return {
    selectEmphasis: selectEmphasis,
    wordCount: wordCount,
    eligibleEmphasisSentences: eligibleEmphasisSentences
  };
}));
