import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildInterventionReport } from '../js/core/interventions.js';

const curriculum = {
  tags: {
    'a1.akk.mask': { rule: 'Regla acusativo masculino.' },
    'a1.sein.praesens': { rule: 'Regla de sein.' },
  },
};

test('buildInterventionReport agrupa falsos negativos, desacuerdos y fricción del log en Markdown', () => {
  const reports = [
    { exerciseId: 't1-g1', key: 't1-g1', answer: 'In Madrid wohne ich.', expected: ['Ich wohne in Madrid.'], note: 'Revisión con IA', local: 'unknown', judge: 'correct', at: 100 },
    { exerciseId: 't1-r1', key: 't1-r1#0', answer: 'Sie hat der Schlüssel.', note: 'Revisión con IA', local: 'content', judge: 'grammar', quote: 'der', at: 200 },
  ];
  const log = [
    { t: 'a', item: 't3-g1', tag: 'a1.akk.mask', type: 'gap', ok: false, diag: 'Regla acusativo masculino.', text: 'ein', at: 10 },
    { t: 'a', item: 't3-g2', tag: 'a1.akk.mask', type: 'gap', ok: false, diag: 'Regla acusativo masculino.', text: 'ein', at: 20 },
    { t: 'a', item: 't1-g2', tag: 'a1.sein.praesens', type: 'gap', ok: true, at: 30 },
  ];

  const md = buildInterventionReport({ reports, log, curriculum });
  assert.match(md, /Falsos negativos/);
  assert.match(md, /t1-g1.*In Madrid wohne ich\./);
  assert.match(md, /Desacuerdos de diagnóstico/);
  assert.match(md, /t1-r1#0.*content.*→.*grammar/);
  assert.match(md, /Puntos de fricción/);
  assert.match(md, /a1\.akk\.mask.*2 fallos/);
  assert.match(md, /ein/);
});
