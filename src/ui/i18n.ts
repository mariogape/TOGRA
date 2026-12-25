/**
 * Idioma de la interfaz: español (por defecto) o inglés.
 *
 * Los textos se escriben en su sitio con las dos versiones juntas, `tr('español', 'english')`, para que al
 * cambiar una se vea la otra. Los nombres de cartas, territorios, habilidades y variantes salen de labels.ts.
 */
import { useSyncExternalStore } from 'react';

export type Lang = 'es' | 'en';

export const LANGS: readonly { key: Lang; short: string; label: string }[] = [
  { key: 'es', short: 'ES', label: 'Español' },
  { key: 'en', short: 'EN', label: 'English' },
];

const KEY = 'togra.lang';

function saved(): Lang {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es'; // sin navegador (tests) o sin almacenamiento
  }
}

let current: Lang = saved();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // Sin almacenamiento disponible: el idioma no se recuerda.
  }
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

/** Idioma en curso; el componente que lo usa se vuelve a pintar al cambiarlo. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang);
}

/** El texto en el idioma en curso. */
export function tr(es: string, en: string): string {
  return current === 'en' ? en : es;
}

/** «1 carta», «3 cartas»: el número con su palabra, en el idioma en curso. */
export function count(n: number, es: readonly [string, string], en: readonly [string, string]): string {
  const [one, many] = current === 'en' ? en : es;
  return `${n} ${n === 1 ? one : many}`;
}

/** Nombres unidos con «y» / "and". */
export function listAnd(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')}${tr(' y ', ' and ')}${items[items.length - 1]}`;
}

/** 1.º, 2.º… / 1st, 2nd… */
export function ordinal(n: number): string {
  if (current !== 'en') return `${n}.º`;
  const tens = n % 100;
  const suffix = tens > 10 && tens < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
}
