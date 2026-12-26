/**
 * Qué se envía a cada jugador.
 *
 * La partida entera solo está en el dispositivo que creó la sala. A cada uno se le manda el estado con sus cartas
 * y las que están a la vista; las demás (el mazo, las manos ajenas y las cartas tapadas) llevan un tipo al azar,
 * de modo que mirar los datos del navegador no enseña nada.
 *
 * Todo se apoya en que el número de una carta no diga cuál es:
 *  - al empezar, los tipos se reparten al azar entre los números (`secretIds`);
 *  - al barajar los descartes, que todos han visto, las cartas del mazo nuevo cambian de número (`renewIds`). Los
 *    números viejos se quedan solo para el historial.
 * Así, si alguien vio una vez la carta que lleva un número, enseñársela siempre no le cuenta nada nuevo, y basta
 * con apuntar para cada jugador qué números ha visto (`look`).
 */
import type { GameEvent, GameState } from '../engine/index.ts';
import { mix, type Random } from './code.ts';

/** Números de carta que ha visto cada jugador. */
export type Seen = Set<number>[];

/** Reparte los tipos entre los números de carta. Se hace antes de la primera jugada: el reparto sigue siendo al azar. */
export function secretIds(s: GameState, random: Random): GameState {
  return { ...s, setup: { ...s.setup, cardType: mix(s.setup.cardType.slice(), random) } };
}

function mapCards(ev: GameEvent, f: (card: number) => number): GameEvent {
  switch (ev.e) {
    case 'play':
    case 'move':
    case 'steal':
    case 'flip':
    case 'exile':
    case 'draw':
      return { ...ev, card: f(ev.card) };
    case 'scout':
      return { ...ev, kept: f(ev.kept), rest: ev.rest.map(f) };
    case 'withdraw':
      return { ...ev, cards: ev.cards.map(f) };
    case 'resolve':
      return { ...ev, piles: ev.piles.map((p) => p.map(f)), faceDown: ev.faceDown.map(f) };
    default:
      return ev;
  }
}

/**
 * Si en la última jugada (los sucesos desde `from`) se barajaron los descartes, da números nuevos a las cartas que
 * formaron el mazo. `retired` son los que dejan de usarse: los de cartas que habían estado a la vista.
 */
export function renewIds(s: GameState, from: number, random: Random): { state: GameState; retired: number[] } {
  const events = s.events ?? [];
  let at = -1;
  for (let i = from; i < events.length; i++) if (events[i].e === 'reshuffle') at = i;
  if (at < 0) return { state: s, retired: [] };

  const retired: number[] = [];
  s.inCycle.forEach((inDeck, card) => {
    if (inDeck) retired.push(card);
  });
  const total = s.setup.cardType.length;
  const fresh = new Map<number, number>();
  mix(retired.slice(), random).forEach((card, i) => fresh.set(card, total + i));
  const f = (card: number): number => fresh.get(card) ?? card;

  const cardType = s.setup.cardType.slice();
  const faceDown = s.faceDown.slice();
  const hidden = s.hidden.slice();
  const inCycle = s.inCycle.slice();
  for (const [old, now] of fresh) {
    cardType[now] = cardType[old];
    faceDown[now] = faceDown[old];
    hidden[now] = hidden[old];
    inCycle[now] = 1;
    faceDown[old] = hidden[old] = inCycle[old] = 0;
  }
  const pending = s.pending && 'card' in s.pending ? { ...s.pending, card: f(s.pending.card) } : s.pending?.kind === 'scout' ? { ...s.pending, revealed: s.pending.revealed.map(f) } : s.pending;
  const state: GameState = {
    ...s,
    setup: { ...s.setup, cardType },
    faceDown,
    hidden,
    inCycle,
    pending,
    hands: s.hands.map((h) => h.map(f)),
    deck: s.deck.map(f),
    discard: s.discard.map(f),
    slots: s.slots.map((slot) => slot && { ...slot, piles: slot.piles.map((p) => p.map(f)), lockCard: slot.lockCard < 0 ? -1 : f(slot.lockCard) }),
    events: events.map((ev, i) => (i > at ? mapCards(ev, f) : ev)),
  };
  return { state, retired };
}

/** Apunta las cartas que cada jugador tiene ahora mismo a la vista: su mano, los descartes y lo descubierto en la mesa. */
export function look(s: GameState, seen: Seen, retired: readonly number[] = []): void {
  for (let p = 0; p < seen.length; p++) {
    const add = (cards: readonly number[]): void => cards.forEach((c) => seen[p].add(c));
    add(retired);
    add(s.hands[p]);
    add(s.discard);
    for (const slot of s.slots) if (slot) for (const pile of slot.piles) add(pile.filter((c) => !s.hidden[c]));
    if (s.pending?.kind === 'scout' && s.current === p) add(s.pending.revealed);
  }
}

/** El estado como lo puede ver quien ha visto las cartas de `seen`. Al acabar la partida se enseña todo. */
export function viewFor(s: GameState, seen: ReadonlySet<number>, random: Random): GameState {
  if (s.phase === 'over') return { ...s, rng: 0 };
  const cardType = s.setup.cardType.slice();
  const unknown = cardType.map((_, card) => card).filter((card) => !seen.has(card));
  const types = mix(unknown.map((card) => cardType[card]).sort((a, b) => a - b), random);
  unknown.forEach((card, i) => (cardType[card] = types[i]));
  return { ...s, setup: { ...s.setup, cardType }, territoryDeck: mix(s.territoryDeck.slice().sort((a, b) => a - b), random), rng: 0 };
}
