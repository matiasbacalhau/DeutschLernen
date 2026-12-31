// Nivel 3 de la cascada de corrección: cuando una respuesta escrita no coincide con ninguna aceptada ni con un error
// anotado, decide QUÉ TIPO de error es para elegir la devolución. Nunca dice cuál es la forma correcta (regla 3).
// Tipos: 'spelling' (letra de más o de menos), 'accent' (diacrítico/umlaut que cambia la palabra), 'content' (el dato
// o la palabra no corresponde), 'grammar-tag' (forma del tema del ejercicio), 'grammar-other' (forma de otro tema)
// y 'unknown': se abstiene cuando no puede decidir, y la app muestra un mensaje neutro.
import { imperative, praeteritum, present } from './morph.js';

const IMPERATIVES = ['du', 'ihr', 'Sie'];
const PERSONS = ['ich', 'du', 'er', 'wir', 'ihr', 'sie'];
const lower = s => String(s).toLocaleLowerCase('de-DE').normalize('NFC');
const fold = s => lower(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const tokens = s => [...String(s).normalize('NFC').matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(m => ({ w: m[0], offset: m.index, length: m[0].length }));

const ART = new Set([
  'der', 'die', 'das', 'den', 'dem', 'des',
  'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'kein', 'keine', 'keinen', 'keinem', 'keiner', 'keines',
]);
const PREP = new Set([
  'in', 'im', 'ins', 'beim', 'vom', 'bis', 'ab', 'an', 'am', 'ans', 'auf', 'aufs', 'aus', 'bei', 'mit', 'nach', 'seit', 'von', 'zu', 'zum', 'zur',
  'für', 'ohne', 'durch', 'gegen', 'um', 'unter', 'über', 'vor', 'hinter', 'neben', 'zwischen',
]);
const forms = (stems, endings) => stems.flatMap(s => endings.map(e => s + e));
const POSS = new Set([
  ...forms(['mein', 'dein', 'sein', 'ihr', 'unser'], ['', 'e', 'en', 'em', 'er', 'es']),
  'euer', ...forms(['eur'], ['e', 'en', 'em', 'er', 'es']),
]);
const KONN = new Set([
  'und', 'aber', 'oder', 'denn', 'sondern', 'weil', 'dann', 'dass', 'wenn', 'falls', 'als', 'ob', 'da',
  'deshalb', 'darum', 'deswegen', 'daher', 'also', 'trotzdem', 'dennoch',
]);
const FRAGE = new Set([...KONN, 'wer', 'wen', 'wem', 'was', 'wo', 'wohin', 'woher', 'wann', 'wie', 'warum']);
const PREFIX = new Set(['ab', 'an', 'auf', 'aus', 'ein', 'fern', 'los', 'mit', 'vor', 'weg', 'zu', 'zurück']);
// *worauf*, *woran*, *wofür*… y la pregunta por una persona (*auf wen*).
const FRAGE_PRAEP = new Set([
  ...PREP, 'wen', 'wem', 'was', 'wer',
  ...['auf', 'an', 'über', 'um', 'in', 'unter', 'aus'].map(p => 'wor' + p),
  ...['für', 'von', 'mit', 'vor', 'nach', 'zu', 'bei', 'gegen', 'durch'].map(p => 'wo' + p),
]);
// Las palabras propias de un tema: si la diferencia toca una de ellas, el error es del tema.
const OWN = {
  'a1.possessiv': POSS,
  'a1.possessiv.endung': POSS,
  'a1.negation': new Set(['nicht', ...forms(['kein'], ['', 'e', 'en', 'em', 'er', 'es'])]),
  'a1.trennbar': PREFIX,
  'a1.praep': PREP,
  'a1.praep.ort': PREP,
  'a1.konnektor': KONN,
  'a1.konnektor.position': KONN,
  'a2.nebensatz.konn': new Set([...KONN, 'das']),
  'a2.indirekt.ob': FRAGE,
  'a2.konnektor': KONN,
  'a2.verbpraep': PREP,
  'a2.verbpraep.frage': FRAGE_PRAEP,
  'a2.komparativ': new Set(['mehr']),
  'a2.komparativ.als': new Set(['als', 'wie', 'so', 'genauso']),
  'a2.superlativ': new Set(['am', 'mehr']),
};
// Temas que evalúan el orden: las mismas palabras en otro orden son un error del tema.
const ORDER = /^(a1\.(satz|modal|trennbar|negation|imperativ|konnektor|perfekt)|a2\.(perfekt|praet|nebensatz|indirekt|konnektor|reflexiv))/;
const PRON = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'mich', 'dich', 'sich', 'uns', 'euch', 'mir', 'dir', 'ihm', 'ihnen']);

const SEIN = new Set(['sein', 'bin', 'bist', 'ist', 'sind', 'seid', 'war', 'warst', 'waren', 'wart']);
const HABEN = new Set(['haben', 'habe', 'hab', 'hast', 'hat', 'habt', 'hatte', 'hattest', 'hatten', 'hattet']);

// Índice por léxico (se arma una vez): forma conjugada → lema, y los lemas/plurales.
const indexes = new WeakMap();
function indexOf(lexicon) {
  if (!indexes.has(lexicon)) {
    const verbs = new Map();
    for (const v of lexicon.filter(w => w.pos === 'verb')) {
      for (const f of [v.lemma, v.partizip, ...IMPERATIVES.flatMap(p => imperative(v, p).map(x => x.split(' ')[0]))]) if (f) verbs.set(lower(f), v.lemma);
      for (const p of PERSONS) {
        for (const f of praeteritum(v, p)) verbs.set(lower(f), v.lemma);
        for (const f of present(v, p)) {
          if (!v.prefix) { verbs.set(lower(f), v.lemma); continue; }
          const [stem] = f.split(' ');
          for (const x of [stem, v.prefix + stem]) verbs.set(lower(x), v.lemma); // *stehe … auf* y el error *aufstehe*
        }
      }
    }
    const words = new Set(lexicon.flatMap(w => [w.lemma, w.plural].filter(Boolean).map(lower)));
    const adjs = new Map(lexicon.filter(w => w.pos === 'adj').flatMap(w => [w.lemma, w.stem, w.komparativ, w.superlativ].filter(Boolean).map(f => [root(f), w.lemma])));
    indexes.set(lexicon, { verbs, words, adjs });
  }
  return indexes.get(lexicon);
}

// Adjetivos: dos formas del mismo adjetivo (*gut* / *besser*, *rote* / *roten*). Las del léxico, por su lema; el resto, por la raíz.
const ADJ_TAG = /^a2\.(komparativ|superlativ|adjektiv)/;
const root = w => fold(w).replace(/^(.{2,}?)(er|e?st)?(e|en|er|es|em)?$/, '$1');
const sameAdj = (a, b, idx) => (idx.adjs.get(root(a)) ?? root(a)) === (idx.adjs.get(root(b)) ?? root(b));

// Formas de verbos irregulares y grados de los adjetivos: en los tags con `umlaut` la diéresis es lo que se evalúa (*fahrt* / *fährt*).
const vowelForms = new WeakMap();
export function vowelVerb(lexicon) {
  if (!vowelForms.has(lexicon)) {
    const verbs = lexicon.filter(w => w.pos === 'verb' && w.irregular);
    vowelForms.set(lexicon, new Set(verbs.flatMap(v => [v.lemma, ...[...PERSONS.flatMap(p => [...present(v, p), ...praeteritum(v, p)]), ...IMPERATIVES.flatMap(p => imperative(v, p))].map(f => f.split(' ')[0])]).concat(lexicon.filter(w => w.pos === 'adj').flatMap(w => [w.komparativ, w.superlativ, w.superlativ && `${w.superlativ}n`].filter(Boolean))).map(lower)));
  }
  return w => vowelForms.get(lexicon).has(lower(w));
}

// Familia gramatical de una palabra: sein y haben aparte porque tienen tags propios.
function familyOf(w, idx) {
  const x = lower(w);
  if (SEIN.has(x)) return 'verb:sein';
  if (HABEN.has(x)) return 'verb:haben';
  if (idx.verbs.has(x)) return 'verb';
  if (ART.has(x) || PREP.has(x)) return 'det';
  if (PRON.has(x)) return 'pron';
  if (POSS.has(x)) return 'det';
  return null;
}
const sameGroup = (a, b) => a === b || (a?.startsWith('verb') && b?.startsWith('verb'));

// Las familias de palabras que evalúa cada tag en DeutschLernen.
export function tagFamilies(tag = '') {
  if (/^a1\.(nom|akk|possessiv)/.test(tag) || /^a2\.(dativ|wechsel|verbpraep\.kasus)/.test(tag)) return ['det'];
  if (tag === 'a2.pron.dativ' || tag.startsWith('a2.reflexiv')) return ['pron'];
  if (tag === 'a2.verb.dativ') return ['det', 'pron'];
  if (ADJ_TAG.test(tag)) return ['adj']; // los artículos y verbos son de otro tema; los adjetivos se comparan en kindOf
  if (tag === 'a1.sein.praesens') return ['verb:sein'];
  if (tag === 'a1.haben.praesens') return ['verb:haben'];
  if (/^a1\.(praesens|modal|trennbar|imperativ|perfekt)/.test(tag) || /^a2\.(perfekt|praet|position)/.test(tag)) return ['verb', 'verb:sein', 'verb:haben'];
  if (tag === 'a1.pron.personal') return ['pron'];
  return [];
}

// Nombre propio o sustantivo fuera del léxico conocido (en alemán los sustantivos llevan mayúscula).
const isName = (w, idx) => /^\p{Lu}/u.test(w) && !idx.words.has(lower(w)) && !familyOf(w, idx);

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

// Diferencias palabra a palabra (LCS): pares {a: token del usuario | null, t: palabra esperada | null}.
function diff(a, t) {
  const eq = (x, y) => lower(x) === lower(y);
  const L = Array.from({ length: a.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = t.length - 1; j >= 0; j--) {
      L[i][j] = eq(a[i].w, t[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0, extra = [], missing = [];
  const flush = () => {
    for (let k = 0; k < Math.max(extra.length, missing.length); k++) ops.push({ a: extra[k] ?? null, t: missing[k] ?? null });
    extra = []; missing = [];
  };
  while (i < a.length || j < t.length) {
    if (i < a.length && j < t.length && eq(a[i].w, t[j])) { flush(); i++; j++; }
    else if (j < t.length && (i >= a.length || L[i][j + 1] >= L[i + 1][j])) missing.push(t[j++]);
    else extra.push(a[i++]);
  }
  flush();
  return { ops, score: L[0][0] };
}

const near = (w, t) => {
  const x = fold(w), y = fold(t);
  return lev(x, y) <= (Math.min(x.length, y.length) >= 5 ? 2 : 1);
};
const endingChanged = (w, t) => fold(w).slice(-2) !== fold(t).slice(-2);

function kindOf({ a, t }, tag, idx) {
  const w = a?.w ?? null;
  if (OWN[tag]?.has(lower(w ?? '')) || OWN[tag]?.has(lower(t ?? ''))) return 'grammar-tag';
  if (w && t && ADJ_TAG.test(tag) && !familyOf(w, idx) && !familyOf(t, idx) && sameAdj(w, t, idx)) return 'grammar-tag';
  if (w && t && fold(w) === fold(t)) return 'accent';
  const fw = w && familyOf(w, idx), ft = t && familyOf(t, idx);
  const fams = tagFamilies(tag);
  const inTag = f => f && fams.includes(f);
  if (w && t && !fw && !idx.words.has(lower(w)) && near(w, t)) return inTag(ft) && endingChanged(w, t) ? 'grammar-tag' : 'spelling';
  if ((w && isName(w, idx)) || (t && isName(t, idx))) return 'content';
  if ((fw || ft) && (!w || !t || sameGroup(fw, ft))) return inTag(fw) || inTag(ft) ? 'grammar-tag' : 'grammar-other';
  return 'content';
}

export function grammarScope(quote, tag, lexicon = []) {
  const idx = indexOf(lexicon);
  const fams = tagFamilies(tag);
  const found = tokens(quote ?? '').map(x => familyOf(x.w, idx)).filter(Boolean);
  if (!found.length || !fams.length) return 'grammar-tag';
  return found.some(f => fams.includes(f)) ? 'grammar-tag' : 'grammar-other';
}

// accepted: respuestas aceptadas; opts: {tag, reading, lexicon}. Devuelve {type, wrong: [{offset, length}]}.
export function classifyMiss(answer, accepted, { tag, reading = false, lexicon = [] } = {}) {
  const idx = indexOf(lexicon);
  const a = tokens(answer);
  const targets = accepted.filter(x => typeof x === 'string');
  if (!a.length || !targets.length) return { type: 'unknown', wrong: [] };
  const best = targets.map(x => diff(a, tokens(x).map(y => y.w))).sort((x, y) => y.score - x.score)[0];
  const wrong = best.ops.filter(o => o.a).map(o => ({ offset: o.a.offset, length: o.a.length }));
  const bag = xs => xs.map(lower).sort().join(' ');
  if (ORDER.test(tag) && targets.some(x => bag(tokens(x).map(y => y.w)) === bag(a.map(x => x.w)))) return { type: 'grammar-tag', wrong };
  if (!best.ops.length || best.ops.length > 3) return { type: 'unknown', wrong };
  const kinds = new Set(best.ops.map(o => kindOf(o, tag, idx)));
  if (!tagFamilies(tag).length && kinds.delete('grammar-other')) kinds.add('grammar-tag');
  if (!reading && a.length === 1 && best.ops.length === 1 && kinds.delete('content')) kinds.add('grammar-tag');
  const main = ['grammar-tag', 'grammar-other', 'content'].filter(k => kinds.has(k));
  let type;
  if (!main.length) type = kinds.has('spelling') ? 'spelling' : 'accent';
  else if (main.length === 1) type = main[0];
  else if (kinds.has('content')) type = reading ? 'content' : 'unknown';
  else type = 'grammar-tag';
  return { type, wrong };
}
