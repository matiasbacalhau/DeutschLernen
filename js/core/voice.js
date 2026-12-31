// Nombre del audio pregrabado de una frase (audio/<id>.m4a). Puro: lo usan la app y tools/audio_texts.mjs.

// Las mayúsculas, los signos y los espacios no cambian cómo suena: "wo ist die Dusche" usa el audio de "Wo ist die Dusche?".
const spoken = (text) => (String(text).normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');

// Hash de 53 bits (cyrb53) en base 36. Es síncrono: en iOS el audio tiene que arrancar dentro del toque.
export function audioId(text) {
  const s = spoken(text);
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
