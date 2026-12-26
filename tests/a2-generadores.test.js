// Plantillas de A2: participios, Präteritum y artículos en Dativ, con el contenido real, y su diagnóstico.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { instancesOf } from '../js/core/generators/index.js';
import { diagnose } from '../js/core/diagnose.js';
import { checkWritten } from '../js/core/checks/common.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const lexicon = read('lexicon.json');
const {tags} = read('curriculum.json');
const templates = read('templates.json');

test('partizip: cada frase del contenido sale con el participio del léxico', () => {
  const [tpl] = templates.filter(t => t.kind === 'partizip');
  const all = instancesOf(tpl, lexicon);
  assert.equal(all.length, tpl.items.length);
  assert.ok(all.every(e => e.answers[0] && e.context.includes(`*${e.verb}*`) && tags[e.tag]));
  const d = diagnose(all[0], all[0].verb, tags, lexicon);
  assert.match(d.rule, /infinitivo/);
  assert.ok(!d.rule.includes(all[0].answers[0]));
});

test('praet: seis personas por plantilla; escribir el presente se nombra', () => {
  const tpls = templates.filter(t => t.kind === 'praet');
  assert.ok(tpls.length >= 6);
  for (const t of tpls) assert.equal(instancesOf(t, lexicon).length, 6, t.id);
  const [ich] = instancesOf({id: 'x', kind: 'praet', verb: 'sein', tag_prefix: 'a2.praet', context: 'c', text: '{subject} ___ hier.'}, lexicon);
  assert.deepEqual(ich.answers, ['war']);
  assert.match(diagnose(ich, 'bin', tags, lexicon).rule, /presente/);
  assert.ok(!/\bwar\b/.test(diagnose(ich, 'warst', tags, lexicon).rule));
});

test('Dativ: las plantillas generan y el diagnóstico distingue caso y género', () => {
  const tpls = templates.filter(t => t.id.startsWith('tpl-dat-'));
  assert.equal(tpls.length, 3);
  for (const t of tpls) assert.ok(instancesOf(t, lexicon).length >= 4, t.id);
  const item = {tag: 'a2.dativ.mask', dims: {gender: 'm', kase: 'dat', det: 'def'}, noun: 'Tisch', verb: 'mit'};
  assert.match(diagnose(item, 'den', tags, lexicon).rule, /Dativ/);
  assert.ok(!/\bdem\b/.test(diagnose(item, 'den', tags, lexicon).rule));
});

test('fuera del Dativ, *der* con un femenino sigue siendo un error de género', () => {
  const item = {tag: 'a1.akk.fem', dims: {gender: 'f', kase: 'akk', det: 'def'}, noun: 'Lampe', verb: 'kaufen'};
  assert.ok(!/pide/.test(diagnose(item, 'der', tags, lexicon).rule));
});

test('konnte y könnte no son un simple olvido de diéresis', () => {
  const q = {tag: 'a2.praet.modal', answers: ['Ich konnte nicht kommen.']};
  const r = checkWritten('k', q, 'Ich könnte nicht kommen.', {curriculum: {tags}, lexicon});
  assert.deepEqual([r.ok, r.errorType], [false, 'grammar-tag']);
});

test('Wechselpräpositionen: el tag es fijo y el diagnóstico nombra la pregunta, no la preposición', () => {
  const tpls = templates.filter(t => /^tpl-(wo|wohin)-/.test(t.id));
  assert.equal(tpls.length, 4);
  for (const t of tpls) {
    const all = instancesOf(t, lexicon);
    assert.ok(all.length >= 8 && all.every(e => e.tag === t.tag && tags[e.tag]), t.id);
  }
  const wo = {tag: 'a2.wechsel.wo', dims: {gender: 'm', kase: 'dat', det: 'def'}, noun: 'Sessel', verb: 'hinter'};
  const wohin = {...wo, tag: 'a2.wechsel.wohin', dims: {...wo.dims, kase: 'akk'}};
  assert.match(diagnose(wo, 'den', tags, lexicon).rule, /\*Wo\?\*/);
  assert.match(diagnose(wohin, 'dem', tags, lexicon).rule, /\*Wohin\?\*/);
  assert.match(diagnose(wo, 'der', tags, lexicon).rule, /\*Wo\?\*|género/);
});

test('ans / am es un error del tema en Wechselpräpositionen', () => {
  const q = {tag: 'a2.wechsel.wohin', answers: ['Wir fahren ans Meer.']};
  assert.equal(checkWritten('k', q, 'Wir fahren am Meer.', {curriculum: {tags}, lexicon}).errorType, 'grammar-tag');
});
