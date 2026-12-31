// Generadores de adjetivos. El adjetivo queda a la vista entre paréntesis y cada forma equivocada previsible lleva su regla,
// así que no llevan `generated`.
import { article } from '../morph.js';

const GENDER = {der: 'm', die: 'f', das: 'n'};
const find = (lexicon, lemma, pos) => lexicon.find((w) => w.lemma === lemma && w.pos === pos);

const POSITIV = {
  rule: 'Esa es la forma base, la de *so … wie*: acá uno le gana a otro.',
  rule_de: 'Das ist die Grundform.',
};
const VOKAL = {rule: 'La terminación está bien, pero este adjetivo corto cambia también la vocal.', rule_de: 'Hier ändert sich auch der Vokal.'};
const MEHR = {rule: 'El alemán no compara con *mehr* delante del adjetivo, como el español con *más*: cambia el adjetivo mismo.', rule_de: 'Das Adjektiv selbst ändert sich, nicht mit *mehr*.'};
const UNREGEL = {rule: 'Este es irregular: cambia toda la palabra, como *bueno* y *mejor*.', rule_de: 'Diese Form ist unregelmäßig.'};

// Comparativo y superlativo: una instancia por frase de `items` ({adj, text, sup?}). Las formas salen del léxico.
export function steigerung(template, lexicon) {
  return template.items.flatMap(({adj, text, sup}) => {
    const w = find(lexicon, adj, 'adj');
    if (!w?.komparativ) return [];
    const right = sup ? `${w.superlativ}n` : w.komparativ;
    const plain = right.replace(/[äöü]/g, (c) => ({ä: 'a', ö: 'o', ü: 'u'})[c]);
    const candidates = [
      [w.lemma, sup ? {rule: 'Esa es la forma base: después de *am*, entre todos, va el grado más alto.', rule_de: 'Nach *am* steht der Superlativ.'} : POSITIV],
      [`mehr ${w.lemma}`, MEHR],
      ...(plain !== right && !/[äöü]/.test(w.lemma) ? [[plain, VOKAL]] : []),
      ...(w.unregel ? [[sup ? `${w.lemma}sten` : `${w.lemma}er`, UNREGEL]] : []),
      sup ? [w.komparativ, {rule: 'Esa forma compara dos cosas; acá se compara con todas.', rule_de: 'Das ist der Komparativ: Hier vergleichst du mit allen.'}]
        : [`${w.superlativ}n`, {rule: 'Esa forma es la del que les gana a todos; acá se comparan dos.', rule_de: 'Das ist der Superlativ: Hier vergleichst du nur zwei.'}],
      ...(sup ? [[w.superlativ, {rule: 'La forma casi está: detrás de *am* le falta la última letra.', rule_de: 'Nach *am* fehlt noch ein Buchstabe.'}]] : []),
    ];
    return [{
      id: `${template.id}:${adj}`, type: 'gap', tag: template.tag_prefix, context: `${template.context} (*${adj}*)`, text,
      answers: [right], dims: {adj},
      errors: candidates.filter(([a]) => a !== right).map(([answer, r]) => ({answer, ...r})),
    }];
  });
}

const DEF = {nom: {m: 'e', f: 'e', n: 'e'}, akk: {m: 'en', f: 'e', n: 'e'}, dat: {m: 'en', f: 'en', n: 'en'}};
const INDEF = {nom: {m: 'er', f: 'e', n: 'es'}, akk: {m: 'en', f: 'e', n: 'es'}, dat: {m: 'en', f: 'en', n: 'en'}};
const GENDER_NAME = {m: 'masculino', f: 'femenino', n: 'neutro'};

function endingRule({det, kase, gender, given, noun}) {
  if (!given) return {rule: 'Delante del sustantivo, el adjetivo no va sin terminación.', rule_de: 'Vor dem Nomen braucht das Adjektiv eine Endung.'};
  if (kase === 'dat') return {rule: 'En Dativ, detrás de un artículo hay una sola terminación para los tres géneros, y no es esa.', rule_de: 'Im Dativ gibt es nach Artikel nur eine Endung.'};
  if (kase === 'akk' && gender === 'm') return {rule: `*${noun}* es masculino y acá es el objeto directo: con el artículo cambia también el adjetivo.`, rule_de: 'Akkusativ maskulin: Artikel und Adjektiv ändern sich.'};
  if (det === 'def' || gender === 'f') return {rule: 'El artículo ya muestra el género y el caso: el adjetivo lleva la terminación más corta.', rule_de: 'Der Artikel zeigt schon Genus und Kasus.'};
  return {rule: `*${noun}* es ${GENDER_NAME[gender]} y *ein* no lo muestra: lo tiene que mostrar el adjetivo, con la letra final de su artículo definido.`, rule_de: '*ein* zeigt das Genus nicht: Das Adjektiv muss es zeigen.'};
}

// Adjetivo tras artículo: una instancia por par de `items` ({noun, adj}); `det` y `kase` son de la plantilla.
export function adjektiv(template, lexicon) {
  const {det, kase} = template;
  return template.items.flatMap(({noun, adj}) => {
    const n = find(lexicon, noun, 'noun');
    const w = find(lexicon, adj, 'adj');
    if (!n || !w) return [];
    const gender = GENDER[n.article];
    const stem = w.stem ?? w.lemma;
    const right = (det === 'def' ? DEF : INDEF)[kase][gender];
    return [{
      id: `${template.id}:${noun}`, type: 'gap', tag: template.tag_prefix, context: `${template.context} (*${adj}*)`,
      text: template.text.replace('{art}', article(det, kase, gender)[0]).replace('{noun}', noun),
      answers: [stem + right], dims: {gender, kase, det},
      errors: ['', 'e', 'en', 'er', 'es', 'em'].filter((e) => e !== right)
        .map((e) => ({answer: e ? stem + e : w.lemma, ...endingRule({det, kase, gender, given: e, noun})})),
    }];
  });
}
