/**
 * Resumen compacto de una partida: lo que viaja de los procesos de simulación al agregador.
 *
 * Además del registro de eventos, la partida se sigue jugada a jugada para medir lo que no queda
 * en los eventos: la lucha por cada territorio (primera carta, cambios de líder), si los jugadores
 * siguen peleando cuando van por detrás, en cuántos frentes juegan y cómo evoluciona la partida.
 */
import { ABILITY_LABEL, CARD_TYPES, TERRITORIES, type Ability } from '../cards/catalog.ts';
import { BALANCED, botAction, evaluate, makeBot, type Weights } from '../ai/index.ts';
import { applyAction, canExchange, canPlayIn, createGame, legalActions, makeRng, standing, T_ABILITY, toMove } from '../engine/index.ts';
import type { BonusKind, EndReason, GameEvent, GameState } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';

export interface ChallengeRecord {
  by: 'play' | 'move' | 'lockExpiry' | 'herald';
  initiator: number;
  /** Quién iba ganando al proclamarse. */
  leader: number;
  winner: number;
  city: 'toledo' | 'granada';
  /** Jugadores con cartas en el territorio al resolverse. */
  participants: number;
  winnerCards: number;
  winnerBase: number;
  winnerTotal: number;
  winnerBonus: BonusKind | null;
  /** Fuerza del segundo (0 si no hubo rival). */
  secondTotal: number;
  /** Perdedores con cartas, y cuántos de ellos quedaron por debajo de la mitad de la fuerza del ganador. */
  losers: number;
  stragglers: number;
  /** Diferencia de fuerza total con el segundo (igual a la fuerza del ganador si no hubo rival). */
  margin: number;
  tiebreak: null | 'base' | 'local' | 'initiator' | 'order';
  /** Bonos de todas las pilas que puntuaron. */
  bonuses: (BonusKind | null)[];
  /** Tipos de carta en la pila ganadora y en las perdedoras. */
  winnerTypes: number[];
  loserTypes: number[];
  /** Primer jugador que puso una carta en el territorio (-1 si no se pudo determinar). */
  firstPlacer: number;
  /** Veces que cambió de manos el liderazgo del territorio antes de resolverse. */
  leadChanges: number;
  /** Turnos que el territorio estuvo en disputa, desde su primera carta. */
  life: number;
}

export interface AbilityRecord {
  used: number;
  noEffect: number;
  /** Objetivo de un rival, propio, o el propio Ladrón. */
  onRival: number;
  onOwn: number;
  onSelf: number;
  /** Habilidad aplicada sobre un territorio en desafío. */
  inChallenge: number;
}

/** Recuentos tomados jugada a jugada (no están en el registro de eventos). */
export interface Tracking {
  /** Por cada resolución, en orden. */
  firstPlacer: number[];
  leadChanges: number[];
  life: number[];
  /** Turnos con elección de carta y territorio, y suma de opciones disponibles en ellos. */
  decisions: number;
  options: number;
  /** Suma, en esos turnos, de los territorios donde el jugador tenía cartas. */
  fronts: number;
  /** Suma, en esos turnos, de las cartas distintas que tenía en la mano. */
  handChoices: number;
  /** Jugadas hechas con dos o más frentes abiertos y dos o más cartas distintas entre las que elegir. */
  playsTwoFronts: number;
  /** Cartas jugadas, por situación del jugador en ese territorio antes de jugarla. */
  plays: number;
  playsOpening: number;
  playsLeading: number;
  playsChasing: number;
  /** Jugadas hechas cuando ya tenía cartas en mesa, y cuántas fueron al territorio donde más tenía. */
  playsWithCards: number;
  playsPredictable: number;
  /** Jugadas con una anterior del mismo jugador, y cuántas cambiaron de territorio. */
  playsAfterFirst: number;
  playsSwitching: number;
  /** Turnos en los que un rival tenía un desafío abierto donde se podía responder, y respuestas dadas. */
  responseTurns: number;
  responses: number;
  /** Cambios de líder estimado de la partida, y decisiones en las que el ganador final no iba primero. */
  gameLeadChanges: number;
  winnerBehind: number;
  /** El ganador final iba primero cuando se llevaban tres cuartos de la partida. */
  leaderAtThreeQuarters: boolean;
}

export interface GameRecord extends Omit<Tracking, 'firstPlacer' | 'leadChanges' | 'life'> {
  seed: number;
  numPlayers: number;
  /** Bot de cada asiento. */
  seats: string[];
  first: number;
  teamOf: number[];
  winners: number[];
  draw: boolean;
  reason: EndReason;
  turns: number;
  reshuffles: number;
  passes: number;
  /** Territorios conquistados por jugador. */
  conquered: number[];
  /** Puntos de victoria finales por jugador. */
  points: number[];
  /** Jugador que conquistó el primer territorio (-1 si nadie). */
  firstConqueror: number;
  /** Cartas jugadas: [jugador][tipo]. */
  cardPlays: number[][];
  abilities: Record<Ability, AbilityRecord>;
  challenges: ChallengeRecord[];
  failedChallenges: number;
  /** Tamaño máximo de mano alcanzado. */
  maxHand: number;
  /** Cartas que quedaban en mesa al terminar (en territorios sin resolver). */
  strandedCards: number;
  /** Jugadas que afectan a cartas de un rival o bloquean un territorio. */
  interactions: number;
  withdrawals: number;
  /** Cartas jugadas tapadas. */
  hiddenPlays: number;
}

function emptyAbility(): AbilityRecord {
  return { used: 0, noEffect: 0, onRival: 0, onOwn: 0, onSelf: 0, inChallenge: 0 };
}

function emptyTracking(): Tracking {
  return {
    firstPlacer: [],
    leadChanges: [],
    life: [],
    decisions: 0,
    options: 0,
    fronts: 0,
    handChoices: 0,
    playsTwoFronts: 0,
    plays: 0,
    playsOpening: 0,
    playsLeading: 0,
    playsChasing: 0,
    playsWithCards: 0,
    playsPredictable: 0,
    playsAfterFirst: 0,
    playsSwitching: 0,
    responseTurns: 0,
    responses: 0,
    gameLeadChanges: 0,
    winnerBehind: 0,
    leaderAtThreeQuarters: false,
  };
}

export function summarize(s: GameState, seed: number, seats: string[], tracking: Tracking = emptyTracking()): GameRecord {
  if (!s.events) throw new Error('La partida no tiene registro de eventos.');
  if (s.phase !== 'over' || !s.reason) throw new Error('La partida no ha terminado.');
  const n = s.setup.numPlayers;
  const ct = s.setup.cardType;
  const abilities = Object.fromEntries((Object.keys(ABILITY_LABEL) as Ability[]).map((a) => [a, emptyAbility()])) as Record<Ability, AbilityRecord>;
  const { firstPlacer, leadChanges, life, ...counts } = tracking;
  const rec: GameRecord = {
    ...counts,
    seed,
    numPlayers: n,
    seats,
    first: 0,
    teamOf: s.setup.teamOf.slice(),
    winners: s.winners.slice(),
    draw: new Set(s.winners.map((p) => s.setup.teamOf[p])).size !== 1,
    reason: s.reason,
    turns: s.turn,
    reshuffles: s.reshuffles,
    passes: 0,
    conquered: s.conquered.map((c) => c.length),
    points: s.points.slice(),
    firstConqueror: -1,
    cardPlays: Array.from({ length: n }, () => new Array<number>(CARD_TYPES.length).fill(0)),
    abilities,
    challenges: [],
    failedChallenges: 0,
    maxHand: 0,
    strandedCards: s.slots.reduce((sum, sl) => sum + (sl ? sl.piles.reduce((k, p) => k + p.length, 0) : 0), 0),
    interactions: 0,
    withdrawals: 0,
    hiddenPlays: 0,
  };

  // Huecos en desafío y último "challenge" de cada hueco, para cruzarlo con su resolución.
  const open = new Map<number, { by: ChallengeRecord['by']; leader: number }>();
  // Con compensación de inicio algunos empiezan con más cartas; el máximo de mano es aproximado.
  const handSize = new Array<number>(n).fill(s.setup.config.handSize + Math.max(0, s.setup.config.startCompensation));
  let lastPlay: { player: number; card: number; slot: number } | null = null;

  for (const ev of s.events) {
    switch (ev.e) {
      case 'start':
        rec.first = ev.first;
        break;
      case 'play': {
        rec.cardPlays[ev.player][ct[ev.card]]++;
        handSize[ev.player]--;
        lastPlay = ev;
        if (ev.hidden) {
          rec.hiddenPlays++;
          break;
        }
        const ability = T_ABILITY[ct[ev.card]];
        if (ability === 'lock' && open.has(ev.slot)) rec.abilities.lock.inChallenge++;
        break;
      }
      case 'draw':
        handSize[ev.player]++;
        rec.maxHand = Math.max(rec.maxHand, handSize[ev.player]);
        break;
      case 'lock':
        rec.abilities.lock.used++;
        rec.interactions++;
        break;
      case 'scout':
        rec.abilities.scout.used++;
        handSize[ev.player]++;
        rec.maxHand = Math.max(rec.maxHand, handSize[ev.player]);
        break;
      case 'move': {
        const a = rec.abilities.messenger;
        a.used++;
        if (ev.owner === ev.player) a.onOwn++;
        else {
          a.onRival++;
          rec.interactions++;
        }
        if (open.has(ev.from)) a.inChallenge++;
        break;
      }
      case 'steal': {
        const a = rec.abilities.thief;
        a.used++;
        if (lastPlay && ev.card === lastPlay.card) a.onSelf++;
        else if (ev.owner === ev.player) a.onOwn++;
        else {
          a.onRival++;
          rec.interactions++;
        }
        if (open.has(ev.slot)) a.inChallenge++;
        break;
      }
      case 'flip': {
        const a = rec.abilities.flip;
        a.used++;
        if (ev.owner === ev.player) a.onOwn++;
        else {
          a.onRival++;
          rec.interactions++;
        }
        if (open.has(ev.slot)) a.inChallenge++;
        break;
      }
      case 'exile': {
        const a = rec.abilities.exile;
        a.used++;
        a.onRival++;
        rec.interactions++;
        if (open.has(ev.from)) a.inChallenge++;
        break;
      }
      case 'withdraw':
        rec.withdrawals++;
        if (ev.toHand) handSize[ev.player] += ev.cards.length;
        break;
      case 'noEffect':
        rec.abilities[ev.ability].noEffect++;
        break;
      case 'pass':
        rec.passes++;
        break;
      case 'challenge':
        open.set(ev.slot, { by: ev.by, leader: ev.leader });
        if (ev.by === 'herald') rec.abilities.herald.used++;
        break;
      case 'failed':
        open.delete(ev.slot);
        rec.failedChallenges++;
        break;
      case 'resolve': {
        const info = open.get(ev.slot) ?? { by: 'play' as const, leader: ev.initiator };
        open.delete(ev.slot);
        const win = ev.scores.find((x) => x.player === ev.winner);
        const others = ev.scores.filter((x) => x.player !== ev.winner);
        const second = others[0];
        const winnerTypes: number[] = [];
        const loserTypes: number[] = [];
        ev.piles.forEach((pile, p) => {
          for (const c of pile) (p === ev.winner ? winnerTypes : loserTypes).push(ct[c]);
        });
        const k = rec.challenges.length;
        const winTotal = win?.total ?? 0;
        // Quien tenía cartas pero no llegó a puntuar también ha perdido, y descolgado del todo.
        const silent = ev.piles.filter((pile, p) => pile.length > 0 && !ev.scores.some((x) => x.player === p)).length;
        rec.challenges.push({
          by: info.by,
          initiator: ev.initiator,
          leader: info.leader,
          winner: ev.winner,
          city: TERRITORIES[ev.territory].city,
          participants: ev.piles.filter((p) => p.length > 0).length,
          winnerCards: win?.cards ?? 0,
          winnerBase: win?.base ?? 0,
          winnerTotal: winTotal,
          winnerBonus: win?.bonusKind ?? null,
          secondTotal: second?.total ?? 0,
          losers: others.length + silent,
          stragglers: others.filter((x) => x.total * 2 < winTotal).length + silent,
          margin: winTotal - (second?.total ?? 0),
          tiebreak: ev.tiebreak,
          bonuses: ev.scores.map((x) => x.bonusKind),
          winnerTypes,
          loserTypes,
          firstPlacer: firstPlacer[k] ?? -1,
          leadChanges: leadChanges[k] ?? 0,
          life: life[k] ?? 0,
        });
        break;
      }
      case 'conquer':
        if (rec.firstConqueror < 0) rec.firstConqueror = ev.player;
        break;
      default:
        break;
    }
  }
  return rec;
}

/** Bot que ocupa cada asiento en la partida número `game` (rotación para repartir asientos). */
export function seatBots(botSpecs: readonly string[], numPlayers: number, game: number): string[] {
  const seats: string[] = [];
  for (let i = 0; i < numPlayers; i++) seats.push(botSpecs[(i + game) % botSpecs.length]);
  return seats;
}

interface SlotTrack {
  leader: number;
  changes: number;
  first: number;
  firstTurn: number;
}

const freshTrack = (): SlotTrack => ({ leader: -1, changes: 0, first: -1, firstTurn: -1 });

/** Pesos sin ruido para estimar quién va por delante en la partida. */
const ESTIMATE: Weights = { ...BALANCED, noise: 0 };

/** Juega una partida completa entre bots y devuelve su resumen. */
export function runGame(config: RuleConfig, numPlayers: number, seats: string[], seed: number): GameRecord {
  const cache = new Map<string, ReturnType<typeof makeBot>>();
  const bots = seats.map((spec) => {
    let bot = cache.get(spec);
    if (!bot) {
      bot = makeBot(spec);
      cache.set(spec, bot);
    }
    return bot;
  });
  const state = createGame({ numPlayers, config, seed, record: true });
  const rng = makeRng((seed * 2654435761) >>> 0);
  const events = state.events!;
  const tracks: SlotTrack[] = state.slots.map(freshTrack);
  const t = emptyTracking();
  let seen = events.length;
  const n = numPlayers;
  const teamOf = state.setup.teamOf;
  // Equipo que va primero según la evaluación heurística, en cada turno.
  const leaders: number[] = [];
  // Último territorio donde jugó cada jugador: la carta de territorio concreta, no el hueco ni el nombre.
  // Con el mazo doble puede haber dos cartas del mismo territorio, así que cada carta se identifica por
  // su hueco y por las veces que ese hueco se ha repuesto.
  const lastTerritory = new Array<number>(n).fill(-1);
  const refills = state.slots.map(() => 0);

  const place = (ev: GameEvent, slot: number, player: number): void => {
    const tr = tracks[slot];
    if (tr && tr.first < 0) {
      tr.first = player;
      tr.firstTurn = ev.turn;
    }
  };

  let turnCouldRespond = false;
  let turnFronts = 0;
  let turnChoices = 0;
  let turnResponded = false;

  while (state.phase !== 'over') {
    // El canje en el turno no es una decisión de juego: se hace en cuanto se puede y el turno sigue.
    if (canExchange(state)) {
      applyAction(state, { type: 'exchange' });
      continue;
    }
    const p = toMove(state);
    const turnStart = !state.pending;
    let responded = false;
    let couldRespond = false;

    if (turnStart) {
      t.decisions++;
      // Jugar una carta tapada no cuenta como otra opción: es la misma carta en el mismo sitio.
      for (const a of legalActions(state)) if (!(a.type === 'play' && a.hidden)) t.options++;
      let fronts = 0;
      for (const slot of state.slots) {
        if (!slot) continue;
        if (slot.piles[p].length) fronts++;
        if (slot.challenge >= 0 && teamOf[slot.challenge] !== teamOf[p] && canPlayIn(state, slot, p)) couldRespond = true;
      }
      t.fronts += fronts;
      turnFronts = fronts;
      turnChoices = new Set(state.hands[p].map((c) => state.setup.cardType[c])).size;
      t.handChoices += turnChoices;
      if (couldRespond) t.responseTurns++;
      turnCouldRespond = couldRespond;
      turnResponded = false;

      // Líder estimado de la partida (solo con información pública).
      let best = -Infinity;
      let leader = -1;
      for (let q = 0; q < n; q++) {
        const v = evaluate(state, q, ESTIMATE);
        if (v > best) {
          best = v;
          leader = teamOf[q];
        }
      }
      if (leaders.length && leaders[leaders.length - 1] !== leader) t.gameLeadChanges++;
      leaders.push(leader);
    }

    const action = botAction(bots[p], state, rng);

    if (action.type === 'play') {
      const slot = state.slots[action.slot]!;
      const mine = slot.piles[p].length;
      let rivals = 0;
      let most = 0;
      let cardsOnTable = 0;
      for (const other of state.slots) {
        if (!other) continue;
        cardsOnTable += other.piles[p].length;
        most = Math.max(most, other.piles[p].length);
      }
      for (let q = 0; q < n; q++) if (q !== p && slot.piles[q].length) rivals++;
      t.plays++;
      if (turnFronts >= 2 && turnChoices >= 2) t.playsTwoFronts++;
      if (mine === 0 && rivals === 0) t.playsOpening++;
      else if (mine > 0 && standing(state, slot, slot.challenge).winner === p) t.playsLeading++;
      else t.playsChasing++; // entra donde ya hay rivales, o refuerza una pila que va perdiendo
      if (cardsOnTable > 0) {
        t.playsWithCards++;
        if (mine === most) t.playsPredictable++;
      }
      const territoryCard = action.slot + state.slots.length * refills[action.slot];
      if (lastTerritory[p] >= 0) {
        t.playsAfterFirst++;
        if (lastTerritory[p] !== territoryCard) t.playsSwitching++;
      }
      lastTerritory[p] = territoryCard;
      if (slot.challenge >= 0 && teamOf[slot.challenge] !== teamOf[p]) responded = true;
    }

    // Huecos en desafío ajeno antes de la jugada, para reconocer respuestas hechas con habilidades.
    const challenged = state.slots.map((sl) => !!sl && sl.challenge >= 0 && teamOf[sl.challenge] !== teamOf[p]);
    applyAction(state, action);

    for (; seen < events.length; seen++) {
      const ev = events[seen];
      if (ev.e === 'play') place(ev, ev.slot, ev.player);
      else if (ev.e === 'move') {
        place(ev, ev.to, ev.owner);
        if (challenged[ev.from] && ev.player === p) responded = true;
      } else if (ev.e === 'steal' || ev.e === 'flip') {
        if (challenged[ev.slot] && ev.player === p) responded = true;
      } else if (ev.e === 'exile') {
        if (ev.to >= 0) place(ev, ev.to, ev.owner);
        if (challenged[ev.from] && ev.player === p) responded = true;
      } else if (ev.e === 'resolve') {
        const tr = tracks[ev.slot];
        // La última jugada antes de resolverse también puede haber cambiado el líder.
        if (tr.leader >= 0 && tr.leader !== ev.winner) tr.changes++;
        t.firstPlacer.push(tr.first);
        t.leadChanges.push(tr.changes);
        t.life.push(tr.firstTurn >= 0 ? ev.turn - tr.firstTurn : 0);
        tracks[ev.slot] = freshTrack();
      } else if (ev.e === 'refill') {
        refills[ev.slot]++;
      }
    }
    if (responded && turnCouldRespond && !turnResponded) {
      t.responses++;
      turnResponded = true;
    }

    // Líder de cada territorio tras la jugada.
    for (let i = 0; i < state.slots.length; i++) {
      const slot = state.slots[i];
      if (!slot) continue;
      const leader = standing(state, slot, slot.challenge).winner;
      const tr = tracks[i];
      if (leader >= 0 && tr.leader >= 0 && leader !== tr.leader) tr.changes++;
      if (leader >= 0) tr.leader = leader;
    }
  }

  // Dramatismo: cuánto tiempo fue por detrás quien acabó ganando.
  const winnerTeams = new Set(state.winners.map((w) => teamOf[w]));
  if (leaders.length && winnerTeams.size === 1) {
    const team = [...winnerTeams][0];
    t.winnerBehind = leaders.filter((l) => l !== team).length / leaders.length;
    t.leaderAtThreeQuarters = leaders[Math.min(leaders.length - 1, Math.floor(leaders.length * 0.75))] === team;
  }
  return summarize(state, seed, seats, t);
}
