/**
 * Información oculta.
 *
 * Un jugador conoce: su mano, todo lo que hay en la mesa, los descartes, los territorios
 * conquistados y el tamaño de las manos rivales y del mazo. No conoce las cartas de las
 * manos rivales, el orden del mazo ni el orden del mazo de territorios.
 *
 * `determinize` devuelve un estado posible desde el punto de vista del observador: las cartas
 * que no ve se rebarajan entre las manos rivales y el mazo. La IA solo recibe estados así,
 * de modo que nunca puede usar información que un humano no tendría.
 *
 * Las cartas tapadas de los rivales tampoco se ven: como salieron de una mano, se tratan como una
 * carta más de mano a la hora de repartir lo desconocido.
 *
 * Sí usa lo que es público: tras rebarajar los descartes se sabe qué cartas forman el mazo nuevo,
 * así que las cartas ocultas que no entraron en él solo pueden estar en manos rivales.
 */
import { cloneState } from './engine.ts';
import { rngFork, shuffle, type RngHolder } from './rng.ts';
import type { GameState } from './types.ts';

export function determinize(s: GameState, observer: number, rng: RngHolder): GameState {
  const d = cloneState(s);
  const n = d.setup.numPlayers;
  // Cartas ocultas que pueden estar en el mazo, y cartas ocultas que solo pueden estar en una mano
  // (las que no entraron en el mazo en el último barajado).
  const anywhere: number[] = [];
  const handOnly: number[] = [];
  const add = (c: number): void => {
    (d.inCycle[c] ? anywhere : handOnly).push(c);
  };

  for (let p = 0; p < n; p++) if (p !== observer) for (const c of d.hands[p]) add(c);
  for (const c of d.deck) add(c);
  // Cartas tapadas de los rivales: el observador no sabe cuáles son.
  const hiddenSpots: { pile: number[]; index: number }[] = [];
  for (const slot of d.slots) {
    if (!slot) continue;
    for (let p = 0; p < n; p++) {
      if (p === observer) continue;
      const pile = slot.piles[p];
      for (let i = 0; i < pile.length; i++) {
        if (!d.hidden[pile[i]]) continue;
        hiddenSpots.push({ pile, index: i });
        d.hidden[pile[i]] = 0;
        handOnly.push(pile[i]); // salió de una mano: no puede estar en el mazo
      }
    }
  }
  // Las cartas que está mirando un Ojeador rival tampoco las ve el observador.
  const hiddenScout = d.pending?.kind === 'scout' && d.current !== observer ? d.pending : null;
  if (hiddenScout) for (const c of hiddenScout.revealed) add(c);

  shuffle(anywhere, rng);
  let k = 0;
  if (hiddenScout) for (let i = 0; i < hiddenScout.revealed.length; i++) hiddenScout.revealed[i] = anywhere[k++];
  for (let i = 0; i < d.deck.length; i++) d.deck[i] = anywhere[k++];

  // El resto se reparte entre las manos rivales.
  const hands = handOnly;
  for (; k < anywhere.length; k++) hands.push(anywhere[k]);
  shuffle(hands, rng);
  let h = 0;
  for (let p = 0; p < n; p++) {
    if (p === observer) continue;
    const hand = d.hands[p];
    for (let i = 0; i < hand.length; i++) hand[i] = hands[h++];
  }
  for (const spot of hiddenSpots) {
    const c = hands[h++];
    spot.pile[spot.index] = c;
    d.hidden[c] = 1;
  }

  shuffle(d.territoryDeck, rng);
  // Los barajados futuros de la copia no deben coincidir con los de la partida real.
  d.rng = rngFork(rng);
  return d;
}
