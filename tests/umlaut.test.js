// En los irregulares, modales y separables la diéresis es el contenido: *fahrt* por *fährt* no se tolera.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkWritten } from '../js/core/checks/common.js';
import { checkExercise } from '../js/core/checks/index.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const ctx = {curriculum: read('curriculum.json'), lexicon: read('lexicon.json')};
const ask = (tag, right, given, extra = {}) => checkWritten('k', {tag, answers: [right], ...extra}, given, ctx);

test('la vocal del verbo cuenta en los dos sentidos', () => {
  const r = ask('a1.praesens.irregular', 'Du fährst nach Berlin.', 'Du fahrst nach Berlin.');
  assert.deepEqual([r.ok, r.errorType], [false, 'grammar-tag']);
  assert.deepEqual(r.wrong, [{offset: 3, length: 6}]);
  assert.equal(ask('a1.praesens.irregular', 'fahrt', 'fährt').ok, false);
  assert.equal(ask('a1.modal', 'müsst', 'musst').ok, false);
  assert.equal(ask('a1.trennbar', 'Der Film fängt um acht an.', 'Der Film fangt um acht an.').ok, false);
});

test('se siguen tolerando ae/oe/ue y la diéresis de las demás palabras', () => {
  assert.equal(ask('a1.praesens.irregular', 'fährt', 'faehrt').ok, true);
  assert.equal(ask('a1.modal', 'Ihr müsst leise sein.', 'ihr muesst leise sein').ok, true);
  assert.equal(ask('a1.trennbar', 'Ich mache die Tür zu.', 'Ich mache die Tur zu.').ok, true);
  assert.equal(ask('a1.praesens.regular', 'Er fährt.', 'Er fahrt.').ok, true);
});

test('un error anotado que solo difiere en la diéresis da su regla; también en huecos generados y spot-error', async () => {
  assert.equal(ask('a1.modal', 'müsst', 'musst', {errors: [{answer: 'musst', rule: 'R'}]}).rule, 'R');
  const gen = ask('a1.praesens.irregular', 'fährt', 'fahrt', {generated: true, dims: {person: 'er'}, verb: 'fahren'});
  assert.match(gen.rule, /\*ihr\*/);
  const spot = {id: 's', type: 'spot-error', tag: 'a1.praesens.irregular', wrong: 1, corrections: ['fährt'], rule: 'R'};
  const [r] = await checkExercise(spot, {index: 1, text: 'fahrt'}, ctx);
  assert.equal(r.ok, false);
});
