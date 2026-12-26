/**
 * Ajustes de partida de la interfaz y su persistencia local.
 */
import { DIFFICULTY } from '../ai/index.ts';
import { CARD_TYPES } from '../cards/catalog.ts';
import { tr } from './i18n.ts';
import { OFFICIAL, PRODUCTION, VARIANTS, isProduction, validateConfig, withRules, type RuleConfig } from '../rules/config.ts';

export interface Seat {
  name: string;
  kind: 'human' | 'ai';
  /** Clave de DIFFICULTY. */
  level: string;
}

export interface GameSettings {
  /** Cada jugador en su dispositivo: los asientos humanos, menos el primero, esperan a que alguien entre con la clave. */
  online: boolean;
  seats: Seat[];
  teams: boolean;
  /** Claves de VARIANTS activas. */
  variants: string[];
  /** Copias por carta (clave del catálogo) fijadas a mano en el menú; mandan sobre las variantes. */
  deck: Record<string, number>;
  /** 'random' o índice de asiento. */
  first: 'random' | number;
  /** Semilla fija (vacío = aleatoria). */
  seed: string;
  /** Pausa entre jugadas de la IA, en ms. */
  pace: number;
}

/** Colores de jugador: esmaltes heráldicos, distintos del naranja y el azul de las ciudades. */
export const PLAYER_COLORS = [
  { name: 'Gules', fill: '#b8343a', ink: '#fff4e2' },
  { name: 'Sinople', fill: '#4f8a3f', ink: '#fff4e2' },
  { name: 'Púrpura', fill: '#8756a6', ink: '#fff4e2' },
  { name: 'Oro', fill: '#d9b23f', ink: '#2a1c0c' },
  { name: 'Plata', fill: '#d6d2c4', ink: '#2a1c0c' },
] as const;

const DEFAULT_NAMES = ['Jugador', 'Isabel', 'Boabdil', 'Alfonso', 'Aixa'];

export function defaultSeat(i: number): Seat {
  return { name: DEFAULT_NAMES[i], kind: i === 0 ? 'human' : 'ai', level: 'normal' };
}

export const DEFAULT_SETTINGS: GameSettings = {
  online: false,
  seats: [defaultSeat(0), defaultSeat(1)],
  teams: false,
  // Al abrir el juego viene cargada la versión de producción.
  variants: [...PRODUCTION],
  deck: {},
  first: 'random',
  seed: '',
  pace: 900,
};

const KEY = 'togra.settings.v6';
/** Ajustes guardados antes de que el final de la partida quedara fijo en la versión de producción (18-12-2026). */
const KEY_V5 = 'togra.settings.v5';
/** Ajustes guardados antes de que el autor corrigiera el Candado de la versión de producción (17-12-2026). */
const KEY_V4 = 'togra.settings.v4';
/** Ajustes guardados antes de que el autor cerrara la versión de producción (17-12-2026). */
const KEY_V3 = 'togra.settings.v3';
/** Ajustes guardados antes de que la versión de producción fuera la de por defecto. */
const OLD_KEY = 'togra.settings.v2';

/**
 * Reglas que entraron en la versión de producción el 17-12-2026 (la última, el Candado corregido) y las del final
 * de la partida, que antes se podían quitar y desde el 18-12-2026 son fijas.
 */
const ADDED_TO_PRODUCTION = [
  'tapadas-sin-mirar',
  'candado-4-inmediato',
  'desafio-forzado-ronda',
  'territorios-dobles',
  'candado-no-delante',
  'final-recuento',
  'final-desafios-abiertos',
  'canje-final-automatico',
];

/**
 * Ajustes guardados con una clave anterior: si tenían cargada la versión de producción de entonces, se le añaden
 * las reglas con las que el autor la cerró, para que el juego guardado siga siendo la versión de producción.
 * Cualquier otra combinación de variantes se deja como estaba. Se hace una sola vez, al cambiar de clave.
 */
export function upgradeProduction(old: string | null): string | null {
  if (!old) return null;
  try {
    const saved = JSON.parse(old) as { variants?: unknown };
    const variants = Array.isArray(saved.variants) ? saved.variants.filter((k): k is string => typeof k === 'string') : [];
    if (!isProduction([...variants, ...ADDED_TO_PRODUCTION])) return old;
    return JSON.stringify({ ...saved, variants: [...variants, ...ADDED_TO_PRODUCTION.filter((k) => !variants.includes(k))] });
  } catch {
    return null;
  }
}

/** Ajustes de la versión anterior: se conservan jugadores y ritmo, pero se cargan las reglas y la baraja de producción. */
function migrate(old: string | null): string | null {
  if (!old) return null;
  try {
    return JSON.stringify({ ...(JSON.parse(old) as object), variants: [...PRODUCTION], deck: {} });
  } catch {
    return null;
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw =
      localStorage.getItem(KEY) ??
      upgradeProduction(localStorage.getItem(KEY_V5)) ??
      upgradeProduction(localStorage.getItem(KEY_V4)) ??
      upgradeProduction(localStorage.getItem(KEY_V3)) ??
      migrate(localStorage.getItem(OLD_KEY));
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const parsed = { ...structuredClone(DEFAULT_SETTINGS), ...(JSON.parse(raw) as Partial<GameSettings>) };
    if (!Array.isArray(parsed.seats) || parsed.seats.length < 2 || parsed.seats.length > 5) return structuredClone(DEFAULT_SETTINGS);
    parsed.seats = parsed.seats.map((s, i) => ({ ...defaultSeat(i), ...s, level: s.level in DIFFICULTY ? s.level : 'normal' }));
    parsed.variants = parsed.variants.filter((k) => VARIANTS.some((v) => v.key === k));
    const deck: Record<string, number> = {};
    for (const [key, copies] of Object.entries(parsed.deck && typeof parsed.deck === 'object' ? parsed.deck : {})) {
      if (CARD_TYPES.some((t) => t.key === key) && Number.isInteger(copies) && copies >= 0 && copies <= MAX_COPIES) deck[key] = copies;
    }
    parsed.deck = deck;
    return parsed;
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(s: GameSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Sin almacenamiento disponible: los ajustes no se recuerdan.
  }
}

/** Tope de copias de una misma carta que admite el editor de la baraja. */
export const MAX_COPIES = 12;

export function buildConfig(s: GameSettings): RuleConfig {
  const patches = s.variants.map((k) => VARIANTS.find((v) => v.key === k)!.patch);
  const cfg = withRules(OFFICIAL, ...patches, { deck: { copies: s.deck } });
  cfg.teams = s.teams && s.seats.length % 2 === 0;
  cfg.name = s.variants.length ? s.variants.join('+') : 'Oficial';
  return cfg;
}

/** Copias de cada carta que fijan las variantes activas, sin contar los cambios hechos a mano. */
export function variantCopies(s: GameSettings): Record<string, number> {
  const cfg = buildConfig({ ...s, deck: {} });
  return Object.fromEntries(CARD_TYPES.map((t) => [t.key, cfg.deck.copies[t.key] ?? t.copies]));
}

/** Copias de cada carta con las que se jugará la partida. */
export function deckCopies(s: GameSettings): Record<string, number> {
  return { ...variantCopies(s), ...s.deck };
}

export function deckSize(s: GameSettings): number {
  return Object.values(deckCopies(s)).reduce((a, b) => a + b, 0);
}

export function settingsProblems(s: GameSettings): string[] {
  const cfg = buildConfig(s);
  const errs = validateConfig(cfg, s.seats.length, tr);
  const deal = s.seats.length * cfg.handSize + (s.seats.length - 1) * cfg.startCompensation;
  if (deckSize(s) < deal + s.seats.length) {
    errs.push(
      tr(
        `La baraja tiene ${deckSize(s)} cartas: hacen falta al menos ${deal + s.seats.length} para repartir y empezar a robar.`,
        `The deck has ${deckSize(s)} cards: at least ${deal + s.seats.length} are needed to deal and start drawing.`,
      ),
    );
  }
  if (s.seats.some((seat) => !seat.name.trim())) errs.push(tr('Todos los jugadores necesitan un nombre.', 'Every player needs a name.'));
  if (s.seed.trim() && !/^\d+$/.test(s.seed.trim())) errs.push(tr('La semilla debe ser un número entero.', 'The seed must be a whole number.'));
  return errs;
}
