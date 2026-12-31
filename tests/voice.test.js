// Audios pregrabados: el nombre sale de la frase y el índice coincide con los archivos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { audioId } from '../js/core/voice.js';
import { audioTexts } from '../tools/audio_texts.mjs';

const root = new URL('..', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

test('audioId ignora mayúsculas, signos, espacios y la forma de la ü, pero no las palabras', () => {
  assert.equal(audioId('wo ist die Dusche'), audioId('Wo ist  die Dusche?'));
  assert.equal(audioId('Tür'), audioId('Tu\u0308r'));
  assert.notEqual(audioId('schon'), audioId('schön'));
  assert.notEqual(audioId('Wo ist der Tisch?'), audioId('Wo ist die Tisch?'));
});

test('data/audio.json lista exactamente los archivos de audio/', () => {
  const listed = [...new Set(Object.values(json('data/audio.json')).flat())].sort();
  assert.deepEqual(readdirSync(new URL('audio/', root)).map(f => f.replace('.m4a', '')).sort(), listed);
});

test('las frases a grabar llevan signo final, no tienen huecos y no chocan entre sí', () => {
  const unit = {
    topics: [{ topic: 't', tags: ['x'], steps: [{ exercises: [
      { type: 'order', prompt: 'Preguntale a Mia si viene.', answers: [['kommst', 'du', 'mit']] },
      { type: 'order', prompt: 'Jana pregunta qué hay.', answers: [['im Bad', 'ist', 'der Spiegel']] },
      { type: 'gap', text: 'Ihr ___ laut!', answers: ['seid'] },
      { type: 'situation', bubbles: [{ who: 'me', text: 'Das ist Tom. ___ ist oben.' }] },
    ] }] }],
  };
  const texts = audioTexts(unit, { templates: [], lexicon: [], curriculum: { tags: {} } }).map(t => t.text);
  assert.deepEqual(texts, ['Kommst du mit?', 'Im Bad ist der Spiegel.', 'Ihr seid laut!']);
});

test('sin choques de id entre frases distintas de todas las unidades', () => {
  const ctx = { templates: json('data/templates.json'), lexicon: json('data/lexicon.json'), curriculum: json('data/curriculum.json') };
  const seen = new Map();
  const plain = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu).join(' ');
  for (const unit of new Set(ctx.curriculum.topics.map(t => t.unit).filter(Boolean))) {
    const [level, num] = unit.split('.');
    for (const { id, text } of audioTexts(json(`data/levels/${level}/unit-${num.slice(1)}.json`), ctx)) {
      assert.equal(seen.get(id) ?? plain(text), plain(text));
      seen.set(id, plain(text));
    }
  }
});
