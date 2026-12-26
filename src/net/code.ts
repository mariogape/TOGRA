/**
 * La clave de una sala y el cifrado de sus mensajes.
 *
 * Los mensajes pasan por servidores públicos, así que van cifrados: de la clave salen el canal en el que se
 * encuentran los dispositivos y la llave AES con la que se leen. Quien no tenga la clave solo ve ruido.
 */

/** Consonantes: se dictan bien, se escriben sin cambiar de teclado y no forman palabras. */
const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 6;
/** Encarece probar claves a ciegas sin que se note al entrar. */
const ITERATIONS = 200_000;
const SALT = 'TOGRA · salas · 1';
const IV = 12;

export type Random = () => number;

/** Número al azar en [0, 1) que no se puede predecir. */
export const secureRandom: Random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

/** Baraja en el sitio con un azar cualquiera. */
export function mix<T>(list: T[], random: Random): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function newCode(random: Random = secureRandom): string {
  return Array.from({ length: CODE_LENGTH }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');
}

/** Lo escrito por una persona, en limpio: «kxm-rtp » → «KXMRTP». Descarta lo que no puede estar en una clave. */
export function cleanCode(typed: string): string {
  return [...typed.toUpperCase()]
    .filter((c) => LETTERS.includes(c))
    .join('')
    .slice(0, CODE_LENGTH);
}

export function isCode(code: string): boolean {
  return code.length === CODE_LENGTH && cleanCode(code) === code;
}

export interface RoomKeys {
  /** Raíz de los canales de la sala. */
  topic: string;
  key: CryptoKey;
}

/** ¿Puede este navegador jugar en línea? El cifrado solo funciona en páginas https o en el propio equipo. */
export function onlineSupported(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle && typeof WebSocket !== 'undefined' && typeof CompressionStream !== 'undefined';
}

export async function roomKeys(code: string): Promise<RoomKeys> {
  const utf8 = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', utf8.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf8.encode(SALT), iterations: ITERATIONS }, base, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = [...bits.slice(32)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return { topic: `togra/1/${topic}`, key };
}

async function through(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const source = new Blob([bytes as BlobPart]).stream();
  return new Uint8Array(await new Response(source.pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
}

/** Comprime y cifra. Los 12 primeros bytes son únicos en cada mensaje. */
export async function seal(key: CryptoKey, message: unknown): Promise<Uint8Array> {
  const plain = await through(new TextEncoder().encode(JSON.stringify(message)), new CompressionStream('deflate-raw'));
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain as BufferSource));
  const out = new Uint8Array(IV + body.length);
  out.set(iv);
  out.set(body, IV);
  return out;
}

/** Descifra; null si no es un mensaje de esta sala. */
export async function unseal(key: CryptoKey, bytes: Uint8Array): Promise<unknown> {
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, IV) }, key, bytes.slice(IV));
    return JSON.parse(new TextDecoder().decode(await through(new Uint8Array(plain), new DecompressionStream('deflate-raw')))) as unknown;
  } catch {
    return null;
  }
}

/** Identifica un mensaje cifrado, para no atender dos veces el que llega por dos servidores. */
export function sealId(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes.subarray(0, IV));
}
