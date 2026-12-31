// Instancias de una plantilla según su generador (`kind`); sin `kind`, la plantilla es de artículos.
import { adjektiv, steigerung } from './adjektiv.js';
import { instances as articuloCaso } from './articulo-caso.js';
import { instances as imperativ } from './imperativ.js';
import { instances as nebensatz } from './nebensatz.js';
import { instances as partizip } from './partizip.js';
import { instances as praeteritum } from './praeteritum.js';
import { instances as praesens } from './praesens.js';
import { instances as reflexiv } from './reflexiv.js';
import { instances as seinPraesens } from './sein-praesens.js';

export const instancesOf = (template, lexicon) => {
  if (template.kind === 'sein') return seinPraesens(template);
  if (template.kind === 'praesens') return praesens(template, lexicon);
  if (template.kind === 'partizip') return partizip(template, lexicon);
  if (template.kind === 'praet') return praeteritum(template, lexicon);
  if (template.kind === 'nebensatz') return nebensatz(template, lexicon);
  if (template.kind === 'reflexiv') return reflexiv(template, lexicon);
  if (template.kind === 'steigerung') return steigerung(template, lexicon);
  if (template.kind === 'adjektiv') return adjektiv(template, lexicon);
  if (template.kind === 'imperativ') return imperativ(template, lexicon);
  return articuloCaso(template, lexicon);
};
