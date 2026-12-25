// Diagnóstico de un hueco generado (artículo o verbo en presente). El texto nombra la regla y nunca la forma esperada.
import { findArticle, imperative, praeteritum, present } from './morph.js';
import { SEIN } from './generators/sein-praesens.js';

const PERSON_NAME = {ich: '*ich*', du: '*du*', er: '*er*, *sie* (ella) y *es*', wir: '*wir*', ihr: '*ihr*', sie: '*sie* (ellos) y *Sie*'};
const PERSONS = Object.keys(PERSON_NAME);

// *sein* y verbos de nivel 3: si escribió la forma de otra persona, nombra esa persona (lo que escribió), no la forma que va.
function diagnoseVerb(item, answer, tags, lexicon = []) {
  const given = String(answer).trim().toLowerCase();
  const word = item.word ?? lexicon.find(w => w.pos === 'verb' && w.lemma === item.verb);
  const past = item.tense === 'praet';
  const presentOf = p => (word && word.lemma !== 'sein' ? present(word, p).map(f => f.toLowerCase()) : [SEIN[p]]);
  const formsOf = p => (past ? praeteritum(word ?? {}, p) : presentOf(p));
  if (past && PERSONS.some(p => presentOf(p).includes(given)))
    return {rule: 'Esa forma está en presente, y la frase cuenta algo que ya pasó.', rule_de: 'Das ist Präsens: Der Satz steht in der Vergangenheit.', prereq: null};
  const persons = PERSONS.filter(p => formsOf(p).includes(given));
  if (!persons.length) {
    return {
      rule: tags[item.tag]?.rule ?? 'Repasá la regla de este tema.',
      rule_de: tags[item.tag]?.rule_de ?? 'Wiederhole die grammatische Regel für dieses Thema.',
      prereq: null,
    };
  }
  const names = persons.map(p => PERSON_NAME[p]);
  return {
    rule: `Esa forma es la de ${names.join(', ')}: fijate quién es el sujeto.`,
    rule_de: 'Überprüfe das Subjekt: Die Verbendung muss zum Subjekt passen.',
    prereq: null,
  };
}

const ADDRESS_NAME = {du: 'una persona de confianza', ihr: 'varias personas de confianza', Sie: 'alguien de *Sie*'};

// Imperativo: dice a quién le habla la forma escrita, o que quedó en presente.
function diagnoseImperative(item, answer, tags, lexicon) {
  const given = String(answer).trim().toLowerCase();
  const word = lexicon.find(w => w.pos === 'verb' && w.lemma === item.verb);
  const {rule, rule_de} = tags[item.tag] ?? {};
  const other = word && Object.keys(ADDRESS_NAME).find(p => p !== item.dims.person && imperative(word, p).includes(given));
  if (other) return {rule: `Así se le habla a ${ADDRESS_NAME[other]}: fijate a quién va el pedido.`, rule_de: 'Achte darauf, wen du ansprichst.', prereq: null};
  if (word && present(word, 'du').includes(given)) {
    return {rule: 'Esa forma es la del presente con *du*: en el imperativo pierde la terminación.', rule_de: 'Das ist Präsens: Im Imperativ fällt die Endung weg.', prereq: null};
  }
  return {rule: rule ?? 'Repasá la regla de este tema.', rule_de: rule_de ?? 'Wiederhole die grammatische Regel für dieses Thema.', prereq: null};
}

const GENDER_NAME = {m: 'masculino', f: 'femenino', n: 'neutro', pl: 'plural'};
const TAG_SUFFIX = {m: 'mask', f: 'fem', n: 'neut', pl: 'plural'};
const KASE_NAME = {nom: 'Nominativ (sujeto)', akk: 'Akkusativ (objeto directo)', dat: 'Dativ'};

// item: {tag, dims: {gender, kase, det}, noun, verb}; tags: curriculum.tags (para la regla del tag).
export function diagnose(item, answer, tags = {}, lexicon = []) {
  if (item.mood === 'imperativ') return diagnoseImperative(item, answer, tags, lexicon);
  if (item.mood === 'partizip') {
    return {
      rule: String(answer).trim().toLowerCase() === item.verb
        ? 'Ese es el infinitivo: con *haben* o *sein*, el pasado pide el participio.' : tags[item.tag]?.rule ?? 'Repasá la regla de este tema.',
      rule_de: tags[item.tag]?.rule_de ?? 'Wiederhole die grammatische Regel für dieses Thema.',
      prereq: null,
    };
  }
  if (item.dims?.person) return diagnoseVerb(item, answer, tags, lexicon);
  const {gender, kase, det} = item.dims;
  const all = findArticle(String(answer).trim().toLowerCase()).filter(c => c.det === det);
  // Fuera del Dativ, *der* con un femenino es un error de género (A1), no un Dativ: esas celdas solo cuentan si no hay otra.
  const known = kase === 'dat' ? all : all.filter(c => c.kase !== 'dat');
  const cells = known.length ? known : all;
  const otherCase = cells.some(c => c.gender === gender && c.kase !== kase);
  // Wechselpräpositionen: la preposición admite los dos casos; decide la pregunta.
  if (otherCase && item.tag.startsWith('a2.wechsel.'))
    return {
      rule: kase === 'dat' ? 'Nada cambia de lugar: la frase contesta *Wo?*, y esa forma no es de ese caso.' : 'Algo cambia de lugar: la frase contesta *Wohin?*, y esa forma no es de ese caso.',
      rule_de: kase === 'dat' ? '*Wo?* verlangt den Dativ.' : '*Wohin?* verlangt den Akkusativ.',
      prereq: null,
    };
  if (otherCase)
    return {
      rule: `*${item.verb ?? 'Este verbo'}* pide ${KASE_NAME[kase]}.`,
      rule_de: `${item.verb ? `*${item.verb}*` : 'Dieses Verb'} verlangt ${{nom: 'Nominativ', akk: 'Akkusativ', dat: 'Dativ'}[kase]}.`,
      prereq: null,
    };
  const wrong = cells.find(c => c.kase === kase && c.gender !== gender);
  if (wrong) {
    const what = wrong.gender === 'pl' ? 'plural: revisá el número' : `${GENDER_NAME[wrong.gender]}: revisá el género`;
    const whatDe = wrong.gender === 'pl'
      ? `Achte auf den Numerus: *${item.noun}* steht nicht im Plural.`
      : `Achte auf das Geschlecht: *${item.noun}* hat ein anderes grammatisches Geschlecht.`;
    return {
      rule: `*${item.noun}* no es ${what}.`,
      rule_de: whatDe,
      prereq: `a1.nom.${TAG_SUFFIX[gender]}`,
    };
  }
  return {
    rule: tags[item.tag]?.rule ?? 'Repasá la regla de este tema.',
    rule_de: tags[item.tag]?.rule_de ?? 'Wiederhole die grammatische Regel für dieses Thema.',
    prereq: null,
  };
}
