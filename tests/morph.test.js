import { test } from 'node:test';
import assert from 'node:assert/strict';
import { article, imperative, praeteritum, present, findArticle } from '../js/core/morph.js';

const TABLE = {
  def: {
    nom: {m: ['der'], f: ['die'], n: ['das'], pl: ['die']},
    akk: {m: ['den'], f: ['die'], n: ['das'], pl: ['die']},
    dat: {m: ['dem'], f: ['der'], n: ['dem'], pl: ['den']},
  },
  indef: {
    nom: {m: ['ein'], f: ['eine'], n: ['ein'], pl: []},
    akk: {m: ['einen'], f: ['eine'], n: ['ein'], pl: []},
    dat: {m: ['einem'], f: ['einer'], n: ['einem'], pl: []},
  },
  kein: {
    nom: {m: ['kein'], f: ['keine'], n: ['kein'], pl: ['keine']},
    akk: {m: ['keinen'], f: ['keine'], n: ['kein'], pl: ['keine']},
    dat: {m: ['keinem'], f: ['keiner'], n: ['keinem'], pl: ['keinen']},
  },
};

test('tabla completa de artículos', () => {
  for (const [det, kases] of Object.entries(TABLE))
    for (const [kase, genders] of Object.entries(kases))
      for (const [gender, forms] of Object.entries(genders))
        assert.deepEqual(article(det, kase, gender), forms, `${det} ${kase} ${gender}`);
});

test('presente regular', () => {
  assert.deepEqual(present({lemma: 'wohnen'}, 'ich'), ['wohne']);
  assert.deepEqual(present({lemma: 'wohnen'}, 'du'), ['wohnst']);
  assert.deepEqual(present({lemma: 'wohnen'}, 'er'), ['wohnt']);
  assert.deepEqual(present({lemma: 'wohnen'}, 'wir'), ['wohnen']);
  assert.deepEqual(present({lemma: 'wohnen'}, 'ihr'), ['wohnt']);
  assert.deepEqual(present({lemma: 'wohnen'}, 'sie'), ['wohnen']);
  assert.deepEqual(present({lemma: 'wandern'}, 'du'), ['wanderst']);
});

test('e epentética', () => {
  assert.deepEqual(present({lemma: 'arbeiten'}, 'er'), ['arbeitet']);
  assert.deepEqual(present({lemma: 'arbeiten'}, 'du'), ['arbeitest']);
  assert.deepEqual(present({lemma: 'arbeiten'}, 'ihr'), ['arbeitet']);
  assert.deepEqual(present({lemma: 'finden'}, 'du'), ['findest']);
  assert.deepEqual(present({lemma: 'öffnen'}, 'er'), ['öffnet']);
  assert.deepEqual(present({lemma: 'rechnen'}, 'du'), ['rechnest']);
  assert.deepEqual(present({lemma: 'lernen'}, 'er'), ['lernt']);
});

test('raíz en s/ß/z/x pierde la s en du', () => {
  assert.deepEqual(present({lemma: 'heißen'}, 'du'), ['heißt']);
  assert.deepEqual(present({lemma: 'tanzen'}, 'du'), ['tanzt']);
  assert.deepEqual(present({lemma: 'heißen'}, 'er'), ['heißt']);
});

test('irregular se devuelve tal cual', () => {
  const sein = {lemma: 'sein', irregular: {ich: 'bin', du: 'bist', er: 'ist', wir: 'sind', ihr: 'seid', sie: 'sind'}};
  const moechten = {lemma: 'möchten', irregular: {ich: 'möchte', du: 'möchtest', er: 'möchte', wir: 'möchten', ihr: 'möchtet', sie: 'möchten'}};
  assert.deepEqual(present(sein, 'du'), ['bist']);
  assert.deepEqual(present(moechten, 'er'), ['möchte']);
});

test('findArticle', () => {
  assert.ok(findArticle('den').some(c => c.det === 'def' && c.kase === 'akk' && c.gender === 'm'));
  const die = findArticle('die');
  assert.equal(die.length, 4);
  assert.deepEqual(die.map(c => `${c.kase} ${c.gender}`).sort(), ['akk f', 'akk pl', 'nom f', 'nom pl']);
  assert.deepEqual(findArticle('xyz'), []);
});

test('presente de un verbo separable: el prefijo va suelto al final', () => {
  assert.deepEqual(present({lemma: 'aufstehen', prefix: 'auf'}, 'ich'), ['stehe auf']);
  assert.deepEqual(present({lemma: 'anfangen', prefix: 'an', irregular: {du: 'fängst', er: 'fängt'}}, 'er'), ['fängt an']);
  assert.deepEqual(present({lemma: 'anfangen', prefix: 'an', irregular: {du: 'fängst', er: 'fängt'}}, 'ihr'), ['fangt an']);
});

test('imperative: du con y sin -e, e→i sin -e, a→ä sin diéresis, ihr, Sie, separables y sein', () => {
  const v = (lemma, extra) => ({lemma, pos: 'verb', ...extra});
  assert.deepEqual(imperative(v('machen'), 'du'), ['mach', 'mache']);
  assert.deepEqual(imperative(v('warten'), 'du'), ['warte']);
  assert.deepEqual(imperative(v('öffnen'), 'du'), ['öffne']);
  assert.deepEqual(imperative(v('nehmen', {irregular: {du: 'nimmst', er: 'nimmt'}}), 'du'), ['nimm']);
  assert.deepEqual(imperative(v('fahren', {irregular: {du: 'fährst', er: 'fährt'}}), 'du'), ['fahr', 'fahre']);
  assert.deepEqual(imperative(v('fahren', {irregular: {du: 'fährst', er: 'fährt'}}), 'ihr'), ['fahrt']);
  assert.deepEqual(imperative(v('gehen'), 'Sie'), ['gehen']);
  assert.deepEqual(imperative(v('aufmachen', {prefix: 'auf'}), 'ihr'), ['macht auf']);
  assert.deepEqual(['du', 'ihr', 'Sie'].map(p => imperative(v('sein'), p)[0]), ['sei', 'seid', 'seien']);
});

test('Präteritum: sein, haben y modales', () => {
  const all = (praet) => ['ich', 'du', 'er', 'wir', 'ihr', 'sie'].map((p) => praeteritum({praet}, p)[0]);
  assert.deepEqual(all('war'), ['war', 'warst', 'war', 'waren', 'wart', 'waren']);
  assert.deepEqual(all('hatte'), ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten']);
  assert.deepEqual(all('konnte'), ['konnte', 'konntest', 'konnte', 'konnten', 'konntet', 'konnten']);
  assert.deepEqual(praeteritum({lemma: 'gehen'}, 'ich'), []);
});
