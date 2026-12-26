/**
 * Lo que se dicen los dispositivos de una sala.
 *
 * Manda quien creó la sala (el anfitrión): lleva la partida, juega por la IA y envía a cada uno su vista. Los
 * mensajes se pueden perder o repetir, así que ninguno es imprescindible:
 *  - el invitado saluda cada pocos segundos (`hi`) diciendo por qué versión de la sala va, y si se ha quedado
 *    atrás el anfitrión le manda la vista entera;
 *  - una jugada (`act`) se repite hasta que llega una vista posterior, y lleva el número de jugada para que no se
 *    haga dos veces.
 */
import type { Action, GameState } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';

/** Se sube cuando cambian los mensajes: dos versiones distintas de la página no pueden jugar juntas. */
export const PROTOCOL = 1;

/** Cada cuánto saluda un invitado y da señales de vida el anfitrión. */
export const HELLO_EVERY = 4000;
/** Sin noticias durante este tiempo, se considera que no tiene conexión. */
export const OFFLINE_AFTER = 14_000;

export const NAME_LENGTH = 16;

/** Un asiento, como lo ven todos. */
export interface RoomSeat {
  name: string;
  /** 'open': espera a que alguien entre con la clave. */
  kind: 'human' | 'ai' | 'open';
  /** Nivel de la IA. */
  level: string;
  /** Jugador ausente por el que juega la IA hasta que vuelva. */
  auto: boolean;
}

/** La partida de una sala, vista por un jugador. */
export interface RoomGame {
  id: number;
  /** Jugadas hechas. */
  step: number;
  state: GameState;
  /** Jugadas entre las que puede elegir quien recibe la vista; vacío si no le toca. */
  options: Action[];
}

/** Todo lo que un dispositivo necesita para pintar la sala. */
export interface RoomView {
  code: string;
  /** Versión: crece con cada cambio. */
  rev: number;
  /** Asiento de quien la recibe. */
  seat: number;
  seats: RoomSeat[];
  rules: RuleConfig;
  game: RoomGame | null;
}

export type Refusal = 'full' | 'started' | 'version' | 'kicked';

/** Asiento sin nadie en una partida empezada: puede ocuparlo quien vuelve desde otro dispositivo. */
export interface Vacancy {
  seat: number;
  name: string;
}

export type GuestMessage =
  | { t: 'hi'; v: number; id: string; name: string; rev: number; claim?: number }
  | { t: 'act'; id: string; game: number; step: number; action: Action }
  | { t: 'bye'; id: string };

export type HostMessage =
  | { t: 'view'; view: RoomView; online: boolean[] }
  | { t: 'beat'; rev: number; online: boolean[] }
  | { t: 'no'; why: Refusal; vacant: Vacancy[] }
  | { t: 'closed' };

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);
}

/** Comprueba la forma de un mensaje de invitado: viene de fuera y no se puede dar por buena. */
export function readGuest(raw: unknown): GuestMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const int = (x: unknown): x is number => Number.isInteger(x);
  if (typeof m.id !== 'string' || !/^[\w-]{8,40}$/.test(m.id)) return null;
  switch (m.t) {
    case 'hi':
      if (typeof m.name !== 'string' || !int(m.v) || !int(m.rev) || (m.claim !== undefined && !int(m.claim))) return null;
      return { t: 'hi', v: m.v, id: m.id, name: cleanName(m.name), rev: m.rev, ...(m.claim === undefined ? {} : { claim: m.claim as number }) };
    case 'act':
      if (!int(m.game) || !int(m.step) || !m.action || typeof m.action !== 'object') return null;
      return { t: 'act', id: m.id, game: m.game, step: m.step, action: m.action as Action };
    case 'bye':
      return { t: 'bye', id: m.id };
    default:
      return null;
  }
}
