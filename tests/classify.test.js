// Cascada de corrección: el tipo de error elige la devolución (classify.js), y solo un error del tema
// baja el mastery y muestra el ejemplo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyMiss, grammarScope } from '../js/core/classify.js';
import { checkWritten, TYPED, EVALUATED_OK } from '../js/core/checks/common.js';
import { applyResult } from '../js/core/mastery.js';
import { exampleFor } from '../js/core/runner.js';

const lexicon = JSON.parse(readFileSync(new URL('../data/lexicon.json', import.meta.url)));
const type = (answer, accepted, tag, reading = false) => classifyMiss(answer, accepted, { tag, reading, lexicon }).type;

const tags = {
  'a1.sein.praesens': { rule: 'Regla de sein.', rule_de: 'Regel für sein.' },
  'a1.akk.mask': { rule: 'Regla del acusativo masculino.', rule_de: 'Regel für Akkusativ maskulin.', examples: [{ de: 'Ich habe einen Hund.', es: 'Tengo un perro.' }] },
  'a1.praesens.regular': { rule: 'Regla presente regular.', rule_de: 'Regel für Präsens.' },
};
const ctx = { curriculum: { tags }, lexicon };

test('tipos: ortografía, diacrítico, contenido, gramática del tema y de otro tema', () => {
  assert.equal(type('Ich bin aus Spanine.', ['Ich bin aus Spanien.'], 'a1.sein.praesens'), 'spelling');
  assert.equal(type('Ich wohne in Madriid.', ['Ich wohne in Madrid.'], 'a1.praesens.regular'), 'spelling');
  assert.equal(type('Sie ist schon.', ['Sie ist schön.'], 'a1.sein.praesens'), 'accent');
  assert.equal(type('Sie ist aus Mexiko.', ['Sie ist aus Spanien.'], 'a1.sein.praesens', true), 'content');
  assert.equal(type('Ich bist hier.', ['Ich bin hier.'], 'a1.sein.praesens'), 'grammar-tag');
  assert.equal(type('Ich habe der Hund.', ['Ich habe einen Hund.'], 'a1.akk.mask'), 'grammar-tag');
  assert.equal(type('Wir sind in ein Zimmer.', ['Wir sind in einem Zimmer.'], 'a1.sein.praesens'), 'grammar-other');
  assert.equal(type('Ich gehe heute ins Kino mit Freunden.', ['Das Buch liegt auf dem Tisch.'], 'a1.sein.praesens'), 'unknown');
});

test('devolución por tipo: nunca la regla del tema si el error no es del tema', () => {
  const q = { tag: 'a1.akk.mask', answers: ['Sie sucht einen Schlüssel.'] };
  const r = checkWritten('k', q, 'Sie sucht eine Lampe.', ctx, { reading: true });
  assert.deepEqual([r.errorType, r.rule], ['content', TYPED.reading.rule]);

  const s = checkWritten('k', { tag: 'a1.akk.mask', answers: ['Ich brauche einen Tisch.'] }, 'Ich brauche einen Tiisch.', ctx);
  assert.deepEqual([s.errorType, s.rule], ['spelling', TYPED.spelling.rule]);
  assert.equal(s.rule_de, TYPED.spelling.rule_de);

  const g = checkWritten('k', { tag: 'a1.akk.mask', answers: ['Ich habe einen Hund.'] }, 'Ich habe der Hund.', ctx);
  assert.deepEqual([g.errorType, g.rule], ['grammar-tag', 'Regla del acusativo masculino.']);

  const o = checkWritten('k', { tag: 'a1.sein.praesens', answers: ['Ich bin im Zimmer.'] }, 'Ich bin der Zimmer.', ctx);
  assert.equal(o.rule, EVALUATED_OK);
  assert.equal(grammarScope('der', 'a1.sein.praesens', lexicon), 'grammar-other');
});

test('mastery y ejemplo: solo un error del tema cuenta', () => {
  const empty = { tags: {}, pairs: {} };
  const base = { tag: 'a1.akk.mask', type: 'reading', ok: false, exerciseId: 'x' };
  assert.deepEqual(applyResult(empty, { ...base, errorType: 'content' }, { now: 1 }), empty);
  assert.deepEqual(applyResult(empty, { ...base, errorType: 'spelling' }, { now: 1 }), empty);
  assert.deepEqual(applyResult(empty, { ...base, errorType: 'grammar-other' }, { now: 1 }), empty);
  assert.notDeepEqual(applyResult(empty, { ...base, errorType: 'grammar-tag' }, { now: 1 }), empty);
  assert.notDeepEqual(applyResult(empty, base, { now: 1 }), empty);

  const ex = { id: 'r', type: 'gap', tag: 'a1.akk.mask', text: '___', answers: ['den'] };
  const res = { key: 'r', ok: false, tag: 'a1.akk.mask' };
  const opts = { results: [res], answer: 'x', curriculum: { tags }, rng: () => 0 };
  assert.equal(exampleFor(ex, { ...res, errorType: 'content' }, opts), null);
  assert.ok(exampleFor(ex, { ...res, errorType: 'grammar-tag' }, opts));
});

import { appealContext, appealExpected, applyVerdict, canAppeal } from '../js/core/appeal.js';

test('revisión con IA: contexto del ítem, veredicto correcto acepta, gramática ubica el tema y subraya la cita', () => {
  const ex = { id: 'tf', type: 'transform', tag: 'a1.praesens.regular', source: 'Ich wohne in Madrid.', instruction: 'Jetzt mit *wir*.', answers: ['Wir wohnen in Madrid.'] };
  assert.match(appealContext(ex, 'tf'), /Sentence: Ich wohne in Madrid\.\nChange: Jetzt mit \*wir\*\./);
  assert.deepEqual(appealExpected(ex, 'tf'), ['Wir wohnen in Madrid.']);

  const prev = checkWritten('tf', ex, 'Wir wohnt in Madrid.', ctx);
  const ok = applyVerdict(ex, prev, { verdict: 'correct', quote: '' }, ctx);
  assert.deepEqual([ok.ok, ok.rule, ok.appealed, ok.wrong], [true, null, true, undefined]);

  const g = applyVerdict(ex, prev, { verdict: 'grammar', quote: 'wohnt' }, ctx);
  assert.deepEqual([g.ok, g.errorType, g.rule, g.wrong], [false, 'grammar-tag', 'Regla presente regular.', [{ offset: 4, length: 5 }]]);

  const c = applyVerdict({ ...ex, type: 'reading' }, prev, { verdict: 'content', quote: 'Madrid' }, ctx);
  assert.deepEqual([c.errorType, c.rule], ['content', TYPED.reading.rule]);

  assert.equal(canAppeal(ex, 'tf'), true);
  assert.equal(canAppeal({ id: 'card:Sonne:2:read', type: 'card', rung: 2 }, 'card:Sonne:2:read'), false);
  assert.equal(canAppeal({ id: 'dict:0', type: 'dictation', text: 'Ich bin hier.' }, 'dict:0'), false);

  const nfdPrev = { ...prev, given: 'Sie ist scho\u0308n.' };
  const nfdRes = applyVerdict(ex, nfdPrev, { verdict: 'accent', quote: 'schön' }, ctx);
  assert.deepEqual(nfdRes.wrong, [{ offset: 8, length: 5 }]);
});

test('unidades 3 y 4: posesivos, negación, separables y orden son errores del tema', () => {
  assert.equal(type('Jana liebt seine Oma.', ['Jana liebt ihre Oma.'], 'a1.possessiv'), 'grammar-tag');
  assert.equal(type('Ich habe nicht Zeit.', ['Ich habe keine Zeit.'], 'a1.negation'), 'grammar-tag');
  assert.equal(type('Ich rufe meine Mutter.', ['Ich rufe meine Mutter an.'], 'a1.trennbar'), 'grammar-tag');
  assert.equal(type('Ich aufstehe um acht.', ['Ich stehe um acht auf.'], 'a1.trennbar'), 'grammar-tag');
  assert.equal(type('Ich muss bleiben im Bett.', ['Ich muss im Bett bleiben.'], 'a1.modal.klammer'), 'grammar-tag');
  assert.equal(type('Du kommst heute?', ['Kommst du heute?'], 'a1.satz.ja-nein'), 'grammar-tag');
});
