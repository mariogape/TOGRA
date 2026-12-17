/**
 * Qué cartas de la mesa se pueden pulsar como objetivo de una habilidad (Ladrón, Mensajero, Volteador, Alguacil).
 * Lógica pura, sin interfaz, para poder probarla.
 */
import type { Action, GameState } from '../engine/index.ts';

/** Cartas de la mesa que se pueden elegir como objetivo de la habilidad pendiente. */
export interface PileTargets {
  /** La carta exacta que el motor ofrece como objetivo. */
  byCard: Map<number, Action>;
  /** Copias equivalentes (mismo hueco, dueño, carta y cara): solo si la habilidad no se limita a la última carta. */
  byKind: Map<string, Action>;
}

/**
 * Objetivos de la habilidad pendiente. Si la habilidad solo alcanza a la última carta de cada pila, el
 * objetivo es esa carta y ninguna otra, aunque debajo haya otra copia de la misma carta.
 */
export function pileTargets(st: GameState, options: readonly Action[]): PileTargets {
  const ct = st.setup.cardType;
  const rule = st.setup.config.abilities;
  const kind = st.pending?.kind;
  const topOnly =
    kind === 'messenger' ? rule.messenger.uncoveredOnly : kind === 'thief' ? rule.thief.uncoveredOnly : kind === 'flip' ? rule.flip.uncoveredOnly : kind === 'exile' ? rule.exile.uncoveredOnly : true;
  const out: PileTargets = { byCard: new Map(), byKind: new Map() };
  for (const a of options) {
    if (a.type !== 'move' && a.type !== 'steal' && a.type !== 'flip' && a.type !== 'exile') continue;
    out.byCard.set(a.card, a);
    // De una carta tapada no se sabe cuál es: nunca tiene copias equivalentes a la vista.
    if (!topOnly && !st.hidden[a.card]) out.byKind.set(targetKey(a.type === 'move' ? a.from : a.slot, a.owner, ct[a.card], st.faceDown[a.card]), a);
  }
  return out;
}

/** La jugada que se hace al pulsar la carta `card` de la pila de `owner` en el hueco `slot`, si es un objetivo. */
export function targetAction(st: GameState, targets: PileTargets, slot: number, owner: number, card: number): Action | undefined {
  return targets.byCard.get(card) ?? (st.hidden[card] ? undefined : targets.byKind.get(targetKey(slot, owner, st.setup.cardType[card], st.faceDown[card])));
}

function targetKey(slot: number, owner: number, type: number, faceDown: number): string {
  return `${slot}:${owner}:${type}:${faceDown ? 1 : 0}`;
}
