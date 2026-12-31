// Voz alemana: el audio pregrabado de la frase si existe (audio/, voz de Thorsten) y, si no, la voz del sistema
// (speechSynthesis). En iOS solo suena después de un toque del usuario.
import { audioId } from '../core/voice.js';

const CACHE = 'audio-1'; // el mismo nombre que AUDIO en sw.js
const urlOf = id => `audio/${id}.m4a`;

const recorded = new Set(); // ids con audio pregrabado
const saved = new Set(); // ids ya guardados para usar sin conexión
let saving = false;
let player;
let turn = 0;
let interrupt = () => {};

export const supported = () => 'speechSynthesis' in window;

// Las voces cargan de forma asíncrona: se espera "voiceschanged" o un timeout.
export function germanVoices(timeout = 2000) {
  const pick = () => speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('de'));
  return new Promise(resolve => {
    if (pick().length) return resolve(pick());
    const done = () => resolve(pick());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, timeout);
  });
}

// `index`: data/audio.json ({unidad: [ids], palabras: [ids]}). Habilita los audios y baja de fondo los de `unitId` y
// los de las palabras (el glosario y las tarjetas mezclan las de todas las unidades) para usarlos sin conexión.
export async function useRecordings(index, unitId) {
  Object.values(index).flat().forEach(id => recorded.add(id));
  if (!('caches' in window) || saving) return;
  saving = true;
  try {
    const cache = await caches.open(CACHE);
    for (const { url } of await cache.keys()) saved.add(url.match(/([^/]+)\.m4a$/)?.[1]);
    const pending = [...(index[unitId] ?? []), ...(index.palabras ?? [])].filter(id => !saved.has(id));
    const worker = async () => {
      for (let id = pending.shift(); id; id = pending.shift()) {
        await cache.add(urlOf(id));
        saved.add(id);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  } catch {
    // Sin red o sin espacio: lo que falta se baja la próxima vez que se abra un grupo.
  } finally {
    saving = false;
  }
}

function playRecording(id, rate) {
  player ??= new Audio();
  player.src = urlOf(id);
  player.defaultPlaybackRate = rate;
  player.playbackRate = rate;
  return new Promise((resolve, reject) => {
    player.onended = resolve;
    player.onerror = () => reject(new Error('audio'));
    player.play().catch(reject);
  });
}

function speakSystem(text, { rate, voice }) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE';
  u.rate = rate;
  if (voice) u.voice = voice;
  return new Promise((resolve, reject) => {
    u.onend = resolve;
    u.onerror = e => reject(new Error(e.error));
    speechSynthesis.speak(u);
  });
}

// Con `voice` (la pantalla de pruebas) lee siempre el sistema. Rechaza si otra frase la interrumpe.
export function speak(text, { rate = 1, voice } = {}) {
  const mine = ++turn;
  interrupt();
  player?.pause();
  // En Safari, cancel() justo antes de speak() puede hacer fallar la frase nueva.
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  const interrupted = new Promise((_, reject) => { interrupt = () => reject(new Error('interrupted')); });
  const id = audioId(text);
  // Sin red solo se intenta con un audio guardado: así la voz del sistema arranca dentro del toque.
  const useRecorded = !voice && recorded.has(id) && (saved.has(id) || navigator.onLine);
  const spoken = useRecorded
    ? playRecording(id, rate).catch(e => {
      if (mine !== turn) throw e;
      return speakSystem(text, { rate });
    })
    : speakSystem(text, { rate, voice });
  return Promise.race([spoken, interrupted]);
}
