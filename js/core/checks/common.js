// Piezas compartidas por los checks: armado del Result y evaluación de respuestas escritas.
import { matchAnswer, wrongWords } from '../normalize.js';
import { classifyMiss, vowelVerb } from '../classify.js';
import { diagnose } from '../diagnose.js';

export const tagInfo = (ctx, tag) => ctx.curriculum.tags[tag] ?? {};
export const matchOpts = (ctx, info) => ({orthographic: !!info.orthographic, ...(info.umlaut && {strict: vowelVerb(ctx.lexicon ?? [])})});

export function result(key, tag, ok, {rule = null, rule_de = null, notice = null, prereq = null, ...extra} = {}) {
  return {key, tag, ok, rule: ok ? null : rule, rule_de: ok ? null : rule_de, notice, prereq, review: false, ...extra};
}

// Los tipos multi-ítem siempre usan `id#n`, aun con un solo ítem.
export const keyFor = (ex, n) => `${ex.id}#${n}`;

export const EVALUATED_OK = 'Lo que practica este ejercicio está bien: el error está en lo subrayado, que es de otro tema.';
export const EVALUATED_OK_DE = 'Das Thema dieser Übung ist richtig: Der Fehler liegt im unterstrichenen Teil.';

// Devolución de cada tipo de error que no es de gramática (classify.js). Nombran el tipo, nunca la respuesta (regla 3).
export const TYPED = {
  spelling: {
    rule: 'Hay una palabra mal escrita: revisá lo subrayado.',
    rule_de: 'Ein Wort ist falsch geschrieben: Prüfe den unterstrichenen Teil.',
  },
  accent: {
    rule: 'Con esa diéresis (o sin ella) cambia la palabra: revisá lo subrayado.',
    rule_de: 'Mit oder ohne Umlaut ändert sich das Wort: Prüfe den unterstrichenen Teil.',
  },
  content: {
    rule: 'La gramática está bien, pero lo subrayado no corresponde con lo que se pide.',
    rule_de: 'Die Grammatik stimmt, aber der unterstrichene Teil passt nicht zur Aufgabe.',
  },
  reading: {
    rule: 'La gramática está bien, pero la respuesta no coincide con lo que dice el texto: volvé a leerlo.',
    rule_de: 'Die Grammatik stimmt, aber die Antwort passt nicht zum Text: Lies noch einmal.',
  },
  unknown: {
    rule: 'Tu respuesta no coincide con lo esperado: revisá lo subrayado.',
    rule_de: 'Deine Antwort passt nicht zur Vorgabe: Prüfe den unterstrichenen Teil.',
  },
};

// La devolución de un tipo de error: la regla del tema solo para un error del tema (y esos son los únicos que bajan el
// mastery del tag y muestran su ejemplo; ver mastery.js y runner.exampleFor).
export function feedbackFor(type, info, {reading = false} = {}) {
  if (type === 'grammar-tag') return {rule: info.rule, rule_de: info.rule_de};
  if (type === 'grammar-other') return {rule: EVALUATED_OK, rule_de: EVALUATED_OK_DE};
  return TYPED[type === 'content' && reading ? 'reading' : type] ?? TYPED.unknown;
}

// item: ejercicio o hueco con {tag, answers, errors?, dims?, generated?}; opts.reading: pregunta de lectura.
// Cascada: 1) respuesta aceptada, 2) error anotado o diagnóstico, 3) clasificador local del tipo de error.
export function checkWritten(key, item, answer, ctx, {reading = false} = {}) {
  const info = tagInfo(ctx, item.tag);
  const opts = matchOpts(ctx, info);
  const m = matchAnswer(answer, item.answers, opts);
  if (m.ok) return result(key, item.tag, true, {notice: m.notice});
  if (item.generated) {
    const d = diagnose(item, answer, ctx.curriculum.tags, ctx.lexicon);
    return result(key, item.tag, false, {...d, given: String(answer)});
  }
  const hit = (item.errors ?? []).find((e) => matchAnswer(answer, [e.answer], opts).ok);
  // En una frase, además de la regla, las palabras que difieren: así se ve también un segundo error.
  if (hit) {
    const wrong = wrongWords(String(answer), item.answers, opts);
    return result(key, item.tag, false, {rule: hit.rule, rule_de: hit.rule_de ?? info.rule_de, given: String(answer), ...(wrong.length ? {wrong} : {})});
  }
  const cls = classifyMiss(String(answer), item.answers, {tag: item.tag, reading, lexicon: ctx.lexicon ?? []});
  const type = info.umlaut && cls.type === 'accent' ? 'grammar-tag' : cls.type;
  const wrong = cls.wrong.length ? cls.wrong : wrongWords(String(answer), item.answers, opts);
  // `given`: el texto tal como llegó, para el registro local (así se puede ver por qué una respuesta no se aceptó).
  return result(key, item.tag, false, {
    ...feedbackFor(type, info, {reading}),
    errorType: type,
    given: String(answer),
    ...(wrong.length ? {wrong} : {}),
  });
}

// options: [{text, correct?, rule?}]; answer: índice elegido.
export function checkOption(key, tag, options, answer, ctx) {
  const opt = options[answer];
  if (opt?.correct) return result(key, tag, true);
  return result(key, tag, false, {
    rule: opt?.rule ?? tagInfo(ctx, tag).rule,
    rule_de: opt?.rule_de ?? tagInfo(ctx, tag).rule_de,
    ...(opt?.content ? {errorType: 'content'} : {}),
  });
}
