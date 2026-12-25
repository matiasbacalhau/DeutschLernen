// Generador de huecos de verbos en presente: una instancia por sujeto. El verbo (`template.verb`) sale del léxico y el
// contexto lo nombra entre paréntesis, así la respuesta es única. Mismos sujetos que *sein* (sin *sie*/*Sie* sueltos).
import { present } from '../morph.js';
import { SUBJECTS } from './sein-praesens.js';

export function instances(template, lexicon) {
  const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === template.verb);
  if (!word) return [];
  return SUBJECTS.map((s) => ({
    id: `${template.id}:${s.person}`,
    type: 'gap',
    tag: template.tag_prefix,
    context: template.context,
    text: template.text.replace('{subject}', s.de),
    answers: present(word, s.person),
    dims: {person: s.person, verb: word.lemma},
    verb: word.lemma,
    generated: true,
  }));
}
