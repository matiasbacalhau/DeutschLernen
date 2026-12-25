// Generador de huecos de imperativo: una instancia por destinatario. El nombre dice a quién se le habla (una persona de
// confianza, varias, o alguien de *Sie*) y el contexto nombra el verbo, así la respuesta es única.
import { imperative } from '../morph.js';

const ADDRESSEES = [{de: 'Paul', person: 'du'}, {de: 'Paul und Mia', person: 'ihr'}, {de: 'Frau Sommer', person: 'Sie'}];

export function instances(template, lexicon) {
  const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === template.verb);
  if (!word) return [];
  return ADDRESSEES.map((a) => ({
    id: `${template.id}:${a.person}`,
    type: 'gap',
    tag: template.tag_prefix,
    context: template.context,
    text: template.text.replace('{address}', a.de).replace('___', a.person === 'Sie' ? '___ Sie' : '___'),
    answers: imperative(word, a.person),
    dims: {person: a.person, verb: word.lemma},
    verb: word.lemma,
    mood: 'imperativ',
    generated: true,
  }));
}
