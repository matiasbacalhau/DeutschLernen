import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { instancesOf } from '../js/core/generators/index.js';
import { diagnose } from '../js/core/diagnose.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const lexicon = read('lexicon.json');
const {tags} = read('curriculum.json');
const tpl = {id: 'tpl-x', kind: 'imperativ', verb: 'nehmen', tag_prefix: 'a1.imperativ', context: 'c', text: '{address}, ___ Kuchen!'};

test('imperativ: una instancia por destinatario; con Sie el pronombre queda a la vista', () => {
  assert.deepEqual(instancesOf(tpl, lexicon).map(e => [e.text, e.answers]), [
    ['Paul, ___ Kuchen!', ['nimm']],
    ['Paul und Mia, ___ Kuchen!', ['nehmt']],
    ['Frau Sommer, ___ Sie Kuchen!', ['nehmen']],
  ]);
  assert.deepEqual(instancesOf(tpl, []), []);
});

test('las plantillas de imperativo del contenido generan sus tres destinatarios', () => {
  const all = read('templates.json').filter(t => t.kind === 'imperativ');
  assert.ok(all.length >= 6);
  for (const t of all) assert.equal(instancesOf(t, lexicon).length, 3, t.id);
});

test('diagnóstico del imperativo: nombra a quién le habla o el presente, sin revelar la forma', () => {
  const [du, ihr] = instancesOf(tpl, lexicon);
  assert.match(diagnose(du, 'nehmt', tags, lexicon).rule, /varias personas/);
  assert.match(diagnose(ihr, 'nimm', tags, lexicon).rule, /una persona/);
  assert.match(diagnose(du, 'nimmst', tags, lexicon).rule, /presente/);
  assert.equal(diagnose(du, 'nehm', tags, lexicon).rule, tags['a1.imperativ'].rule);
  for (const wrong of ['nehmt', 'nimmst', 'nehm']) assert.doesNotMatch(diagnose(du, wrong, tags, lexicon).rule, /nimm\b/);
});
