/**
 * Generador pseudoaleatorio determinista (mulberry32).
 * El estado vive en un campo `rng` para que tanto la partida como un generador suelto
 * puedan usar las mismas funciones y las partidas sean reproducibles por semilla.
 */

export interface RngHolder {
  rng: number;
}

/** Devuelve un número en [0, 1) y avanza el estado. */
export function rngNext(h: RngHolder): number {
  let t = (h.rng = (h.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Entero en [0, n). */
export function rngInt(h: RngHolder, n: number): number {
  return Math.floor(rngNext(h) * n);
}

/** Baraja en el sitio (Fisher-Yates). */
export function shuffle<T>(arr: T[], h: RngHolder): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rngInt(h, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function makeRng(seed: number): RngHolder {
  return { rng: seed >>> 0 };
}

/** Semilla derivada, para ramificar generadores independientes. */
export function rngFork(h: RngHolder): number {
  return (rngNext(h) * 4294967296) >>> 0;
}
