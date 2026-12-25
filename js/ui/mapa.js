// Mapa de temas de los niveles con contenido (spec §5.8): estado en texto; los "próximamente" no son enlaces.
import { h } from './dom.js';
import { topicStatus } from '../core/progress.js';

const LABEL = { nuevo: 'neu', 'en-curso': 'aktiv', dominado: 'gemeistert', reforzar: 'wiederholen', proximamente: 'demnächst' };

export default async function mapa(el, { store, content }) {
  const C = await content();
  const [progress, mastery] = await Promise.all([store.get('progress'), store.get('mastery')]);
  const units = Object.values(C.units);
  const levels = C.curriculum.levels.filter(l => units.some(u => u.level === l));
  const rows = level => C.curriculum.topics.filter(t => t.level === level).map(t => {
    const status = topicStatus(t, progress ?? { steps: {} }, mastery ?? { tags: {}, pairs: {} }, C.curriculum, units);
    // La etiqueta visible sale del CSS (::after); aria-label la deja también en el árbol de accesibilidad.
    const props = { class: 'map-topic', 'data-status': status, 'aria-label': `${t.title}, ${LABEL[status]}` };
    return status === 'proximamente'
      ? h('div', props, h('span', {}, t.title))
      : h('a', { ...props, href: `#/tema/${encodeURIComponent(t.id)}` }, h('span', {}, t.title));
  });
  el.append(h('h1', {}, 'Themenkarte'), ...levels.flatMap(l => [h('h2', {}, l), h('div', { class: 'card' }, rows(l))]), h('a', { class: 'button secondary', href: '#/' }, 'Start'));
}
