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

test('nebensatz: el verbo va al final, el separable se junta y el orden suelto es un error con su regla', () => {
  const make = (item) => instancesOf({id: 'x', kind: 'nebensatz', tag_prefix: 'a2.nebensatz', context: 'c:', items: [item]}, lexicon)[0];
  const weil = make({main: 'Lea geht,', konn: 'weil', subject: 'ihre Arbeit', person: 'er', verb: 'anfangen', rest: 'um sechs'});
  assert.deepEqual([weil.context, weil.text, weil.answers], ['c: *Ihre Arbeit fängt um sechs an.*', 'Lea geht, weil ___.', ['ihre Arbeit um sechs anfängt']]);
  const wo = make({main: 'Ich weiß nicht,', konn: 'wo', subject: 'Tom', person: 'er', verb: 'wohnen', question: true});
  const ob = make({main: 'Mia fragt,', konn: 'ob', subject: 'Tom', person: 'er', verb: 'haben', rest: 'Zeit', question: true});
  assert.deepEqual([wo.context, ob.context], ['c: *Wo wohnt Tom?*', 'c: *Hat Tom Zeit?*']);
  const ctx = {curriculum: {tags}, lexicon};
  assert.equal(checkWritten('k', ob, 'Tom Zeit hat', ctx).ok, true);
  assert.match(checkWritten('k', ob, 'hat Tom Zeit', ctx).rule, /oración suelta/);
  assert.match(checkWritten('k', weil, 'ihre Arbeit um sechs fängt an', ctx).rule, /prefijo/);
});

test('nebensatz: cada frase del contenido sale, sin repetir id y con su tag en el currículo', () => {
  const tpls = templates.filter(t => t.kind === 'nebensatz');
  assert.equal(tpls.length, 5);
  for (const t of tpls) {
    const all = instancesOf(t, lexicon);
    assert.equal(all.length, t.items.length, t.id);
    assert.ok(tags[t.tag_prefix]?.rule, t.id);
    // Sin nada entre el sujeto y el verbo, los dos órdenes serían iguales y el hueco no practicaría nada.
    for (const e of all) assert.ok(e.errors.every(x => x.answer !== e.answers[0]), e.id);
  }
});

test('subordinadas: el orden y el conector son errores del tema', () => {
  const ctx = {curriculum: {tags}, lexicon};
  const type = (tag, ok, given) => checkWritten('k', {tag, answers: [ok]}, given, ctx).errorType;
  assert.equal(type('a2.nebensatz', 'Tom bleibt hier, weil er müde ist.', 'Tom bleibt hier, weil er ist müde.'), 'grammar-tag');
  assert.equal(type('a2.nebensatz.konn', 'Ich weiß, dass du kommst.', 'Ich weiß, das du kommst.'), 'grammar-tag');
  assert.equal(type('a2.indirekt.ob', 'Ich weiß nicht, ob du kommst.', 'Ich weiß nicht, wenn du kommst.'), 'grammar-tag');
  assert.equal(type('a2.konnektor', 'Es regnet, deshalb bleibt Tom hier.', 'Es regnet, trotzdem bleibt Tom hier.'), 'grammar-tag');
});

test('reflexiv: un pronombre por persona, separable con el prefijo al final, y cada error con su regla', () => {
  const tpls = templates.filter(t => t.kind === 'reflexiv');
  assert.equal(tpls.length, 5);
  for (const t of tpls) assert.equal(instancesOf(t, lexicon).length, 6, t.id);
  const get = (id) => instancesOf(tpls.find(t => t.id === id), lexicon);
  assert.deepEqual(get('tpl-refl-anziehen').map(e => [e.text, e.answers[0]])[0], ['Ich ziehe ___ warm an.', 'mich']);
  assert.deepEqual(get('tpl-refl-waschen').map(e => e.answers[0]), ['mir', 'dir', 'sich', 'uns', 'euch', 'sich']);
  const ctx = {curriculum: {tags}, lexicon};
  assert.match(checkWritten('k', get('tpl-refl-freuen')[0], 'sich', ctx).rule, /sujeto/);
  assert.match(checkWritten('k', get('tpl-refl-waschen')[0], 'mich', ctx).rule, /otro caso/);
  for (const t of tpls) for (const e of instancesOf(t, lexicon)) assert.ok(e.errors.every(x => !e.answers.includes(x.answer)), e.id);
});

test('verbos con preposición: las plantillas nombran el caso que pide el verbo, no el artículo', () => {
  const tpls = templates.filter(t => t.id.startsWith('tpl-vp-'));
  assert.equal(tpls.length, 4);
  for (const t of tpls) assert.ok(instancesOf(t, lexicon).length >= 6, t.id);
  const item = {tag: 'a2.verbpraep.kasus', dims: {gender: 'm', kase: 'akk', det: 'def'}, noun: 'Sessel', verb: 'warten auf'};
  const {rule} = diagnose(item, 'dem', tags, lexicon);
  assert.ok(/warten auf/.test(rule) && /Akkusativ/.test(rule) && !/\bden\b/.test(rule));
});

test('reflexivos y verbos con preposición: pronombre, orden y preposición son errores del tema', () => {
  const ctx = {curriculum: {tags}, lexicon};
  const type = (tag, ok, given) => checkWritten('k', {tag, answers: [ok]}, given, ctx).errorType;
  assert.equal(type('a2.reflexiv', 'Ich muss mich beeilen.', 'Ich muss sich beeilen.'), 'grammar-tag');
  assert.equal(type('a2.reflexiv.position', 'Ich muss mich beeilen.', 'Ich muss beeilen mich.'), 'grammar-tag');
  assert.equal(type('a2.verbpraep', 'Ich warte auf Tom.', 'Ich warte für Tom.'), 'grammar-tag');
  assert.equal(type('a2.verbpraep.frage', 'Worauf wartest du?', 'Wofür wartest du?'), 'grammar-tag');
});

test('steigerung: formas del léxico, con la diéresis exigida y cada error con su regla', () => {
  const [komp, sup] = ['tpl-steig-komp', 'tpl-steig-sup'].map(id => templates.find(t => t.id === id));
  for (const t of [komp, sup]) assert.equal(instancesOf(t, lexicon).length, t.items.length, t.id);
  const get = (t, adj) => instancesOf(t, lexicon).find(e => e.dims.adj === adj);
  assert.deepEqual(['groß', 'gut', 'teuer'].map(a => get(komp, a).answers[0]), ['größer', 'besser', 'teurer']);
  assert.deepEqual(['hoch', 'alt', 'kalt'].map(a => get(sup, a).answers[0]), ['höchsten', 'ältesten', 'kältesten']);
  const ctx = {curriculum: {tags}, lexicon};
  const rule = (e, a) => checkWritten('k', e, a, ctx).rule;
  assert.ok(checkWritten('k', get(komp, 'groß'), 'groesser', ctx).ok);
  assert.match(rule(get(komp, 'groß'), 'großer'), /vocal/);
  assert.match(rule(get(komp, 'gut'), 'guter'), /irregular/);
  assert.match(rule(get(komp, 'laut'), 'mehr laut'), /mehr/);
  assert.match(rule(get(sup, 'alt'), 'älter'), /todas/);
  for (const t of [komp, sup]) for (const e of instancesOf(t, lexicon)) for (const x of e.errors) {
    const r = checkWritten('k', e, x.answer, ctx);
    assert.ok(!r.ok && r.rule === x.rule, `${e.id}: ${x.answer}`);
  }
});

test('adjektiv: terminación según artículo, caso y género, y ningún error coincide con la respuesta', () => {
  const tpls = templates.filter(t => t.kind === 'adjektiv');
  assert.equal(tpls.length, 5);
  const ctx = {curriculum: {tags}, lexicon};
  const all = tpls.flatMap(t => { const es = instancesOf(t, lexicon); assert.equal(es.length, t.items.length, t.id); return es; });
  const answer = id => { const e = all.find(x => x.id === id); return [e.text, e.answers[0]]; };
  assert.deepEqual(answer('tpl-adj-def-akk:Mantel'), ['Ich nehme den ___ Mantel.', 'warmen']);
  assert.deepEqual(answer('tpl-adj-indef-nom:Koffer'), ['Das ist ein ___ Koffer.', 'alter']);
  assert.deepEqual(answer('tpl-adj-indef-akk:Regal'), ['Ich suche ein ___ Regal.', 'hohes']);
  assert.deepEqual(answer('tpl-adj-indef-akk:Vorhang'), ['Ich suche einen ___ Vorhang.', 'dunklen']);
  assert.deepEqual(answer('tpl-adj-indef-dat:Leiter'), ['Tom kommt mit einer ___ Leiter.', 'langen']);
  for (const e of all) for (const x of e.errors) assert.ok(!checkWritten('k', e, x.answer, ctx).ok, `${e.id}: ${x.answer}`);
});

test('comparativo y adjetivos: grado, terminación y als/wie son errores del tema; el artículo, de otro', () => {
  const ctx = {curriculum: {tags}, lexicon};
  const type = (tag, ok, given) => checkWritten('k', {tag, answers: [ok]}, given, ctx).errorType;
  assert.equal(type('a2.komparativ', 'Tom ist größer als Mia.', 'Tom ist großer als Mia.'), 'grammar-tag');
  assert.equal(type('a2.komparativ', 'Das ist besser.', 'Das ist guter.'), 'grammar-tag');
  assert.equal(type('a2.komparativ.als', 'Tom ist größer als Mia.', 'Tom ist größer wie Mia.'), 'grammar-tag');
  assert.equal(type('a2.adjektiv', 'Ich nehme den roten Hut.', 'Ich nehme den rote Hut.'), 'grammar-tag');
  assert.equal(type('a2.adjektiv', 'Ich nehme den roten Hut.', 'Ich nehme der roten Hut.'), 'grammar-other');
  assert.equal(type('a2.adjektiv.indef', 'Das ist ein rundes Bild.', 'Das ist ein runde Bild.'), 'grammar-tag');
});
