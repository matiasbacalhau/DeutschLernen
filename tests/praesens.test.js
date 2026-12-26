import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { instancesOf } from '../js/core/generators/index.js';
import { diagnose } from '../js/core/diagnose.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const lexicon = read('lexicon.json');
const tpl = {id: 'tpl-x', kind: 'praesens', verb: 'müssen', tag_prefix: 'a1.modal', context: 'c', text: '{subject} ___ warten.'};

test('praesens: una instancia por sujeto, con la forma del verbo del léxico', () => {
  const all = instancesOf(tpl, lexicon);
  assert.deepEqual(all.map(e => [e.text, e.answers[0]]), [
    ['Ich ___ warten.', 'muss'], ['Du ___ warten.', 'musst'], ['Tom ___ warten.', 'muss'],
    ['Wir ___ warten.', 'müssen'], ['Ihr ___ warten.', 'müsst'], ['Tom und Lea ___ warten.', 'müssen'],
  ]);
  assert.ok(all.every(e => e.type === 'gap' && e.tag === 'a1.modal' && e.generated && e.dims.verb === 'müssen'));
});

test('praesens: un verbo que no está en el léxico no genera nada', () => {
  assert.deepEqual(instancesOf({...tpl, verb: 'fliegen'}, []), []);
});

test('las plantillas de verbos del contenido generan sus seis personas', () => {
  const verbs = read('templates.json').filter(t => t.kind === 'praesens');
  assert.ok(verbs.length >= 12);
  for (const t of verbs) assert.equal(instancesOf(t, lexicon).length, 6, t.id);
});

test('diagnóstico: no revela la forma esperada', () => {
  const [ich] = instancesOf(tpl, lexicon);
  const d = diagnose(ich, 'müssen', {'a1.modal': {rule: 'Regla modal.'}});
  assert.ok(d.rule);
  assert.ok(!/\bmuss\b/.test(d.rule));
});
