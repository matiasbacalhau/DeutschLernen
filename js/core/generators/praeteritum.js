// Generador de huecos en Präteritum (sein, haben y modales): una instancia por sujeto, como praesens.js.
import { praeteritum } from '../morph.js';
import { SUBJECTS } from './sein-praesens.js';

export function instances(template, lexicon) {
  const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === template.verb);
  if (!word?.praet) return [];
  return SUBJECTS.map((s) => ({
    id: `${template.id}:${s.person}`,
    type: 'gap',
    tag: template.tag_prefix,
    context: template.context,
    text: template.text.replace('{subject}', s.de),
    answers: praeteritum(word, s.person),
    dims: {person: s.person, verb: word.lemma},
    verb: word.lemma,
    tense: 'praet',
    generated: true,
  }));
}
