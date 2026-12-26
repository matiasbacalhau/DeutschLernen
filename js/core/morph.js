// Morfología mínima: artículos Nom/Akk/Dat, presente, Präteritum (sein, haben y modales) e imperativo.

const ARTICLES = {
  def: {
    nom: {m: ['der'], f: ['die'], n: ['das'], pl: ['die']},
    akk: {m: ['den'], f: ['die'], n: ['das'], pl: ['die']},
    dat: {m: ['dem'], f: ['der'], n: ['dem'], pl: ['den']},
  },
  indef: {
    nom: {m: ['ein'], f: ['eine'], n: ['ein'], pl: []},
    akk: {m: ['einen'], f: ['eine'], n: ['ein'], pl: []},
    dat: {m: ['einem'], f: ['einer'], n: ['einem'], pl: []},
  },
  kein: {
    nom: {m: ['kein'], f: ['keine'], n: ['kein'], pl: ['keine']},
    akk: {m: ['keinen'], f: ['keine'], n: ['kein'], pl: ['keine']},
    dat: {m: ['keinem'], f: ['keiner'], n: ['keinem'], pl: ['keinen']},
  },
};

// Conjunto de formas válidas; [] si no hay (indefinido en plural).
export function article(det, kase, gender) {
  return [...(ARTICLES[det]?.[kase]?.[gender] ?? [])];
}

// Todas las celdas que producen `form`.
export function findArticle(form) {
  const cells = [];
  for (const [det, kases] of Object.entries(ARTICLES))
    for (const [kase, genders] of Object.entries(kases))
      for (const [gender, forms] of Object.entries(genders))
        if (forms.includes(form)) cells.push({det, kase, gender});
  return cells;
}

// Imperativo para du, ihr y Sie (sin el pronombre). Con *du* van las variantes con y sin -e (*mach*, *mache*); los verbos
// e→i(e) toman la vocal del presente y no llevan -e (*nimm*); los de a→ä conservan la del infinitivo (*fahr*).
export function imperative(verb, person) {
  if (verb.prefix) {
    const {prefix, ...base} = verb;
    return imperative({...base, lemma: verb.lemma.slice(prefix.length)}, person).map((f) => `${f} ${prefix}`);
  }
  if (verb.lemma === 'sein') return [{du: 'sei', ihr: 'seid', Sie: 'seien'}[person]];
  if (person === 'Sie') return [verb.lemma];
  if (person === 'ihr') return present(verb, 'ihr');
  const er = verb.irregular?.er;
  if (/e[^aeiouäöü]+en$/.test(verb.lemma) && /i/.test(er ?? '')) return [er.replace(/t$/, '')];
  const stem = verb.lemma.replace(/e?n$/, '');
  return EPENTHESIS.test(stem) ? [stem + 'e'] : [stem, stem + 'e'];
}

const ENDINGS = {ich: 'e', du: 'st', er: 't', wir: 'en', ihr: 't', sie: 'en'};
// Raíz en -t/-d o consonante + m/n (öffnen, rechnen; no lernen ni wohnen).
const EPENTHESIS = /(?:[td]|(?:[^aeiouäöüylrmnh]|ch)[mn])$/;

// `prefix`: verbo separable (*aufstehen*); la forma lleva el prefijo suelto al final (*stehe auf*), e `irregular` va sin él.
export function present(verb, person) {
  if (verb.prefix) {
    const {prefix, ...base} = verb;
    return present({...base, lemma: verb.lemma.slice(prefix.length)}, person).map((f) => `${f} ${prefix}`);
  }
  const irr = verb.irregular?.[person];
  if (irr !== undefined) return Array.isArray(irr) ? [...irr] : [irr];
  const {lemma} = verb;
  if (person === 'wir' || person === 'sie') return [lemma];
  const stem = lemma.replace(/e?n$/, '');
  if (person === 'ich') return [stem + 'e'];
  if (person === 'du' && /[sßzx]$/.test(stem)) return [stem + 't'];
  return [stem + (EPENTHESIS.test(stem) ? 'e' : '') + ENDINGS[person]];
}

// Präteritum de los verbos con `praet` en el léxico (la forma de *ich*: *war*, *hatte*, *konnte*); [] si no lo tiene.
export function praeteritum(verb, person) {
  const {praet} = verb;
  if (!praet) return [];
  const weak = praet.endsWith('e');
  return [praet + {ich: '', er: '', du: 'st', ihr: 't', wir: weak ? 'n' : 'en', sie: weak ? 'n' : 'en'}[person]];
}
