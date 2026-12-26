// Generador de subordinadas (weil, dass, wenn, ob, W-Wort): una instancia por frase de `items`
// ({main, konn, subject, person, verb, rest?, question?}). El contexto muestra la oración suelta y el hueco pide las
// mismas palabras con el verbo conjugado al final. El orden de la oración suelta queda anotado como error, con su regla:
// por eso no lleva `generated` (el resto lo corrige el clasificador, como en un hueco escrito a mano).
import { present } from '../morph.js';

const join = (...parts) => parts.filter(Boolean).join(' ');
const capital = (s) => s.charAt(0).toLocaleUpperCase('de') + s.slice(1);

export function instances(template, lexicon) {
  return template.items.flatMap(({main, konn, subject, person, verb, rest, question}, n) => {
    const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === verb);
    if (!word) return [];
    const [stem, prefix = ''] = present(word, person)[0].split(' '); // separable: *fängt an* → *anfängt*
    const loose = question
      ? `${capital(join(konn === 'ob' ? '' : konn, stem, subject, rest, prefix))}?`
      : `${capital(join(subject, stem, rest, prefix))}.`;
    const errors = [{
      answer: question ? join(stem, subject, rest, prefix) : join(subject, stem, rest, prefix),
      rule: `Ese es el orden de la oración suelta: después de *${konn}*, el verbo conjugado no va ahí.`,
      rule_de: `Nach *${konn}* steht das konjugierte Verb am Ende.`,
    }];
    if (prefix) errors.push({
      answer: join(subject, rest, stem, prefix),
      rule: 'El lugar está bien, pero al final de la subordinada el prefijo no queda suelto.',
      rule_de: 'Im Nebensatz wird das trennbare Verb zusammengeschrieben.',
    });
    return [{
      id: `${template.id}:${n + 1}`,
      type: 'gap',
      tag: template.tag_prefix,
      context: `${template.context} *${loose}*`,
      text: `${main} ${konn} ___${template.end ?? '.'}`,
      answers: [join(subject, rest, prefix + stem)],
      dims: {konn},
      errors,
    }];
  });
}
