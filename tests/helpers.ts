/**
 * Utilidades de test: montar posiciones concretas y comprobar invariantes del estado.
 */
import { CARD_TYPES, TERRITORIES, TYPE_INDEX, type City } from '../src/cards/catalog.ts';
import { applyAction, createGame, legalActions, victoryScore, victoryTarget } from '../src/engine/index.ts';
import type { Action, GameEvent, GameState } from '../src/engine/index.ts';
import { OFFICIAL, withRules, type RuleConfig, type RulePatch } from '../src/rules/config.ts';

export function rules(...patches: RulePatch[]): RuleConfig {
  return withRules(OFFICIAL, ...patches);
}

/** Carta de relleno de las pruebas: 1 punto gris y sin habilidad. */
export const FILLER = 'royal-interpreter';

/**
 * La versión de producción juega sin el Royal Interpreter. Las partidas preparadas a mano lo siguen
 * usando de relleno, así que `blankGame` lo devuelve al mazo; las partidas al azar (`createGame`) no.
 */
function withFiller(config: RuleConfig): RuleConfig {
  if (config.deck.copies[FILLER] !== 0) return config;
  return { ...config, deck: { ...config.deck, copies: { ...config.deck.copies, [FILLER]: 4 } } };
}

/**
 * Partida vacía y controlada: manos vacías, todas las cartas en el mazo, territorios en un
 * orden fijo (primero los de `cities`). Las cartas se colocan después con give/place.
 */
export function blankGame(numPlayers: number, config: RuleConfig = OFFICIAL, cities: City[] = []): GameState {
  const s = createGame({ numPlayers, config: withFiller(config), seed: 7, firstPlayer: 0, record: true });
  for (const hand of s.hands) {
    s.deck.push(...hand);
    hand.length = 0;
  }
  // Recolocar territorios para que los huecos tengan las ciudades pedidas.
  const all = [...s.slots.map((sl) => sl!.territory), ...s.territoryDeck];
  const pick = (city?: City): number => {
    const i = city ? all.findIndex((t) => TERRITORIES[t].city === city) : 0;
    return all.splice(i < 0 ? 0 : i, 1)[0];
  };
  s.slots.forEach((sl, i) => {
    sl!.territory = pick(cities[i]);
  });
  s.territoryDeck = all;
  s.events = [];
  return s;
}

/** Saca del mazo una carta del tipo indicado. */
function takeFromDeck(s: GameState, key: string): number {
  const t = TYPE_INDEX[key];
  if (t === undefined) throw new Error(`Carta desconocida: ${key}`);
  const i = s.deck.findIndex((c) => s.setup.cardType[c] === t);
  if (i < 0) throw new Error(`No quedan copias de ${key} en el mazo`);
  return s.deck.splice(i, 1)[0];
}

/** Da cartas a la mano de un jugador. */
export function give(s: GameState, player: number, ...keys: string[]): number[] {
  return keys.map((k) => {
    const c = takeFromDeck(s, k);
    s.hands[player].push(c);
    return c;
  });
}

/** Coloca cartas directamente en la pila de un jugador en un hueco (sin activar habilidades). */
export function place(s: GameState, slot: number, player: number, ...keys: string[]): number[] {
  return keys.map((k) => {
    const c = takeFromDeck(s, k);
    s.slots[slot]!.piles[player].push(c);
    return c;
  });
}

/** Pone una carta concreta en la cima del mazo (será la próxima en robarse). */
export function stackDeck(s: GameState, ...keys: string[]): void {
  const cards = keys.map((k) => takeFromDeck(s, k));
  for (const c of cards.reverse()) s.deck.push(c);
}

export function typeKey(s: GameState, card: number): string {
  return CARD_TYPES[s.setup.cardType[card]].key;
}

export function handKeys(s: GameState, player: number): string[] {
  return s.hands[player].map((c) => typeKey(s, c));
}

export function pileKeys(s: GameState, slot: number, player: number): string[] {
  return s.slots[slot]!.piles[player].map((c) => typeKey(s, c));
}

/** Juega una carta de la mano del jugador en turno por clave de tipo. */
export function play(s: GameState, key: string, slot: number): void {
  const t = TYPE_INDEX[key];
  const card = s.hands[s.current].find((c) => s.setup.cardType[c] === t);
  if (card === undefined) throw new Error(`El jugador ${s.current} no tiene ${key}`);
  const action: Action = { type: 'play', card, slot };
  if (!legalActions(s).some((a) => a.type === 'play' && a.slot === slot && s.setup.cardType[a.card] === t)) {
    throw new Error(`Jugada ilegal: ${key} en hueco ${slot}`);
  }
  applyAction(s, action);
}

/** ¿Puede el jugador en turno jugar esta carta en este hueco? */
export function canPlay(s: GameState, key: string, slot: number): boolean {
  const t = TYPE_INDEX[key];
  return legalActions(s).some((a) => a.type === 'play' && a.slot === slot && s.setup.cardType[a.card] === t);
}

/** Mensajero: mueve una carta del tipo dado, del dueño dado, desde el hueco dado. */
export function move(s: GameState, key: string, from: number, owner: number): void {
  const t = TYPE_INDEX[key];
  const a = legalActions(s).find(
    (x) => x.type === 'move' && x.from === from && x.owner === owner && s.setup.cardType[x.card] === t,
  );
  if (!a) throw new Error(`Movimiento ilegal: ${key} de J${owner} desde hueco ${from}`);
  applyAction(s, a);
}

/** Ladrón: descarta una carta del tipo dado, del dueño dado, en el hueco dado. */
export function steal(s: GameState, key: string, slot: number, owner: number): void {
  const t = TYPE_INDEX[key];
  const a = legalActions(s).find(
    (x) => x.type === 'steal' && x.slot === slot && x.owner === owner && s.setup.cardType[x.card] === t,
  );
  if (!a) throw new Error(`Robo ilegal: ${key} de J${owner} en hueco ${slot}`);
  applyAction(s, a);
}

/** Ojeador: se queda la carta del tipo dado. */
export function keep(s: GameState, key: string): void {
  const t = TYPE_INDEX[key];
  const a = legalActions(s).find((x) => x.type === 'keep' && s.setup.cardType[x.card] === t);
  if (!a) throw new Error(`No se puede elegir ${key}`);
  applyAction(s, a);
}

export function eventsOf<K extends GameEvent['e']>(s: GameState, kind: K): Extract<GameEvent, { e: K }>[] {
  return (s.events ?? []).filter((ev) => ev.e === kind) as Extract<GameEvent, { e: K }>[];
}

/** Invariantes que deben cumplirse en cualquier estado alcanzable. Devuelve los fallos. */
export function invariantErrors(s: GameState): string[] {
  const errs: string[] = [];
  const cfg = s.setup.config;
  const total = s.setup.cardType.length;
  const seen = new Set<number>();
  const onTable = new Set<number>();
  const add = (c: number, where: string): void => {
    if (seen.has(c)) errs.push(`carta ${c} duplicada (${where})`);
    seen.add(c);
  };
  s.hands.forEach((h, p) => h.forEach((c) => add(c, `mano ${p}`)));
  s.deck.forEach((c) => add(c, 'mazo'));
  s.discard.forEach((c) => add(c, 'descartes'));
  if (s.pending?.kind === 'scout') s.pending.revealed.forEach((c) => add(c, 'ojeador'));
  s.slots.forEach((sl, i) => {
    if (!sl) return;
    let players = 0;
    sl.piles.forEach((pile, p) => {
      pile.forEach((c) => add(c, `hueco ${i} J${p}`));
      pile.forEach((c) => onTable.add(c));
      if (pile.length) players++;
      if (pile.length > cfg.cardsPerTerritory) errs.push(`hueco ${i}: J${p} tiene ${pile.length} cartas`);
    });
    if (players > cfg.maxPlayersPerTerritory) errs.push(`hueco ${i}: ${players} jugadores`);
    if (sl.challenge >= s.setup.numPlayers) errs.push(`hueco ${i}: iniciador inválido`);
  });
  if (seen.size !== total) errs.push(`hay ${seen.size} cartas de influencia, deberían ser ${total}`);
  s.faceDown.forEach((fd, c) => {
    if (fd && !onTable.has(c)) errs.push(`carta ${c} boca abajo fuera de la mesa`);
  });
  if (s.points.some((x) => x < 0)) errs.push('puntos negativos');

  // Cartas de territorio: de cada territorio hay `territoryCopies`, repartidas entre el mazo, la mesa,
  // los conquistados y las cartas cogidas al canjear.
  const terr = new Array<number>(TERRITORIES.length).fill(0);
  const addT = (t: number): void => {
    terr[t]++;
    if (terr[t] === cfg.territoryCopies + 1) errs.push(`territorio ${t} duplicado`);
  };
  s.territoryDeck.forEach(addT);
  s.slots.forEach((sl) => sl && addT(sl.territory));
  s.conquered.forEach((list) => list.forEach(addT));
  s.exchangeCards.forEach((list) => list.forEach(addT));
  const cards = terr.reduce((a, b) => a + b, 0);
  if (cards !== TERRITORIES.length * cfg.territoryCopies) errs.push(`hay ${cards} territorios, deberían ser ${TERRITORIES.length * cfg.territoryCopies}`);
  s.exchangeCards.forEach((list, p) => {
    if (list.length > s.exchanged[p]) errs.push(`J${p} tiene más cartas de canje que canjes`);
    if (list.length && !cfg.victory.exchangeTakesTerritory) errs.push(`J${p} tiene cartas de canje sin la regla activa`);
  });

  if (s.phase !== 'over') {
    if (!legalActions(s).length) errs.push('partida en curso sin jugadas legales');
    // Con la meta alcanzada la partida solo sigue en la recta final: esperando desafíos que ya estaban abiertos.
    const waiting = s.closing >= 0 && s.slots.some((sl) => sl && sl.final && sl.challenge >= 0);
    if (s.closing >= 0 && !cfg.victory.finishOpenChallenges) errs.push('recta final sin la regla activa');
    if (s.closing >= 0 && !waiting) errs.push('recta final sin desafíos pendientes');
    if (s.closing >= 0 && victoryScore(s, s.closing) < victoryTarget(cfg)) errs.push('recta final sin que nadie haya llegado a la meta');
    for (let p = 0; p < s.setup.numPlayers; p++) {
      if (victoryScore(s, p) >= victoryTarget(cfg) && !waiting) errs.push(`J${p} ya debería haber ganado`);
    }
  }
  // Un hueco solo está marcado para la recta final si la recta final ha empezado.
  if (s.closing < 0 && s.slots.some((sl) => sl && sl.final)) errs.push('hueco marcado sin recta final');
  return errs;
}
