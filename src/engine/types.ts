import type { Ability } from '../cards/catalog.ts';
import type { RuleConfig } from '../rules/config.ts';
import type { PileScore } from './scoring.ts';

/** Datos fijos de una partida; se comparten entre copias del estado. */
export interface Setup {
  readonly config: RuleConfig;
  readonly numPlayers: number;
  /** Tipo de carta (índice en CARD_TYPES) de cada carta física del mazo. */
  readonly cardType: readonly number[];
  /** Equipo de cada jugador (su propio índice si no hay equipos). */
  readonly teamOf: readonly number[];
}

/** Hueco de la mesa con un territorio en juego. */
export interface Slot {
  /** Índice en TERRITORIES. */
  territory: number;
  /** Pila de cada jugador, de la primera carta jugada a la última. */
  piles: number[][];
  /** Jugador que inició el desafío, o -1. */
  challenge: number;
  /**
   * Turno global al comienzo del cual se resuelve el desafío. Suele ser el siguiente turno del iniciador,
   * pero no siempre (desafío provocado por la carta de otro jugador, Heraldo): quién falta por responder
   * y cuándo se resuelve se calcula siempre a partir de este turno, nunca del iniciador.
   */
  resolveAt: number;
  /** Jugador que puso el Candado, o -1 si no está bloqueado. */
  lockOwner: number;
  /** El bloqueo termina al acabar el turno de este jugador (-1 si no caduca solo). */
  lockUntil: number;
  /** Carta de Candado que mantiene el bloqueo, o -1. */
  lockCard: number;
  /** Jugador con desafío aplazado hasta que expire el Candado, o -1. */
  deferred: number;
  /** Su desafío estaba abierto cuando alguien alcanzó la meta: la partida no acaba hasta que se resuelva. */
  final: boolean;
}

export type Pending =
  | { kind: 'useAbility'; slot: number; ability: Ability }
  | { kind: 'messenger'; slot: number }
  | { kind: 'thief'; slot: number; card: number }
  | { kind: 'scout'; slot: number; revealed: number[] }
  | { kind: 'flip'; slot: number; card: number }
  | { kind: 'exile'; slot: number }
  /** Decide `player` (no el jugador en turno): a qué territorio lleva su carta desterrada. */
  | { kind: 'relocate'; slot: number; player: number; card: number; from: number; by?: 'messenger' }
  | { kind: 'declare'; slot: number; movedOwner: number }
  /** Respuesta con dos cartas: el jugador en turno puede jugar otra carta en el hueco desafiado. */
  | { kind: 'extraPlay'; slot: number };

export type Action =
  /** Jugar una carta de la mano en un territorio; con `hidden`, boca abajo y sin habilidad. */
  | { type: 'play'; card: number; slot: number; hidden?: boolean }
  /** Mensajero: mover la carta `card` del jugador `owner` desde el hueco `from`. */
  | { type: 'move'; card: number; from: number; owner: number }
  /** Ladrón: descartar la carta `card` del jugador `owner` en el hueco `slot`. */
  | { type: 'steal'; card: number; slot: number; owner: number }
  /** Ojeador: quedarse con una de las cartas reveladas. */
  | { type: 'keep'; card: number }
  /** Volteador: dar la vuelta a la carta `card` del jugador `owner` en el hueco `slot`. */
  | { type: 'flip'; card: number; slot: number; owner: number }
  /** Alguacil: elegir la carta del rival `owner` que debe abandonar el hueco `slot`. */
  | { type: 'exile'; card: number; slot: number; owner: number }
  /** Retirarse del hueco `slot` en lugar de jugar una carta. */
  | { type: 'withdraw'; slot: number }
  /** Dueño de una carta desterrada: llevarla al hueco `to`. */
  | { type: 'relocate'; to: number }
  /** Usar o no una habilidad (solo si las habilidades son opcionales). */
  | { type: 'use'; use: boolean }
  /** Proclamar o no el desafío (solo si el desafío es opcional). */
  | { type: 'declare'; declare: boolean }
  /** No jugar la carta extra de respuesta. */
  | { type: 'skip' }
  /** Canjear puntos por un territorio (canje en el turno). No gasta el turno: después se juega carta. */
  | { type: 'exchange' }
  /** No canjear y pasar el turno robando: solo cuando no se puede jugar ninguna carta y sí canjear (canjear es voluntario). */
  | { type: 'pass' };

export type EndReason = 'conquest' | 'points' | 'stalemate' | 'territoriesExhausted' | 'turnLimit';

export type GameEvent = { turn: number } & (
  | { e: 'start'; first: number }
  | { e: 'play'; player: number; card: number; slot: number; territory: number; hidden?: boolean }
  | { e: 'lock'; player: number; slot: number; territory: number; until: number }
  | { e: 'unlock'; slot: number; territory: number }
  | { e: 'move'; player: number; card: number; owner: number; from: number; to: number; fromTerritory: number; toTerritory: number }
  | { e: 'steal'; player: number; card: number; owner: number; slot: number; territory: number }
  | { e: 'scout'; player: number; kept: number; rest: number[]; restTo: 'discard' | 'bottom' }
  | { e: 'flip'; player: number; card: number; owner: number; slot: number; territory: number; faceDown: boolean }
  | {
      e: 'exile';
      player: number;
      card: number;
      owner: number;
      from: number;
      fromTerritory: number;
      /** Hueco de destino, o -1 si la carta se descartó por no tener destino legal. */
      to: number;
      toTerritory: number;
    }
  | { e: 'withdraw'; player: number; slot: number; territory: number; cards: number[]; gain: number; toHand: boolean }
  | { e: 'noEffect'; player: number; ability: Ability; slot: number }
  | { e: 'skipAbility'; player: number; ability: Ability; slot: number }
  | {
      e: 'challenge';
      initiator: number;
      slot: number;
      territory: number;
      by: 'play' | 'move' | 'lockExpiry' | 'herald';
      actor: number;
      /** Quién iría ganando el territorio en el momento de proclamarse. */
      leader: number;
      /** Turno global al comienzo del cual se resolverá. */
      resolveAt: number;
    }
  | { e: 'decline'; player: number; slot: number; territory: number }
  | {
      e: 'resolve';
      slot: number;
      territory: number;
      initiator: number;
      scores: PileScore[];
      piles: number[][];
      /** Cartas que estaban boca abajo al resolverse. */
      faceDown: number[];
      winner: number;
      tiebreak: null | 'base' | 'local' | 'initiator' | 'order';
      /** Puntos de victoria ganados por cada jugador en esta resolución. */
      gains: number[];
    }
  | { e: 'failed'; slot: number; territory: number; initiator: number; cleared: boolean }
  | { e: 'conquer'; player: number; territory: number; slot: number }
  | { e: 'refill'; slot: number; territory: number }
  | { e: 'draw'; player: number; card: number }
  | { e: 'reshuffle'; count: number }
  | { e: 'pass'; player: number }
  /** Alguien ha alcanzado la meta con desafíos abiertos en `slots`: la partida acaba cuando se resuelvan. */
  | { e: 'closing'; player: number; slots: number[]; territories: number[]; settle?: boolean }
  /** Recuento final de un territorio sin desafío: nadie lo conquista y cada jugador suma `gains` (el valor de sus cartas, sin bonos). */
  | { e: 'tally'; slot: number; territory: number; gains: number[] }
  /**
   * Canje: `spent` puntos por un territorio; `left` son los puntos que le quedan. `auto`: canje automático al
   * acabar la partida. `territory`: carta que coge del mazo de territorios (solo con esa regla y si quedan cartas).
   */
  | { e: 'exchange'; player: number; spent: number; left: number; exchanged: number; auto?: boolean; territory?: number }
  | { e: 'over'; winners: number[]; reason: EndReason }
);

export interface GameState {
  readonly setup: Setup;
  hands: number[][];
  /** Mazo de influencia; la carta superior es la última del array. */
  deck: number[];
  discard: number[];
  /** Mazo de territorios; el superior es el último del array. */
  territoryDeck: number[];
  /** Huecos de la mesa; null si ya no quedan territorios para reponer. */
  slots: (Slot | null)[];
  /** Territorios conquistados por cada jugador. */
  conquered: number[][];
  /** Puntos de victoria de cada jugador (modos de victoria por puntos y con canje). */
  points: number[];
  /** Territorios obtenidos por cada jugador canjeando puntos en su turno (canje en el turno). */
  exchanged: number[];
  /**
   * Cartas de territorio que cada jugador ha cogido del mazo de territorios al canjear (regla
   * `victory.exchangeTakesTerritory`). Puede haber menos que `exchanged`: sin esa regla no se coge carta,
   * y tampoco si el mazo está agotado. Para ganar cuenta `exchanged`, no estas cartas.
   */
  exchangeCards: number[][];
  /** Primer jugador que alcanzó la meta mientras quedaban desafíos abiertos por resolver, o -1. */
  closing: number;
  /** 1 si la carta está boca abajo en la mesa. */
  faceDown: number[];
  /** 1 si la carta está tapada en la mesa: solo su dueño sabe cuál es hasta que se resuelve el desafío. */
  hidden: number[];
  current: number;
  /** Contador global de turnos (empieza en 0). */
  turn: number;
  phase: 'play' | 'decide' | 'over';
  pending: Pending | null;
  /** Ganadores (todos los miembros del equipo; varios equipos si hay empate). */
  winners: number[];
  reason: EndReason | null;
  /** Pases consecutivos sin robar; detecta el bloqueo total. */
  idle: number;
  /** Cartas jugadas de la mano en el turno en curso. */
  playsThisTurn: number;
  /** Cartas que el jugador en turno se ha quedado con un Ojeador que sustituye al robo. */
  keptThisTurn: number;
  reshuffles: number;
  /**
   * 1 si la carta formaba parte del mazo en el último barajado (al principio, todas). Es información
   * pública: tras rebarajar los descartes, las cartas que no entraron en el mazo nuevo y no están a
   * la vista solo pueden estar en una mano.
   */
  inCycle: number[];
  rng: number;
  /** Registro de eventos; null para simulaciones internas de la IA. */
  events: GameEvent[] | null;
}
