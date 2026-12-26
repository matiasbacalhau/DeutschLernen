// Generador de pronombres reflexivos: una instancia por sujeto. El verbo ya viene conjugado ({verb}, y {prefix} si es
// separable) y el hueco pide el pronombre; `kase: dat` para *sich die Hände waschen*. Cada pronombre equivocado queda
// anotado con su regla (de quién es, o que es del otro caso), así que no lleva `generated`.
import { present } from '../morph.js';
import { SUBJECTS } from './sein-praesens.js';

const FORMS = {
  akk: {ich: 'mich', du: 'dich', er: 'sich', wir: 'uns', ihr: 'euch', sie: 'sich'},
  dat: {ich: 'mir', du: 'dir', er: 'sich', wir: 'uns', ihr: 'euch', sie: 'sich'},
};
const OWNER = {ich: '*ich*', du: '*du*', er: '*er*, *sie*, *es* y *Sie*', wir: '*wir*', ihr: '*ihr*'};

export function instances(template, lexicon) {
  const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === template.verb);
  if (!word) return [];
  const kase = template.kase ?? 'akk';
  const other = kase === 'akk' ? 'dat' : 'akk';
  return SUBJECTS.map(({de, person}) => {
    const [verb, prefix = ''] = present(word, person)[0].split(' ');
    const right = FORMS[kase][person];
    const errors = Object.keys(OWNER).filter((p) => FORMS[kase][p] !== right).map((p) => ({
      answer: FORMS[kase][p],
      rule: `Ese pronombre es el de ${OWNER[p]}: fijate quién es el sujeto.`,
      rule_de: 'Das Reflexivpronomen muss zum Subjekt passen.',
    }));
    if (FORMS[other][person] !== right) errors.push({
      answer: FORMS[other][person],
      rule: kase === 'akk' ? 'La persona está bien, pero esa forma es la del Dativ, y acá no hay otro objeto.'
        : 'La persona está bien, pero ya hay un objeto en Akkusativ: el pronombre va en el otro caso.',
      rule_de: kase === 'akk' ? 'Ohne ein zweites Objekt steht das Reflexivpronomen im Akkusativ.' : 'Mit einem Akkusativobjekt steht das Reflexivpronomen im Dativ.',
    });
    return {
      id: `${template.id}:${person}`,
      type: 'gap',
      tag: template.tag_prefix,
      context: template.context,
      text: template.text.replace('{subject}', de).replace('{verb}', verb).replace('{prefix}', prefix),
      answers: [right],
      dims: {person, verb: word.lemma},
      errors,
    };
  });
}
