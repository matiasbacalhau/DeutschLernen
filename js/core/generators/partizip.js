// Generador de huecos de participio: una instancia por frase de `items` ({verb, text, tag?}). El participio sale del léxico
// (`partizip`) y el infinitivo queda a la vista entre paréntesis.
export function instances(template, lexicon) {
  return template.items.flatMap(({verb, text, tag}) => {
    const word = lexicon.find((w) => w.pos === 'verb' && w.lemma === verb);
    if (!word?.partizip) return [];
    return [{
      id: `${template.id}:${verb}`,
      type: 'gap',
      tag: tag ?? template.tag_prefix,
      context: `${template.context} (Verb: *${verb}*)`,
      text,
      answers: [word.partizip],
      dims: {verb},
      verb,
      mood: 'partizip',
      generated: true,
    }];
  });
}
