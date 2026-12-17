/**
 * Motor de TOGRA: estado, jugadas legales y aplicación de jugadas.
 *
 * El estado es mutable (applyAction lo modifica) por rendimiento: la IA lo copia con
 * cloneState y simula miles de partidas. No depende de la interfaz ni de la IA.
 * Todas las reglas variables se leen de `state.setup.config`.
 */
import { CARD_TYPES, TERRITORIES, type Ability } from '../cards/catalog.ts';
import { OFFICIAL, configForPlayers, validateConfig, type RuleConfig } from '../rules/config.ts';
import { rngInt, shuffle } from './rng.ts';
import { compareScores, FACE_DOWN, FACE_DOWN_FLAT, scoreTypes, T_ABILITY, T_VALUE, type PileScore } from './scoring.ts';
import type { Action, EndReason, GameEvent, GameState, Pending, Setup, Slot } from './types.ts';

export interface GameOptions {
  numPlayers: number;
  config?: RuleConfig;
  seed?: number;
  /** Jugador inicial; al azar si se omite. */
  firstPlayer?: number;
  /** Guardar el registro de eventos (historial y estadísticas). */
  record?: boolean;
}

type EventBody = GameEvent extends infer E ? (E extends { turn: number } ? Omit<E, 'turn'> : never) : never;

function emit(s: GameState, ev: EventBody): void {
  if (s.events) s.events.push({ ...ev, turn: s.turn } as GameEvent);
}

export function buildSetup(rules: RuleConfig, numPlayers: number): Setup {
  // Los ajustes para 2 jugadores quedan resueltos aquí: el resto del motor solo ve la configuración efectiva.
  const config = configForPlayers(rules, numPlayers);
  const problems = validateConfig(config, numPlayers);
  if (problems.length) throw new Error(`Configuración no válida: ${problems.join(' ')}`);
  const cardType: number[] = [];
  CARD_TYPES.forEach((t, i) => {
    const copies = config.deck.copies[t.key] ?? t.copies;
    for (let k = 0; k < copies; k++) cardType.push(i);
  });
  const teamOf: number[] = [];
  for (let p = 0; p < numPlayers; p++) teamOf.push(config.teams ? p % 2 : p);
  return { config, numPlayers, cardType, teamOf };
}

function newSlot(territory: number, numPlayers: number): Slot {
  const piles: number[][] = [];
  for (let p = 0; p < numPlayers; p++) piles.push([]);
  return { territory, piles, challenge: -1, resolveAt: -1, lockOwner: -1, lockUntil: -1, lockCard: -1, deferred: -1, final: false };
}

/** Crea una partida nueva, reparte y deja al primer jugador listo para jugar. */
export function createGame(opts: GameOptions): GameState {
  const config = opts.config ?? OFFICIAL;
  const setup = buildSetup(config, opts.numPlayers);
  const n = opts.numPlayers;
  const s: GameState = {
    setup,
    hands: [],
    deck: [],
    discard: [],
    territoryDeck: [],
    slots: [],
    conquered: [],
    points: new Array<number>(n).fill(0),
    exchanged: new Array<number>(n).fill(0),
    exchangeCards: [],
    closing: -1,
    faceDown: setup.cardType.map(() => 0),
    hidden: setup.cardType.map(() => 0),
    current: 0,
    turn: 0,
    phase: 'play',
    pending: null,
    winners: [],
    reason: null,
    idle: 0,
    playsThisTurn: 0,
    keptThisTurn: 0,
    reshuffles: 0,
    inCycle: setup.cardType.map(() => 1),
    rng: (opts.seed ?? Math.floor(Math.random() * 0xffffffff)) >>> 0,
    events: opts.record ? [] : null,
  };

  // 1-2. Territorios: barajar y revelar (jugadores + 1). El mazo lleva `territoryCopies` cartas de cada territorio.
  const territoryCards: number[] = [];
  for (let k = 0; k < config.territoryCopies; k++) TERRITORIES.forEach((_, i) => territoryCards.push(i));
  s.territoryDeck = shuffle(territoryCards, s);
  const onTable = Math.min(config.territoriesOnTable[n], s.territoryDeck.length);
  for (let i = 0; i < onTable; i++) s.slots.push(newSlot(s.territoryDeck.pop()!, n));

  // 3-5. Influencia: barajar, repartir, resto como mazo.
  s.deck = shuffle(setup.cardType.map((_, i) => i), s);
  for (let p = 0; p < n; p++) {
    s.hands.push([]);
    s.conquered.push([]);
    s.exchangeCards.push([]);
  }
  for (let k = 0; k < config.handSize; k++) {
    for (let p = 0; p < n; p++) {
      const c = s.deck.pop();
      if (c !== undefined) s.hands[p].push(c);
    }
  }

  s.current = opts.firstPlayer ?? rngInt(s, n);
  // Compensación opcional por no salir primero (si es negativa, los demás empiezan con menos cartas).
  for (let k = 0; k < Math.abs(config.startCompensation); k++) {
    for (let i = 1; i < n; i++) {
      const hand = s.hands[(s.current + i) % n];
      if (config.startCompensation > 0) {
        const c = s.deck.pop();
        if (c !== undefined) hand.push(c);
      } else {
        const c = hand.pop();
        if (c !== undefined) s.deck.unshift(c);
      }
    }
  }
  emit(s, { e: 'start', first: s.current });
  beginTurn(s);
  return s;
}

function clonePending(p: Pending | null): Pending | null {
  if (!p) return null;
  return p.kind === 'scout' ? { ...p, revealed: p.revealed.slice() } : { ...p };
}

/** Copia profunda del estado. Por defecto la copia no registra eventos (uso de la IA). */
export function cloneState(s: GameState, keepEvents = false): GameState {
  return {
    setup: s.setup,
    hands: s.hands.map((h) => h.slice()),
    deck: s.deck.slice(),
    discard: s.discard.slice(),
    territoryDeck: s.territoryDeck.slice(),
    slots: s.slots.map((sl) => (sl ? { ...sl, piles: sl.piles.map((p) => p.slice()) } : null)),
    conquered: s.conquered.map((c) => c.slice()),
    points: s.points.slice(),
    exchanged: s.exchanged.slice(),
    exchangeCards: s.exchangeCards.map((c) => c.slice()),
    closing: s.closing,
    faceDown: s.faceDown.slice(),
    hidden: s.hidden.slice(),
    current: s.current,
    turn: s.turn,
    phase: s.phase,
    pending: clonePending(s.pending),
    winners: s.winners.slice(),
    reason: s.reason,
    idle: s.idle,
    playsThisTurn: s.playsThisTurn,
    keptThisTurn: s.keptThisTurn,
    reshuffles: s.reshuffles,
    inCycle: s.inCycle.slice(),
    rng: s.rng,
    events: keepEvents && s.events ? s.events.slice() : null,
  };
}

// ───────────────────────────── Consultas ─────────────────────────────

export function isOver(s: GameState): boolean {
  return s.phase === 'over';
}

/**
 * Jugador que debe decidir ahora: el jugador en turno, salvo cuando un rival reubica su carta desterrada.
 * (Si la reubicación viene de un Mensajero, el destino lo elige quien jugó el Mensajero.)
 */
export function toMove(s: GameState): number {
  return s.pending?.kind === 'relocate' && s.pending.by !== 'messenger' ? s.pending.player : s.current;
}

export function nextPlayer(s: GameState, p: number): number {
  return (p + 1) % s.setup.numPlayers;
}

/** Jugador anterior en el orden de turno ("el que está a tu derecha"). */
export function prevPlayer(s: GameState, p: number): number {
  return (p + s.setup.numPlayers - 1) % s.setup.numPlayers;
}

/** Número de jugadores con cartas en el territorio. */
export function participants(slot: Slot): number {
  let n = 0;
  for (const pile of slot.piles) if (pile.length) n++;
  return n;
}

/**
 * Jugador en cuyo turno se resuelve el desafío del hueco: justo antes de que juegue. Se deduce de `resolveAt`,
 * porque no siempre es el iniciador (desafío provocado por la carta de otro jugador, Heraldo).
 */
export function challengeResolver(s: GameState, slot: Slot): number {
  return (s.current + Math.max(0, slot.resolveAt - s.turn)) % s.setup.numPlayers;
}

/**
 * Jugadores que aún tienen un turno en el que pueden responder al desafío del hueco antes de que se resuelva,
 * en orden de turno y contando el turno en curso. No cuenta al iniciador ni los turnos en los que el territorio
 * seguirá bloqueado por un Candado que caduca solo (durante el bloqueo no se puede jugar allí ni afectarle).
 */
export function challengeResponders(s: GameState, slot: Slot): number[] {
  const out: number[] = [];
  if (slot.challenge < 0) return out;
  const n = s.setup.numPlayers;
  // Turnos, desde el actual, que el territorio pasará bloqueado: hasta que acabe el de `lockUntil`.
  const lockedTurns = slot.lockOwner >= 0 && slot.lockUntil >= 0 ? ((slot.lockUntil - s.current + n) % n) + 1 : 0;
  for (let k = lockedTurns; s.turn + k < slot.resolveAt; k++) {
    const p = (s.current + k) % n;
    if (p !== slot.challenge && !out.includes(p)) out.push(p);
  }
  return out;
}

/** ¿Puede el jugador tener una carta más en este hueco? (bloqueo, tope de cartas y tope de jugadores) */
export function canPlayIn(s: GameState, slot: Slot | null, player: number): boolean {
  if (!slot || slot.lockOwner >= 0) return false;
  const cfg = s.setup.config;
  const mine = slot.piles[player].length;
  if (mine >= cfg.cardsPerTerritory) return false;
  if (mine === 0 && participants(slot) >= cfg.maxPlayersPerTerritory) return false;
  return true;
}

/** Superioridad en un territorio: tener cartas allí y más que cualquier otro jugador. */
export function isAhead(slot: Slot, player: number): boolean {
  const mine = slot.piles[player].length;
  if (mine === 0) return false;
  for (let p = 0; p < slot.piles.length; p++) if (p !== player && slot.piles[p].length >= mine) return false;
  return true;
}

/** ¿Puede el jugador jugar esta carta de su mano en este hueco? Añade a canPlayIn la restricción del Candado. */
export function canPlayCard(s: GameState, slot: Slot | null, player: number, card: number): boolean {
  if (!slot || !canPlayIn(s, slot, player)) return false;
  const rule = s.setup.config.abilities.lock;
  if (rule.onlyWhenBehind && rule.behindBy === 'cards' && !rule.playableWhenAhead && T_ABILITY[s.setup.cardType[card]] === 'lock' && isAhead(slot, player)) {
    return false;
  }
  return true;
}

/** Territorios conquistados por el equipo del jugador (o por él si no hay equipos). */
export function teamTerritories(s: GameState, player: number): number {
  const team = s.setup.teamOf[player];
  let total = 0;
  for (let p = 0; p < s.setup.numPlayers; p++) if (s.setup.teamOf[p] === team) total += s.conquered[p].length;
  return total;
}

/** Puntos de victoria del equipo del jugador. */
export function teamPoints(s: GameState, player: number): number {
  const team = s.setup.teamOf[player];
  let total = 0;
  for (let p = 0; p < s.setup.numPlayers; p++) if (s.setup.teamOf[p] === team) total += s.points[p];
  return total;
}

/** Territorios que el equipo del jugador ha obtenido canjeando puntos en su turno. */
export function teamExchanged(s: GameState, player: number): number {
  const team = s.setup.teamOf[player];
  let total = 0;
  for (let p = 0; p < s.setup.numPlayers; p++) if (s.setup.teamOf[p] === team) total += s.exchanged[p];
  return total;
}

/** ¿El canje se hace en el turno (y no solo)? */
function exchangeInTurn(cfg: RuleConfig): boolean {
  return cfg.victory.mode === 'hybrid' && cfg.victory.exchangeTiming === 'turn';
}

/** ¿Puede el jugador en turno canjear puntos ahora? Solo al empezar su turno, antes de jugar carta. */
export function canExchange(s: GameState): boolean {
  const cfg = s.setup.config;
  return s.phase !== 'over' && !s.pending && s.playsThisTurn === 0 && exchangeInTurn(cfg) && s.points[s.current] >= cfg.victory.exchange;
}

/** Meta de la partida, en la unidad del modo de victoria (territorios o puntos). */
export function victoryTarget(cfg: RuleConfig): number {
  return cfg.victory.mode === 'points' ? cfg.victory.points : cfg.territoriesToWin;
}

/** Marcador del equipo del jugador en la unidad del modo de victoria. */
export function victoryScore(s: GameState, player: number): number {
  const v = s.setup.config.victory;
  if (v.mode === 'points') return teamPoints(s, player);
  if (v.mode === 'hybrid') {
    // Con el canje en el turno solo cuentan los territorios ya canjeados; los puntos sueltos, no.
    if (v.exchangeTiming === 'turn') return teamTerritories(s, player) + teamExchanged(s, player);
    return teamTerritories(s, player) + Math.floor(teamPoints(s, player) / v.exchange);
  }
  return teamTerritories(s, player);
}

/** Avance hacia la victoria entre 0 y 1 (continuo: cuenta los puntos aún no canjeados). */
export function progress(s: GameState, player: number): number {
  const cfg = s.setup.config;
  const v = cfg.victory;
  if (v.mode === 'points') return teamPoints(s, player) / v.points;
  if (v.mode === 'hybrid') return (teamTerritories(s, player) + teamExchanged(s, player) + teamPoints(s, player) / v.exchange) / cfg.territoriesToWin;
  return teamTerritories(s, player) / cfg.territoriesToWin;
}

/** Tipos de las cartas de una pila tal como puntúan (las cartas boca abajo son FACE_DOWN). */
export function pileTypes(s: GameState, slot: Slot, player: number): number[] {
  const ct = s.setup.cardType;
  const flat = s.setup.config.hidden.worth === 'flat';
  return slot.piles[player].map((c) => (s.faceDown[c] ? FACE_DOWN : flat && s.hidden[c] ? FACE_DOWN_FLAT : ct[c]));
}

/** Valor de una carta en la mesa (el de una carta boca abajo lo fija la configuración). */
export function tableValue(s: GameState, card: number): number {
  const cfg = s.setup.config;
  if (s.faceDown[card]) return cfg.abilities.flip.faceDownPoints;
  if (s.hidden[card] && cfg.hidden.worth === 'flat') return cfg.hidden.flatPoints;
  return T_VALUE[s.setup.cardType[card]];
}

/** Puntuación actual de la pila de un jugador en un hueco. */
export function scorePile(s: GameState, slot: Slot, player: number): PileScore {
  return scoreTypes(s.setup.config, pileTypes(s, slot, player), TERRITORIES[slot.territory].city, player);
}

export interface Standing {
  scores: PileScore[];
  winner: number;
  tiebreak: null | 'base' | 'local' | 'initiator' | 'order';
}

/**
 * Clasificación de un territorio si se resolviera ahora con `initiator` como iniciador.
 * winner = -1 si nadie puede puntuar.
 */
export function standing(s: GameState, slot: Slot, initiator: number): Standing {
  const cfg = s.setup.config;
  const n = s.setup.numPlayers;
  const minCards = Math.max(1, cfg.scoring.minCardsToScore);
  const scores: PileScore[] = [];
  for (let p = 0; p < n; p++) {
    if (slot.piles[p].length >= minCards) scores.push(scorePile(s, slot, p));
  }
  if (!scores.length) return { scores, winner: -1, tiebreak: null };
  scores.sort(compareScores);
  const top = scores[0];
  if (scores.length === 1 || compareScores(top, scores[1]) !== 0) {
    let tiebreak: Standing['tiebreak'] = null;
    if (scores.length > 1 && scores[1].total === top.total) {
      tiebreak = scores[1].base === top.base ? 'local' : 'base';
    }
    return { scores, winner: top.player, tiebreak };
  }
  // Empate total: gana el iniciador si está entre los empatados; si no, el más próximo a él en orden de turno.
  const tied = scores.filter((x) => compareScores(top, x) === 0).map((x) => x.player);
  if (initiator >= 0 && tied.includes(initiator)) return { scores, winner: initiator, tiebreak: 'initiator' };
  const from = initiator >= 0 ? initiator : 0;
  let best = tied[0];
  let bestDist = Infinity;
  for (const p of tied) {
    const d = (p - from + n) % n;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { scores, winner: best, tiebreak: 'order' };
}

// ─────────────────────────── Jugadas legales ───────────────────────────

/** Clave estable de una jugada basada en tipos de carta (no en cartas físicas). La usa la IA. */
export function actionKey(s: GameState, a: Action): number {
  const ct = s.setup.cardType;
  // Objetivo en mesa: hueco, dueño, tipo y si está boca abajo. De una carta tapada no se conoce el tipo.
  const target = (slot: number, owner: number, card: number): number =>
    ((slot * 8 + owner) * 32 + (s.hidden[card] ? 31 : ct[card])) * 2 + (s.faceDown[card] ? 1 : 0);
  switch (a.type) {
    case 'play':
      return 1_000_000 + (ct[a.card] * 8 + a.slot) * 2 + (a.hidden ? 1 : 0);
    case 'move':
      return 2_000_000 + target(a.from, a.owner, a.card);
    case 'steal':
      return 3_000_000 + target(a.slot, a.owner, a.card);
    case 'keep':
      return 4_000_000 + ct[a.card];
    case 'use':
      return 5_000_000 + (a.use ? 1 : 0);
    case 'declare':
      return 6_000_000 + (a.declare ? 1 : 0);
    case 'flip':
      return 7_000_000 + target(a.slot, a.owner, a.card);
    case 'exile':
      return 8_000_000 + target(a.slot, a.owner, a.card);
    case 'relocate':
      return 9_000_000 + a.to;
    case 'withdraw':
      return 10_000_000 + a.slot;
    case 'skip':
      return 11_000_000;
    case 'exchange':
      return 12_000_000;
    case 'pass':
      return 13_000_000;
  }
}

/** Territorios de los que el jugador en turno puede retirarse. */
export function withdrawActions(s: GameState): Action[] {
  const rule = s.setup.config.withdraw;
  const out: Action[] = [];
  if (rule.mode === 'off') return out;
  const p = s.current;
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot || slot.lockOwner >= 0) continue; // un territorio bloqueado no se toca
    if (slot.piles[p].length < rule.minCards) continue;
    if (slot.challenge >= 0 && !rule.inChallenge) continue;
    out.push({ type: 'withdraw', slot: i });
  }
  return out;
}

/** Puntos que daría retirarse ahora de un hueco. */
export function withdrawGain(s: GameState, slot: Slot, player: number): number {
  const rule = s.setup.config.withdraw;
  if (rule.mode !== 'points') return 0;
  if (rule.points === 'cards') return slot.piles[player].length;
  const total = scorePile(s, slot, player).total;
  return rule.points === 'half' ? Math.floor(total / 2) : total;
}

/** Cartas tapadas que tiene un jugador en un hueco. */
export function hiddenCount(s: GameState, slot: Slot, player: number): number {
  let k = 0;
  for (const c of slot.piles[player]) if (s.hidden[c]) k++;
  return k;
}

/** ¿Puede el jugador jugar una carta tapada en ese hueco? */
export function canPlayHidden(s: GameState, slot: Slot | null, player: number): boolean {
  const rule = s.setup.config.hidden;
  return rule.enabled && !!slot && canPlayIn(s, slot, player) && hiddenCount(s, slot, player) < rule.maxPerPile;
}

function playActions(s: GameState): Action[] {
  const out: Action[] = [];
  const p = s.current;
  const open: number[] = [];
  for (let i = 0; i < s.slots.length; i++) if (canPlayIn(s, s.slots[i], p)) open.push(i);
  if (!open.length) return out;
  const ct = s.setup.cardType;
  let seen = 0;
  for (const card of s.hands[p]) {
    const bit = 1 << ct[card];
    if (seen & bit) continue; // las copias de una misma carta son equivalentes
    seen |= bit;
    for (const slot of open) {
      if (canPlayCard(s, s.slots[slot], p, card)) out.push({ type: 'play', card, slot });
      // Tapada no se enseña, así que no hay restricción que comprobar (ni habilidad que aplicar).
      if (canPlayHidden(s, s.slots[slot], p)) out.push({ type: 'play', card, slot, hidden: true });
    }
  }
  return out;
}

/** Todo lo que puede hacer el jugador al empezar su turno: jugar una carta o, si existe, retirarse. */
function turnActions(s: GameState): Action[] {
  const out = playActions(s);
  if (s.setup.config.withdraw.mode !== 'off') for (const a of withdrawActions(s)) out.push(a);
  return out;
}

/**
 * Recorre las cartas elegibles de una pila sin repetir cartas equivalentes
 * (mismo tipo y misma cara). Con `topOnly` solo considera la carta superior.
 * Las cartas tapadas solo se visitan si `hiddenOk`.
 */
function eachDistinct(s: GameState, pile: readonly number[], topOnly: boolean, visit: (card: number) => void, hiddenOk = false): void {
  const ct = s.setup.cardType;
  let seenUp = 0;
  let seenDown = 0;
  const start = topOnly ? pile.length - 1 : 0;
  for (let k = pile.length - 1; k >= start && k >= 0; k--) {
    const card = pile[k];
    if (s.hidden[card]) {
      if (hiddenOk) visit(card);
      continue;
    }
    const bit = 1 << ct[card];
    if (s.faceDown[card]) {
      if (seenDown & bit) continue;
      seenDown |= bit;
    } else {
      if (seenUp & bit) continue;
      seenUp |= bit;
    }
    visit(card);
  }
}

/**
 * Candado que se puede quitar de un hueco bloqueado: solo existe con el bloqueo «hasta que lo quiten»,
 * y solo mientras esa carta sea la última de la pila de quien lo puso. -1 si no hay.
 */
function removableLock(s: GameState, slot: Slot): number {
  if (slot.lockOwner < 0 || s.setup.config.abilities.lock.duration !== 'untilRemoved') return -1;
  const pile = slot.piles[slot.lockOwner];
  return pile.length && pile[pile.length - 1] === slot.lockCard ? slot.lockCard : -1;
}

/** Movimientos posibles de un Mensajero jugado en el hueco `destIdx`. */
export function messengerMoves(s: GameState, destIdx: number): Action[] {
  const cfg = s.setup.config;
  const rule = cfg.abilities.messenger;
  const dest = s.slots[destIdx]!;
  const destPlayers = participants(dest);
  const out: Action[] = [];
  if (rule.destination === 'any') {
    // Destino libre: primero se elige la carta (aquí) y después a qué territorio va (relocate).
    // El propio Mensajero, que es la última carta de quien lo juega en este hueco, no se mueve a sí mismo.
    const mine = dest.piles[s.current];
    const self = mine[mine.length - 1];
    for (let i = 0; i < s.slots.length; i++) {
      const slot = s.slots[i];
      if (!slot) continue;
      const lockCard = removableLock(s, slot);
      if (slot.lockOwner >= 0 && lockCard < 0) continue;
      for (let owner = 0; owner < s.setup.numPlayers; owner++) {
        if (rule.ownOnly && owner !== s.current) continue;
        if (lockCard >= 0 && owner !== slot.lockOwner) continue;
        if (!slot.piles[owner].length || !relocateTargets(s, owner, i).length) continue;
        eachDistinct(
          s,
          slot.piles[owner],
          rule.uncoveredOnly,
          (card) => {
            if (card === self || (lockCard >= 0 && card !== lockCard)) return;
            if (s.hidden[card] || tableValue(s, card) <= rule.maxValue) out.push({ type: 'move', card, from: i, owner });
          },
          !cfg.hidden.protected || owner === s.current,
        );
      }
    }
    return out;
  }
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (i === destIdx || !slot) continue;
    // Un territorio bloqueado no se ve afectado; si el bloqueo no caduca, solo se puede mover su Candado.
    const lockCard = removableLock(s, slot);
    if (slot.lockOwner >= 0 && lockCard < 0) continue;
    for (let owner = 0; owner < s.setup.numPlayers; owner++) {
      if (rule.ownOnly && owner !== s.current) continue;
      if (lockCard >= 0 && owner !== slot.lockOwner) continue;
      const pile = slot.piles[owner];
      if (!pile.length) continue;
      const inDest = dest.piles[owner].length;
      if (inDest >= cfg.cardsPerTerritory) continue;
      if (inDest === 0 && destPlayers >= cfg.maxPlayersPerTerritory) continue;
      // Una carta tapada se mueve a ciegas: no se sabe su valor, así que el límite no se le aplica.
      eachDistinct(
        s,
        pile,
        rule.uncoveredOnly,
        (card) => {
          if (lockCard >= 0 && card !== lockCard) return;
          if (s.hidden[card] || tableValue(s, card) <= rule.maxValue) out.push({ type: 'move', card, from: i, owner });
        },
        !cfg.hidden.protected,
      );
    }
  }
  return out;
}

/** Cartas que puede descartar un Ladrón. `thiefCard` es el propio Ladrón recién jugado. */
export function thiefTargets(s: GameState, thiefCard: number): Action[] {
  const rule = s.setup.config.abilities.thief;
  const out: Action[] = [];
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot) continue;
    const lockCard = removableLock(s, slot);
    if (slot.lockOwner >= 0 && lockCard < 0) continue;
    for (let owner = 0; owner < s.setup.numPlayers; owner++) {
      if (lockCard >= 0 && owner !== slot.lockOwner) continue;
      eachDistinct(
        s,
        slot.piles[owner],
        rule.uncoveredOnly,
        (card) => {
          if (lockCard >= 0 && card !== lockCard) return;
          if (card === thiefCard && !rule.canTargetSelf) return;
          out.push({ type: 'steal', card, slot: i, owner });
        },
        !s.setup.config.hidden.protected,
      );
    }
  }
  return out;
}

/** Cartas a las que puede dar la vuelta un Volteador (cualquiera menos él mismo). */
export function flipTargets(s: GameState, flipCard: number): Action[] {
  const rule = s.setup.config.abilities.flip;
  const out: Action[] = [];
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot || slot.lockOwner >= 0) continue;
    for (let owner = 0; owner < s.setup.numPlayers; owner++) {
      // Si las tapadas valen un número fijo, una tapada es una carta boca abajo más: se le puede dar la vuelta.
      eachDistinct(
        s,
        slot.piles[owner],
        rule.uncoveredOnly,
        (card) => {
          if (card !== flipCard) out.push({ type: 'flip', card, slot: i, owner });
        },
        s.setup.config.hidden.worth === 'flat',
      );
    }
  }
  return out;
}

/** Cartas de rivales que puede desterrar un Alguacil. */
export function exileTargets(s: GameState): Action[] {
  const rule = s.setup.config.abilities.exile;
  const team = s.setup.teamOf[s.current];
  const out: Action[] = [];
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot || slot.lockOwner >= 0) continue;
    for (let owner = 0; owner < s.setup.numPlayers; owner++) {
      if (s.setup.teamOf[owner] === team) continue;
      eachDistinct(
        s,
        slot.piles[owner],
        rule.uncoveredOnly,
        (card) => {
          if (tableValue(s, card) <= rule.maxValue) out.push({ type: 'exile', card, slot: i, owner });
        },
        s.setup.config.hidden.worth === 'flat', // una tapada de valor fijo tiene un valor conocido
      );
    }
  }
  return out;
}

/** Huecos a los que el dueño puede llevar una carta desterrada del hueco `from`. */
export function relocateTargets(s: GameState, owner: number, from: number): Action[] {
  const out: Action[] = [];
  for (let i = 0; i < s.slots.length; i++) {
    if (i !== from && canPlayIn(s, s.slots[i], owner)) out.push({ type: 'relocate', to: i });
  }
  return out;
}

/** Jugadas legales de quien debe decidir (ver toMove). Vacío si la partida ha terminado. */
export function legalActions(s: GameState): Action[] {
  if (s.phase === 'over') return [];
  const pend = s.pending;
  if (!pend) {
    const out = turnActions(s);
    if (canExchange(s)) {
      // Canjear es voluntario: quien no puede jugar ninguna carta también puede pasar sin canjear.
      if (!out.length) out.push({ type: 'pass' });
      out.push({ type: 'exchange' });
    }
    return out;
  }
  switch (pend.kind) {
    case 'useAbility':
      return [
        { type: 'use', use: true },
        { type: 'use', use: false },
      ];
    case 'messenger':
      return messengerMoves(s, pend.slot);
    case 'thief':
      return thiefTargets(s, pend.card);
    case 'scout': {
      const out: Action[] = [];
      let seen = 0;
      for (const card of pend.revealed) {
        const bit = 1 << s.setup.cardType[card];
        if (seen & bit) continue;
        seen |= bit;
        out.push({ type: 'keep', card });
      }
      return out;
    }
    case 'flip':
      return flipTargets(s, pend.card);
    case 'exile':
      return exileTargets(s);
    case 'relocate':
      return relocateTargets(s, pend.player, pend.from);
    case 'declare':
      return [
        { type: 'declare', declare: true },
        { type: 'declare', declare: false },
      ];
    case 'extraPlay': {
      const out = playActions(s).filter((a) => a.type === 'play' && a.slot === pend.slot);
      out.push({ type: 'skip' });
      return out;
    }
  }
}

/**
 * Jugadas entre las que elige una IA. Son las legales, salvo que pueda canjear: entonces solo canjea.
 * Canjear nunca perjudica (los puntos no sirven para otra cosa y el turno sigue), así que no se busca.
 */
export function decisionActions(s: GameState): Action[] {
  if (canExchange(s)) return [{ type: 'exchange' }];
  return legalActions(s);
}

/** ¿Es legal esta jugada? Compara por contenido, no por referencia. */
export function isLegal(s: GameState, a: Action): boolean {
  const key = actionKey(s, a);
  return legalActions(s).some((b) => actionKey(s, b) === key);
}

// ─────────────────────────── Aplicar jugadas ───────────────────────────

function toDiscard(s: GameState, card: number): void {
  s.faceDown[card] = 0;
  s.hidden[card] = 0;
  s.discard.push(card);
}

function reshuffle(s: GameState): void {
  if (!s.setup.config.deck.reshuffleDiscard || !s.discard.length) return;
  s.deck = s.discard;
  s.discard = [];
  shuffle(s.deck, s);
  s.reshuffles++;
  // Los descartes eran públicos: todo el mundo sabe qué cartas forman el mazo nuevo.
  s.inCycle.fill(0);
  for (const c of s.deck) s.inCycle[c] = 1;
  emit(s, { e: 'reshuffle', count: s.deck.length });
}

function drawCard(s: GameState, p: number): boolean {
  if (!s.deck.length) reshuffle(s);
  const c = s.deck.pop();
  if (c === undefined) return false;
  s.hands[p].push(c);
  emit(s, { e: 'draw', player: p, card: c });
  return true;
}

function finish(s: GameState, winners: number[], reason: EndReason): void {
  s.phase = 'over';
  s.pending = null;
  s.winners = winners;
  s.reason = reason;
  emit(s, { e: 'over', winners, reason });
}

/** Jugadores de los equipos mejor situados: por marcador y, a igualdad, por avance continuo. */
function leaders(s: GameState): number[] {
  const n = s.setup.numPlayers;
  let best = -Infinity;
  let bestProgress = -Infinity;
  for (let p = 0; p < n; p++) {
    const score = victoryScore(s, p);
    const prog = progress(s, p);
    if (score > best || (score === best && prog > bestProgress + 1e-9)) {
      best = score;
      bestProgress = prog;
    }
  }
  const out: number[] = [];
  for (let p = 0; p < n; p++) {
    if (victoryScore(s, p) === best && Math.abs(progress(s, p) - bestProgress) < 1e-9) out.push(p);
  }
  return out;
}

/** Fin sin alcanzar la meta: gana quien vaya por delante; si hay igualdad, empatan. */
function finishByMajority(s: GameState, reason: EndReason): void {
  // Con el recuento final, la mesa solo se cuenta cuando alguien llega a la meta.
  if (!s.setup.config.victory.settleTable) finalExchange(s);
  finish(s, leaders(s), reason);
}

/**
 * Recuento final (variante): antes de decidir quién gana se cuenta la mesa. Los desafíos abiertos se
 * resuelven en el acto, como cualquier otro; en los territorios sin desafío nadie conquista y cada jugador
 * suma el valor de sus cartas, sin bonos; y por último se canjean solos los puntos que alcancen.
 * `first` es quien ha llegado a la meta (-1 si la partida acaba por otro motivo).
 */
function settleTable(s: GameState, first: number): void {
  const n = s.setup.numPlayers;
  const open: number[] = [];
  for (let i = 0; i < s.slots.length; i++) if (s.slots[i] && s.slots[i]!.challenge >= 0) open.push(i);
  emit(s, { e: 'closing', player: first, slots: open, territories: open.map((i) => s.slots[i]!.territory), settle: true });
  for (const i of open) resolveChallenge(s, i, true);
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot) continue;
    const gains = new Array<number>(n).fill(0);
    for (let p = 0; p < n; p++) for (const c of slot.piles[p]) gains[p] += tableValue(s, c);
    if (!gains.some((g) => g > 0)) continue;
    for (let p = 0; p < n; p++) s.points[p] += gains[p];
    emit(s, { e: 'tally', slot: i, territory: slot.territory, gains });
  }
  finalExchange(s, true);
}

/**
 * Canje automático al acabar la partida (variante): quien tiene puntos suficientes sin canjear los
 * cambia por territorios antes de decidir quién gana.
 */
function finalExchange(s: GameState, force = false): void {
  const cfg = s.setup.config;
  if (!(force || cfg.victory.finalExchange) || !exchangeInTurn(cfg)) return;
  for (let p = 0; p < s.setup.numPlayers; p++) {
    while (s.points[p] >= cfg.victory.exchange) exchangePoints(s, p, true);
  }
}

/**
 * Un canje: el jugador cambia los puntos del canje por un territorio. Con `exchangeTakesTerritory` coge además
 * la carta de arriba del mazo de territorios; si el mazo está agotado, el canje cuenta igual, sin carta.
 * `auto`: canje automático al acabar la partida.
 */
function exchangePoints(s: GameState, p: number, auto: boolean): void {
  const cfg = s.setup.config;
  s.points[p] -= cfg.victory.exchange;
  s.exchanged[p]++;
  const territory = cfg.victory.exchangeTakesTerritory ? s.territoryDeck.pop() : undefined;
  if (territory !== undefined) s.exchangeCards[p].push(territory);
  emit(s, {
    e: 'exchange',
    player: p,
    spent: cfg.victory.exchange,
    left: s.points[p],
    exchanged: s.exchanged[p],
    ...(auto ? { auto: true } : {}),
    ...(territory !== undefined ? { territory } : {}),
  });
}

/** Comprueba la victoria tras resolverse un desafío que ganó `lastWinner`. */
function checkVictory(s: GameState, lastWinner: number): void {
  const cfg = s.setup.config;
  const target = victoryTarget(cfg);
  const n = s.setup.numPlayers;
  let reached = false;
  for (let p = 0; p < n; p++) if (victoryScore(s, p) >= target) reached = true;
  if (!reached) return;
  if (cfg.victory.settleTable) {
    // Recuento final: se cuenta la mesa y gana quien quede por delante; si hay empate, quien llegó primero a la meta.
    const first = victoryScore(s, lastWinner) >= target ? lastWinner : leaders(s)[0];
    settleTable(s, first);
    let best = leaders(s);
    const tied = new Set(best.map((p) => s.setup.teamOf[p]));
    if (tied.size > 1 && tied.has(s.setup.teamOf[first])) best = best.filter((p) => s.setup.teamOf[p] === s.setup.teamOf[first]);
    finish(s, best, cfg.victory.mode === 'points' ? 'points' : 'conquest');
    return;
  }
  if (cfg.victory.finishOpenChallenges) {
    if (s.closing < 0) {
      // Alguien llega a la meta con otros desafíos proclamados: la partida sigue hasta que se resuelvan.
      const open: number[] = [];
      for (let i = 0; i < s.slots.length; i++) if (s.slots[i] && s.slots[i]!.challenge >= 0) open.push(i);
      if (open.length) {
        s.closing = victoryScore(s, lastWinner) >= target ? lastWinner : leaders(s)[0];
        for (const i of open) s.slots[i]!.final = true;
        emit(s, { e: 'closing', player: s.closing, slots: open, territories: open.map((i) => s.slots[i]!.territory) });
        return;
      }
    } else {
      if (s.slots.some((sl) => sl && sl.final && sl.challenge >= 0)) return;
      // Resueltos todos: gana quien va por delante (territorios y, a igualdad, puntos); si sigue el empate, quien llegó primero.
      finalExchange(s);
      let best = leaders(s);
      const tied = new Set(best.map((p) => s.setup.teamOf[p]));
      if (tied.size > 1 && tied.has(s.setup.teamOf[s.closing])) best = best.filter((p) => s.setup.teamOf[p] === s.setup.teamOf[s.closing]);
      finish(s, best, cfg.victory.mode === 'points' ? 'points' : 'conquest');
      return;
    }
  }
  finalExchange(s);
  let winners = leaders(s);
  // Si varios equipos llegan igualados, gana el del jugador que acaba de conquistar.
  const teams = new Set(winners.map((p) => s.setup.teamOf[p]));
  if (teams.size > 1 && teams.has(s.setup.teamOf[lastWinner])) {
    winners = winners.filter((p) => s.setup.teamOf[p] === s.setup.teamOf[lastWinner]);
  }
  finish(s, winners, cfg.victory.mode === 'points' ? 'points' : 'conquest');
}

function declareChallenge(
  s: GameState,
  slotIdx: number,
  initiator: number,
  by: 'play' | 'move' | 'lockExpiry' | 'herald',
  resolveAt: number,
): void {
  const slot = s.slots[slotIdx]!;
  slot.challenge = initiator;
  slot.resolveAt = resolveAt;
  if (s.events) {
    const leader = standing(s, slot, initiator).winner;
    emit(s, { e: 'challenge', initiator, slot: slotIdx, territory: slot.territory, by, actor: s.current, leader, resolveAt });
  }
}

/**
 * Resuelve el desafío de un hueco: puntúa, adjudica el territorio y repone.
 * `settling`: se resuelve dentro del recuento final, que decide después quién gana.
 */
function resolveChallenge(s: GameState, slotIdx: number, settling = false): void {
  const slot = s.slots[slotIdx]!;
  const cfg = s.setup.config;
  const n = s.setup.numPlayers;
  const initiator = slot.challenge;
  const result = standing(s, slot, initiator);
  let winner = result.winner;

  if (winner < 0) {
    if (cfg.scoring.noScorer === 'initiator') {
      winner = initiator;
    } else {
      const cleared = cfg.scoring.noScorer === 'clear';
      if (cleared) {
        for (const pile of slot.piles) {
          for (const c of pile) toDiscard(s, c);
          pile.length = 0;
        }
      }
      slot.challenge = -1;
      slot.resolveAt = -1;
      slot.final = false;
      emit(s, { e: 'failed', slot: slotIdx, territory: slot.territory, initiator, cleared });
      // Si era el último desafío que se esperaba para acabar la partida, acaba ahora.
      if (!settling && s.closing >= 0) checkVictory(s, s.closing);
      return;
    }
  }

  // Puntos de victoria (solo cuentan en los modos por puntos y con canje).
  const gains = new Array<number>(n).fill(0);
  const rule = cfg.points;
  for (const sc of result.scores) {
    const isWinner = sc.player === winner;
    if (rule.strength === 'all' || (rule.strength === 'winner' && isWinner) || (rule.strength === 'losers' && !isWinner)) gains[sc.player] += sc.total;
  }
  gains[winner] += rule.winnerBonus;
  if (rule.secondBonus > 0) {
    const second = result.scores.find((sc) => sc.player !== winner);
    if (second) gains[second.player] += rule.secondBonus;
  }
  for (let p = 0; p < n; p++) s.points[p] += gains[p];

  if (s.events) {
    emit(s, {
      e: 'resolve',
      slot: slotIdx,
      territory: slot.territory,
      initiator,
      scores: result.scores,
      piles: slot.piles.map((p) => p.slice()),
      // Boca abajo al resolverse: las volteadas y, si las tapadas valen un número fijo, también las tapadas.
      faceDown: slot.piles.flat().filter((c) => s.faceDown[c] || (cfg.hidden.worth === 'flat' && s.hidden[c])),
      winner,
      tiebreak: result.tiebreak,
      gains,
    });
  }

  // Conquista: el ganador se queda el territorio y se descartan todas las cartas jugadas en él.
  s.conquered[winner].push(slot.territory);
  emit(s, { e: 'conquer', player: winner, territory: slot.territory, slot: slotIdx });
  const losers: number[] = [];
  for (let k = 1; k <= n; k++) {
    const p = (winner + k) % n;
    if (p !== winner && slot.piles[p].length) losers.push(p);
  }
  for (const pile of slot.piles) for (const c of pile) toDiscard(s, c);
  // Consuelo (variante): quien ha perdido cartas en el territorio roba.
  for (let k = 0; k < cfg.challenge.loserDraws; k++) for (const p of losers) drawCard(s, p);

  // Reposición.
  const next = s.territoryDeck.pop();
  if (next === undefined) {
    s.slots[slotIdx] = null;
  } else {
    s.slots[slotIdx] = newSlot(next, n);
    emit(s, { e: 'refill', slot: slotIdx, territory: next });
  }

  if (settling) return;
  checkVictory(s, winner);
  if (s.phase !== 'over' && s.slots.every((sl) => sl === null)) finishByMajority(s, 'territoriesExhausted');
}

/** Levanta el bloqueo de un hueco y, si había un desafío aplazado por el Candado, lo proclama. */
function unlock(s: GameState, i: number): void {
  const slot = s.slots[i]!;
  const p = s.current;
  const n = s.setup.numPlayers;
  slot.lockOwner = -1;
  slot.lockUntil = -1;
  slot.lockCard = -1;
  emit(s, { e: 'unlock', slot: i, territory: slot.territory });
  if (slot.deferred >= 0) {
    const d = slot.deferred;
    slot.deferred = -1;
    // El desafío aplazado por el Candado se proclama al levantarse el bloqueo y se resuelve una ronda
    // después del próximo turno de su iniciador, para que cada rival tenga su turno de respuesta.
    if (slot.challenge < 0 && slot.piles[d].length >= s.setup.config.cardsPerTerritory) {
      const wait = (d - nextPlayer(s, p) + n) % n;
      declareChallenge(s, i, d, 'lockExpiry', s.turn + 1 + wait + n * s.setup.config.challenge.responseRounds);
    }
  }
}

/** Cierra el turno: expiran candados, pasa el turno. */
function advance(s: GameState): void {
  const p = s.current;
  for (let i = 0; i < s.slots.length; i++) {
    const slot = s.slots[i];
    if (!slot || slot.lockOwner < 0 || slot.lockUntil !== p) continue;
    unlock(s, i);
  }
  s.current = nextPlayer(s, p);
  s.turn++;
}

/**
 * Inicio de turno: se resuelven los desafíos que vencen (los que tienen este turno como `resolveAt`;
 * lo normal es "justo antes del siguiente turno de quien lo inició") y, si el jugador no puede jugar
 * ninguna carta, pasa (robando si puede).
 */
function beginTurn(s: GameState): void {
  for (;;) {
    if (s.turn >= s.setup.config.maxTurns) {
      finishByMajority(s, 'turnLimit');
      return;
    }
    for (let i = 0; i < s.slots.length; i++) {
      const slot = s.slots[i];
      if (slot && slot.challenge >= 0 && s.turn >= slot.resolveAt) {
        resolveChallenge(s, i);
        if (s.phase === 'over') return;
      }
    }
    s.pending = null;
    s.phase = 'play';
    // Aunque no pueda jugar carta, si puede canjear decide él (y pasa después).
    if (turnActions(s).length || canExchange(s)) return;
    if (!passTurn(s)) return;
  }
}

/** El jugador en turno no puede jugar ninguna carta: pasa, robando si puede. false si la partida acaba. */
function passTurn(s: GameState): boolean {
  const p = s.current;
  emit(s, { e: 'pass', player: p });
  if (drawCard(s, p)) s.idle = 0;
  else s.idle++;
  if (s.idle >= s.setup.numPlayers) {
    finishByMajority(s, 'stalemate');
    return false;
  }
  advance(s);
  return true;
}

/** Paso 4 del turno: robar, y turno del siguiente. */
function endTurn(s: GameState): void {
  s.pending = null;
  // Se roba una carta; con la respuesta de dos cartas, tantas como se hayan jugado.
  // Si el Ojeador sustituye al robo, cada carta que se quedó cuenta como una ya robada.
  const draws = Math.max(0, Math.max(1, s.playsThisTurn) - s.keptThisTurn);
  s.playsThisTurn = 0;
  s.keptThisTurn = 0;
  for (let k = 0; k < draws; k++) drawCard(s, s.current);
  advance(s);
  beginTurn(s);
}

/**
 * Respuesta con varias cartas: si el jugador acaba de jugar en un hueco desafiado por un rival y aún
 * puede jugar allí, se le ofrece jugar otra carta en ese mismo hueco. Devuelve true si queda pendiente.
 */
function offerExtraPlay(s: GameState, slotIdx: number): boolean {
  const cfg = s.setup.config;
  const p = s.current;
  if (cfg.challenge.responseCards <= 1 || s.playsThisTurn < 1 || s.playsThisTurn >= cfg.challenge.responseCards) return false;
  const slot = s.slots[slotIdx];
  if (!slot || slot.challenge < 0 || s.setup.teamOf[slot.challenge] === s.setup.teamOf[p]) return false;
  if (!canPlayIn(s, slot, p)) return false;
  s.phase = 'decide';
  s.pending = { kind: 'extraPlay', slot: slotIdx };
  if (legalActions(s).length <= 1) {
    // No tiene carta que pueda jugar allí.
    s.pending = null;
    s.phase = 'play';
    return false;
  }
  return true;
}

/**
 * Paso 3 del turno: comprobar si se proclama un desafío en el territorio donde se ha jugado.
 * `fast` indica que la carta jugada es un Heraldo.
 */
function afterAbility(s: GameState, slotIdx: number, movedOwner: number, fast = false): void {
  s.pending = null;
  const cfg = s.setup.config;
  const n = s.setup.numPlayers;
  const slot = s.slots[slotIdx]!;
  const p = s.current;
  if (slot.challenge < 0 && slot.piles[p].length >= cfg.cardsPerTerritory) {
    const by = fast ? 'herald' : 'play';
    // Normal: se resuelve antes del siguiente turno del iniciador. Heraldo: tras los turnos indicados.
    const resolveAt = fast ? s.turn + Math.min(1 + cfg.abilities.herald.turns, n) : s.turn + n * cfg.challenge.responseRounds;
    if (slot.lockOwner >= 0) {
      // Solo ocurre si la carta jugada es un Candado que bloquea. Según la regla, el desafío se proclama ya
      // (la ronda de respuesta se juega con el territorio bloqueado), se aplaza al final del bloqueo o no lo hay.
      if (cfg.challenge.lockAsFourth === 'immediate') declareChallenge(s, slotIdx, p, 'play', resolveAt);
      else if (cfg.challenge.lockAsFourth === 'onExpiry') slot.deferred = p;
    } else if (cfg.challenge.automatic) {
      declareChallenge(s, slotIdx, p, by, resolveAt);
    } else {
      s.phase = 'decide';
      s.pending = { kind: 'declare', slot: slotIdx, movedOwner };
      return;
    }
  }
  foreignChallenge(s, slotIdx, movedOwner);
  if (offerExtraPlay(s, slotIdx)) return;
  endTurn(s);
}

/**
 * El jugador en turno llega al tope de cartas en un territorio distinto de aquel donde jugó su carta
 * (su Mensajero llevó allí una carta suya): se proclama el desafío, que se resuelve antes de su siguiente turno.
 */
function ownChallenge(s: GameState, slotIdx: number): void {
  const cfg = s.setup.config;
  const slot = s.slots[slotIdx]!;
  if (slot.challenge < 0 && slot.lockOwner < 0 && slot.piles[s.current].length >= cfg.cardsPerTerritory) {
    declareChallenge(s, slotIdx, s.current, 'move', s.turn + s.setup.numPlayers * cfg.challenge.responseRounds);
  }
}

/**
 * Otro jugador ha quedado con el tope de cartas fuera de su turno (lo ha dejado así el Mensajero o el Alguacil
 * del jugador en turno): el desafío es suyo, y él es el iniciador a efectos del desempate. Cuándo se resuelve
 * lo fija `challenge.foreignResolve`.
 */
function foreignChallenge(s: GameState, slotIdx: number, owner: number): void {
  const cfg = s.setup.config;
  const n = s.setup.numPlayers;
  const slot = s.slots[slotIdx]!;
  if (
    owner >= 0 &&
    owner !== s.current &&
    cfg.challenge.onForeignMove &&
    slot.challenge < 0 &&
    slot.lockOwner < 0 &&
    slot.piles[owner].length >= cfg.cardsPerTerritory
  ) {
    const resolveAt =
      cfg.challenge.foreignResolve === 'round'
        ? // La ronda se cuenta desde quien jugó la carta: se resuelve antes de su siguiente turno, como un desafío normal.
          s.turn + n * cfg.challenge.responseRounds
        : // Se resuelve antes del siguiente turno del nuevo iniciador: solo responden los jugadores sentados entre los dos.
          s.turn + ((owner - s.current + n) % n) + n * (cfg.challenge.responseRounds - 1);
    declareChallenge(s, slotIdx, owner, 'move', resolveAt);
  }
}

function lockApplies(s: GameState, slot: Slot): boolean {
  if (slot.lockOwner >= 0) return false; // un nuevo Candado no añade duración
  const rule = s.setup.config.abilities.lock;
  if (!rule.onlyWhenBehind) return true;
  const me = s.current;
  const n = s.setup.numPlayers;

  if (rule.behindBy === 'strength') {
    // Ir perdiendo: algún rival tiene más fuerza total que mi pila (que ya incluye el Candado).
    const mine = scorePile(s, slot, me).total;
    for (let p = 0; p < n; p++) {
      if (p !== me && slot.piles[p].length && scorePile(s, slot, p).total > mine) return true;
    }
    return false;
  }

  // Inferioridad de cartas. El Candado recién jugado ya está en la pila.
  const mine = slot.piles[me].length - (rule.behindCount === 'before' ? 1 : 0);
  if (rule.behindVs === 'notAhead') {
    // Bloquea salvo que vaya por delante: con cartas allí y más que cada uno de los demás jugadores.
    if (mine <= 0) return true;
    for (let p = 0; p < n; p++) if (p !== me && slot.piles[p].length >= mine) return true;
    return false;
  }
  let rivals = 0;
  let ahead = 0;
  for (let p = 0; p < n; p++) {
    if (p === me || !slot.piles[p].length) continue;
    rivals++;
    if (slot.piles[p].length > mine || (rule.allowTie && slot.piles[p].length === mine)) ahead++;
  }
  return rivals > 0 && (rule.behindVs === 'any' ? ahead > 0 : ahead === rivals);
}

/** ¿Tendría algún efecto la habilidad? (para no preguntar en vano cuando son opcionales) */
function abilityHasEffect(s: GameState, ability: Ability, slotIdx: number, card: number): boolean {
  const slot = s.slots[slotIdx]!;
  switch (ability) {
    case 'lock':
      return lockApplies(s, slot);
    case 'messenger':
      return messengerMoves(s, slotIdx).length > 0;
    case 'thief':
      return thiefTargets(s, card).length > 0;
    case 'scout':
      return s.deck.length > 0 || (s.setup.config.deck.reshuffleDiscard && s.discard.length > 0);
    case 'flip':
      return flipTargets(s, card).length > 0;
    case 'exile':
      return exileTargets(s).length > 0;
    case 'herald':
      return slot.challenge < 0 && slot.lockOwner < 0 && slot.piles[s.current].length >= s.setup.config.cardsPerTerritory;
  }
}

/** Paso 2 del turno: resolver la habilidad de la carta recién jugada. */
function startAbility(s: GameState, ability: Ability, slotIdx: number, card: number): void {
  const cfg = s.setup.config;
  const p = s.current;
  const slot = s.slots[slotIdx]!;
  const ask = (pending: Pending, hasTargets: boolean): void => {
    if (hasTargets) {
      s.phase = 'decide';
      s.pending = pending;
    } else {
      emit(s, { e: 'noEffect', player: p, ability, slot: slotIdx });
      afterAbility(s, slotIdx, -1);
    }
  };
  switch (ability) {
    case 'lock': {
      if (lockApplies(s, slot)) {
        const duration = cfg.abilities.lock.duration;
        slot.lockOwner = p;
        slot.lockCard = card;
        slot.lockUntil = duration === 'untilRemoved' ? -1 : duration === 'round' ? prevPlayer(s, p) : nextPlayer(s, p);
        emit(s, { e: 'lock', player: p, slot: slotIdx, territory: slot.territory, until: slot.lockUntil });
      } else {
        emit(s, { e: 'noEffect', player: p, ability, slot: slotIdx });
      }
      afterAbility(s, slotIdx, -1);
      return;
    }
    case 'messenger':
      ask({ kind: 'messenger', slot: slotIdx }, messengerMoves(s, slotIdx).length > 0);
      return;
    case 'thief':
      ask({ kind: 'thief', slot: slotIdx, card }, thiefTargets(s, card).length > 0);
      return;
    case 'flip':
      ask({ kind: 'flip', slot: slotIdx, card }, flipTargets(s, card).length > 0);
      return;
    case 'exile':
      ask({ kind: 'exile', slot: slotIdx }, exileTargets(s).length > 0);
      return;
    case 'herald':
      // Su efecto se aplica al comprobar el desafío.
      afterAbility(s, slotIdx, -1, true);
      return;
    case 'scout': {
      if (!s.deck.length) reshuffle(s);
      const count = Math.min(cfg.abilities.scout.look, s.deck.length);
      if (count === 0) {
        emit(s, { e: 'noEffect', player: p, ability, slot: slotIdx });
        afterAbility(s, slotIdx, -1);
        return;
      }
      const revealed: number[] = [];
      for (let k = 0; k < count; k++) revealed.push(s.deck.pop()!);
      if (count === 1) {
        // Si solo queda 1 carta en el mazo, se roba y no se descarta ninguna.
        s.hands[p].push(revealed[0]);
        // Con el Ojeador que sustituye al robo, esta carta también es el robo del turno: no se roba otra.
        if (cfg.abilities.scout.replacesDraw) s.keptThisTurn++;
        emit(s, { e: 'scout', player: p, kept: revealed[0], rest: [], restTo: cfg.abilities.scout.rest });
        afterAbility(s, slotIdx, -1);
        return;
      }
      s.phase = 'decide';
      s.pending = { kind: 'scout', slot: slotIdx, revealed };
      return;
    }
  }
}

function removeFromPile(pile: number[], card: number): void {
  const i = pile.lastIndexOf(card);
  if (i < 0) throw new Error('La carta no está en la pila indicada.');
  pile.splice(i, 1);
}

/**
 * Aplica una jugada de quien debe decidir. No valida la legalidad (usa isLegal o legalActions
 * antes si la jugada viene de fuera); sí falla ante jugadas imposibles.
 */
export function applyAction(s: GameState, a: Action): void {
  if (s.phase === 'over') throw new Error('La partida ha terminado.');
  const cfg = s.setup.config;
  const p = s.current;
  const pend = s.pending;

  switch (a.type) {
    case 'play': {
      if (pend && (pend.kind !== 'extraPlay' || pend.slot !== a.slot)) throw new Error('Hay una decisión pendiente.');
      const slot = s.slots[a.slot];
      if (!canPlayIn(s, slot, p) || !slot) throw new Error('No se puede jugar en ese territorio.');
      const hand = s.hands[p];
      const idx = hand.indexOf(a.card);
      if (idx < 0) throw new Error('La carta no está en la mano.');
      if (a.hidden && !canPlayHidden(s, slot, p)) throw new Error('No puedes jugar una carta tapada en ese territorio.');
      if (!a.hidden && !canPlayCard(s, slot, p, a.card)) throw new Error('No se puede jugar un Candado donde vas por delante en cartas.');
      s.pending = null;
      s.phase = 'play';
      s.playsThisTurn++;
      if (a.hidden) {
        // Carta tapada: no se enseña y no activa su habilidad.
        hand.splice(idx, 1);
        slot.piles[p].push(a.card);
        s.hidden[a.card] = 1;
        s.idle = 0;
        emit(s, { e: 'play', player: p, card: a.card, slot: a.slot, territory: slot.territory, hidden: true });
        afterAbility(s, a.slot, -1);
        return;
      }
      hand.splice(idx, 1);
      slot.piles[p].push(a.card);
      s.idle = 0;
      emit(s, { e: 'play', player: p, card: a.card, slot: a.slot, territory: slot.territory });
      const ability = T_ABILITY[s.setup.cardType[a.card]];
      if (!ability) {
        afterAbility(s, a.slot, -1);
      } else if (!cfg.abilities.mandatory && abilityHasEffect(s, ability, a.slot, a.card)) {
        s.phase = 'decide';
        s.pending = { kind: 'useAbility', slot: a.slot, ability };
      } else {
        startAbility(s, ability, a.slot, a.card);
      }
      return;
    }

    case 'skip': {
      if (pend?.kind !== 'extraPlay') throw new Error('No hay carta extra pendiente.');
      endTurn(s);
      return;
    }

    case 'exchange': {
      if (!canExchange(s)) throw new Error('No puedes canjear puntos ahora.');
      exchangePoints(s, p, false);
      checkVictory(s, p);
      if (isOver(s)) return;
      // El turno sigue: ahora juega su carta. Si no puede jugar ninguna (ni canjear más), pasa.
      if (!turnActions(s).length && !canExchange(s) && passTurn(s)) beginTurn(s);
      return;
    }

    case 'pass': {
      if (pend || turnActions(s).length || !canExchange(s)) throw new Error('Solo se pasa sin canjear cuando no se puede jugar ninguna carta.');
      if (passTurn(s)) beginTurn(s);
      return;
    }

    case 'withdraw': {
      if (pend) throw new Error('Hay una decisión pendiente.');
      const slot = s.slots[a.slot];
      if (!slot || !withdrawActions(s).some((w) => w.type === 'withdraw' && w.slot === a.slot)) {
        throw new Error('No puedes retirarte de ese territorio.');
      }
      const toHand = cfg.withdraw.mode === 'hand';
      const gain = withdrawGain(s, slot, p);
      const cards = slot.piles[p].slice();
      slot.piles[p].length = 0;
      for (const c of cards) {
        if (toHand) {
          s.faceDown[c] = 0;
          s.hidden[c] = 0;
          s.hands[p].push(c);
        } else {
          toDiscard(s, c);
        }
      }
      s.points[p] += gain;
      s.idle = 0;
      emit(s, { e: 'withdraw', player: p, slot: a.slot, territory: slot.territory, cards, gain, toHand });
      if (gain > 0) {
        checkVictory(s, p);
        if (isOver(s)) return;
      }
      endTurn(s);
      return;
    }

    case 'use': {
      if (pend?.kind !== 'useAbility') throw new Error('No hay habilidad pendiente.');
      const pile = s.slots[pend.slot]!.piles[p];
      const card = pile[pile.length - 1];
      s.pending = null;
      if (a.use) {
        startAbility(s, pend.ability, pend.slot, card);
      } else {
        emit(s, { e: 'skipAbility', player: p, ability: pend.ability, slot: pend.slot });
        afterAbility(s, pend.slot, -1);
      }
      return;
    }

    case 'move': {
      if (pend?.kind !== 'messenger') throw new Error('No hay Mensajero pendiente.');
      const from = s.slots[a.from]!;
      if (cfg.abilities.messenger.destination === 'any') {
        // Elegida la carta, quien jugó el Mensajero decide a qué territorio la lleva.
        if (!from.piles[a.owner].includes(a.card)) throw new Error('La carta no está en la pila indicada.');
        s.pending = { kind: 'relocate', slot: pend.slot, player: a.owner, card: a.card, from: a.from, by: 'messenger' };
        return;
      }
      const dest = s.slots[pend.slot]!;
      removeFromPile(from.piles[a.owner], a.card);
      dest.piles[a.owner].push(a.card);
      if (from.lockOwner >= 0 && from.lockCard === a.card) unlock(s, a.from); // se llevan el Candado
      emit(s, {
        e: 'move',
        player: p,
        card: a.card,
        owner: a.owner,
        from: a.from,
        to: pend.slot,
        fromTerritory: from.territory,
        toTerritory: dest.territory,
      });
      afterAbility(s, pend.slot, a.owner);
      return;
    }

    case 'steal': {
      if (pend?.kind !== 'thief') throw new Error('No hay Ladrón pendiente.');
      const slot = s.slots[a.slot]!;
      removeFromPile(slot.piles[a.owner], a.card);
      toDiscard(s, a.card);
      emit(s, { e: 'steal', player: p, card: a.card, owner: a.owner, slot: a.slot, territory: slot.territory });
      if (slot.lockOwner >= 0 && slot.lockCard === a.card) unlock(s, a.slot); // descartan el Candado
      afterAbility(s, pend.slot, -1);
      return;
    }

    case 'keep': {
      if (pend?.kind !== 'scout') throw new Error('No hay Ojeador pendiente.');
      const idx = pend.revealed.indexOf(a.card);
      if (idx < 0) throw new Error('Esa carta no está entre las reveladas.');
      const rest = pend.revealed.filter((_, i) => i !== idx);
      s.hands[p].push(a.card);
      if (cfg.abilities.scout.replacesDraw) s.keptThisTurn++;
      const restTo = cfg.abilities.scout.rest;
      if (restTo === 'discard') for (const c of rest) s.discard.push(c);
      else for (const c of rest) s.deck.unshift(c);
      emit(s, { e: 'scout', player: p, kept: a.card, rest, restTo });
      afterAbility(s, pend.slot, -1);
      return;
    }

    case 'flip': {
      if (pend?.kind !== 'flip') throw new Error('No hay Volteador pendiente.');
      const slot = s.slots[a.slot]!;
      if (!slot.piles[a.owner].includes(a.card)) throw new Error('La carta no está en la pila indicada.');
      if (s.hidden[a.card]) {
        // Una carta tapada se descubre: queda boca arriba, como una carta normal (sin aplicar su habilidad).
        s.hidden[a.card] = 0;
      } else {
        s.faceDown[a.card] = s.faceDown[a.card] ? 0 : 1;
      }
      emit(s, {
        e: 'flip',
        player: p,
        card: a.card,
        owner: a.owner,
        slot: a.slot,
        territory: slot.territory,
        faceDown: s.faceDown[a.card] === 1,
      });
      afterAbility(s, pend.slot, -1);
      return;
    }

    case 'exile': {
      if (pend?.kind !== 'exile') throw new Error('No hay Alguacil pendiente.');
      const from = s.slots[a.slot]!;
      if (!from.piles[a.owner].includes(a.card)) throw new Error('La carta no está en la pila indicada.');
      if (relocateTargets(s, a.owner, a.slot).length) {
        // Decide su dueño a qué territorio la lleva.
        s.pending = { kind: 'relocate', slot: pend.slot, player: a.owner, card: a.card, from: a.slot };
        return;
      }
      // Sin destino legal: se descarta.
      removeFromPile(from.piles[a.owner], a.card);
      toDiscard(s, a.card);
      emit(s, { e: 'exile', player: p, card: a.card, owner: a.owner, from: a.slot, fromTerritory: from.territory, to: -1, toTerritory: -1 });
      afterAbility(s, pend.slot, -1);
      return;
    }

    case 'relocate': {
      if (pend?.kind !== 'relocate') throw new Error('No hay carta desterrada pendiente.');
      const from = s.slots[pend.from]!;
      const dest = s.slots[a.to];
      if (!dest || a.to === pend.from || !canPlayIn(s, dest, pend.player)) throw new Error('Destino no válido.');
      removeFromPile(from.piles[pend.player], pend.card);
      dest.piles[pend.player].push(pend.card);
      if (pend.by === 'messenger') {
        if (from.lockOwner >= 0 && from.lockCard === pend.card) unlock(s, pend.from); // se llevan el Candado
        emit(s, {
          e: 'move',
          player: p,
          card: pend.card,
          owner: pend.player,
          from: pend.from,
          to: a.to,
          fromTerritory: from.territory,
          toTerritory: dest.territory,
        });
        if (a.to === pend.slot) {
          afterAbility(s, pend.slot, pend.player);
        } else {
          // La carta movida puede dejar a su dueño con el tope de cartas en el destino: el desafío es suyo.
          if (pend.player === p) ownChallenge(s, a.to);
          else foreignChallenge(s, a.to, pend.player);
          afterAbility(s, pend.slot, -1);
        }
        return;
      }
      emit(s, {
        e: 'exile',
        player: p,
        card: pend.card,
        owner: pend.player,
        from: pend.from,
        fromTerritory: from.territory,
        to: a.to,
        toTerritory: dest.territory,
      });
      // Si el dueño queda con el tope de cartas, el desafío es suyo (como con el Mensajero).
      if (a.to === pend.slot) {
        afterAbility(s, pend.slot, pend.player);
      } else {
        foreignChallenge(s, a.to, pend.player);
        afterAbility(s, pend.slot, -1);
      }
      return;
    }

    case 'declare': {
      if (pend?.kind !== 'declare') throw new Error('No hay desafío pendiente de proclamar.');
      const slot = s.slots[pend.slot]!;
      s.pending = null;
      if (a.declare) declareChallenge(s, pend.slot, p, 'play', s.turn + s.setup.numPlayers * cfg.challenge.responseRounds);
      else emit(s, { e: 'decline', player: p, slot: pend.slot, territory: slot.territory });
      foreignChallenge(s, pend.slot, pend.movedOwner);
      endTurn(s);
      return;
    }
  }
}

// ─────────────────────────── Resultado ───────────────────────────

export interface Outcome {
  winners: number[];
  /** true si los ganadores pertenecen a más de un equipo (empate). */
  draw: boolean;
  reason: EndReason | null;
}

export function outcome(s: GameState): Outcome {
  const teams = new Set(s.winners.map((p) => s.setup.teamOf[p]));
  return { winners: s.winners, draw: teams.size !== 1, reason: s.reason };
}

/** Recompensa de cada jugador al final: 1 victoria, 0 derrota, reparto en caso de empate. */
export interface RankRow {
  player: number;
  /** Puesto (1 = primero). Comparten puesto quienes acaban igualados sin que nada los separe. */
  place: number;
  /** Territorios conquistados más los canjeados. */
  territories: number;
  /** Puntos sin canjear. */
  points: number;
}

/**
 * Clasificación final: primero los ganadores; después, más territorios (conquistados y canjeados) y,
 * a igualdad, más puntos.
 */
export function ranking(s: GameState): RankRow[] {
  const rows: RankRow[] = [];
  for (let p = 0; p < s.setup.numPlayers; p++) {
    rows.push({ player: p, place: 0, territories: s.conquered[p].length + s.exchanged[p], points: s.points[p] });
  }
  const won = (r: RankRow): number => (s.winners.includes(r.player) ? 1 : 0);
  rows.sort((a, b) => won(b) - won(a) || b.territories - a.territories || b.points - a.points || a.player - b.player);
  rows.forEach((r, i) => {
    const prev = rows[i - 1];
    const same = prev && won(prev) === won(r) && prev.territories === r.territories && prev.points === r.points;
    r.place = same ? prev.place : i + 1;
  });
  return rows;
}

export function rewards(s: GameState): number[] {
  const n = s.setup.numPlayers;
  const out = new Array<number>(n).fill(0);
  const teams = new Set(s.winners.map((p) => s.setup.teamOf[p]));
  if (!teams.size) return out;
  const share = 1 / teams.size;
  for (const p of s.winners) out[p] = share;
  return out;
}
