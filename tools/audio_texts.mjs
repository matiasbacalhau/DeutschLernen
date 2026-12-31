// Las frases que la app puede leer en voz alta en una unidad: [{id, text}] en JSON, para tools/build_audio.py.
// Uso: node tools/audio_texts.mjs a1.u01 (o `palabras`: todo el léxico, porque el glosario y las tarjetas mezclan palabras de todas las unidades)
import { readFileSync } from 'node:fs';
import { audioId } from '../js/core/voice.js';
import { dictationPool } from '../js/core/dictation.js';
import { instancesOf } from '../js/core/generators/index.js';

const data = path => JSON.parse(readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8'));
const QUESTION = /^(wer|wen|wem|wessen|was|wo|wohin|woher|wann|wie|warum|welche[nmrs]?|wo(r)?(auf|an|für|mit|von|über|um|zu|bei|nach|in|aus))$/i;

// Las respuestas de `order` no llevan mayúscula inicial ni signo final: se agregan para que la entonación sea la correcta.
function orderText(ex, answer) {
  const s = answer.join(' ');
  if (/[.!?]$/.test(s)) return s;
  const question = QUESTION.test(s.split(' ')[0]) || /Pregunt(á|ales?)(?!\p{L})/u.test(ex.prompt ?? '');
  return s[0].toUpperCase() + s.slice(1) + (question ? '?' : '.');
}

function exerciseTexts(ex) {
  switch (ex.type) {
    case 'transform': return ex.answers;
    case 'translate': return ex.from === 'de' ? [] : ex.answers;
    case 'choice': return ex.options.filter(o => o.correct).map(o => o.text);
    case 'gap': return ex.answers.map(a => ex.text.replace('___', a));
    case 'situation': return ex.bubbles.map(b => b.text);
    case 'order': return ex.answers.map(a => orderText(ex, a));
    default: return ex.model ? [ex.model] : [];
  }
}

export function audioTexts(unit, { templates, lexicon, curriculum }) {
  const topics = unit.topics.filter(t => !t.draft);
  const tags = topics.flatMap(t => t.tags);
  const steps = topics.flatMap(t => t.steps ?? []);
  return unique([
    ...steps.flatMap(s => s.exercises).flatMap(exerciseTexts),
    ...dictationPool({ unit }, [], lexicon).map(e => e.text),
    // También los ejemplos de las reglas hijas (a1.perfekt.hilfsverb), que solo aparecen en los errores de escritura.
    ...Object.entries(curriculum.tags).filter(([k]) => tags.some(t => k === t || k.startsWith(`${t}.`))).flatMap(([, t]) => t.examples ?? []).map(e => e.de),
    ...templates.filter(t => tags.some(tag => tag.startsWith(t.tag_prefix)))
      .flatMap(t => instancesOf(t, lexicon)).flatMap(e => e.answers.map(a => e.text.replace('___', a))),
  ]);
}

export const wordTexts = lexicon => unique(lexicon.flatMap(w => (w.article ? [w.lemma, `${w.article} ${w.lemma}`] : [w.lemma])));

function unique(texts) {
  const byId = new Map();
  for (const raw of texts) {
    if (raw.includes('___')) continue;
    const text = raw.replace(/\s+/g, ' ').trim();
    const id = audioId(text);
    // Con el mismo id gana la versión con signo final, que tiene mejor entonación.
    if (!byId.has(id) || (/[.!?]$/.test(text) && !/[.!?]$/.test(byId.get(id)))) byId.set(id, text);
  }
  return [...byId].map(([id, text]) => ({ id, text }));
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const pack = process.argv[2];
  const [level, num] = pack.split('.');
  const ctx = { templates: data('templates.json'), lexicon: data('lexicon.json'), curriculum: data('curriculum.json') };
  console.log(JSON.stringify(pack === 'palabras' ? wordTexts(ctx.lexicon) : audioTexts(data(`levels/${level}/unit-${num.slice(1)}.json`), ctx)));
}
