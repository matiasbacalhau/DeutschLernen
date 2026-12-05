// Generador del Informe de Intervenciones Didácticas (Markdown): convierte devoluciones, apelaciones y fallos del log
// en insumos accionables para ampliar respuestas válidas, afinar classify.js y diseñar nuevas intervenciones.

function groupCounts(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const k = keyFn(item);
    if (!k) continue;
    const list = map.get(k) ?? [];
    list.push(item);
    map.set(k, list);
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
}

/**
 * Construye el informe en Markdown a partir de `reports`, `log` y `curriculum`.
 */
export function buildInterventionReport({ reports = [], log = [], curriculum = { tags: {} } } = {}) {
  const lines = ['# Informe de Intervenciones Didácticas', ''];

  // 1. Falsos negativos: respuestas válidas rechazadas localmente y aprobadas por el juez IA
  const falseNegs = reports.filter(r => r.judge === 'correct');
  lines.push(`## 1. Falsos negativos (${falseNegs.length})`, '');
  if (!falseNegs.length) {
    lines.push('Sin falsos negativos registrados todavía.', '');
  } else {
    lines.push('Respuestas que conviene evaluar para agregar a `answers:` en `content-src/`:', '');
    for (const r of falseNegs) {
      const exp = Array.isArray(r.expected) && r.expected.length ? ` (esperadas: ${r.expected.join(' / ')})` : '';
      lines.push(`- **${r.exerciseId}** (\`${r.key ?? r.exerciseId}\`): «${r.answer}»${exp}`);
    }
    lines.push('');
  }

  // 2. Desacuerdos de diagnóstico: el clasificador local dijo A y el juez IA dijo B
  const disagreements = reports.filter(r => r.judge && r.judge !== 'correct' && r.local && r.local !== r.judge);
  lines.push(`## 2. Desacuerdos de diagnóstico (${disagreements.length})`, '');
  if (!disagreements.length) {
    lines.push('Sin desacuerdos registrados entre el clasificador local y el juez IA.', '');
  } else {
    lines.push('Casos para ajustar `js/core/classify.js` o `diagnose.js`:', '');
    for (const r of disagreements) {
      const q = r.quote ? ` · cita: «${r.quote}»` : '';
      lines.push(`- **${r.key ?? r.exerciseId}**: local \`${r.local}\` → juez \`${r.judge}\` en «${r.answer}»${q}`);
    }
    lines.push('');
  }

  // 3. Puntos de fricción del alumno (agregado del log)
  const misses = log.filter(e => e.t === 'a' && !e.ok && e.tag);
  const byTag = groupCounts(misses, e => e.tag).slice(0, 10);
  lines.push(`## 3. Puntos de fricción en el log (${misses.length} fallos)`, '');
  if (!byTag.length) {
    lines.push('Sin fallos registrados en el log todavía.', '');
  } else {
    lines.push('Tags con mayor cantidad de fallos para priorizar nuevas fichas, ejemplos o ejercicios:', '');
    for (const [tag, entries] of byTag) {
      const samples = [...new Set(entries.map(e => e.text).filter(Boolean))].slice(0, 4);
      const rule = curriculum.tags?.[tag]?.rule;
      const sampleStr = samples.length ? ` · ejemplos escritos: ${samples.map(s => `«${s}»`).join(', ')}` : '';
      const ruleStr = rule ? ` — ${rule}` : '';
      lines.push(`- **${tag}** (${entries.length} fallos)${sampleStr}${ruleStr}`);
    }
    lines.push('');
  }

  // 4. Reportes manuales (⚑)
  const manual = reports.filter(r => !r.judge);
  if (manual.length) {
    lines.push(`## 4. Reportes manuales ⚑ (${manual.length})`, '');
    for (const r of manual) {
      const note = r.note ? ` · nota: ${r.note}` : '';
      lines.push(`- **${r.exerciseId}**: «${typeof r.answer === 'string' ? r.answer : JSON.stringify(r.answer)}»${note}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
