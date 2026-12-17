/**
 * Agregación de estadísticas sobre muchas partidas.
 */
import { ABILITY_LABEL, CARD_TYPES, type Ability } from '../cards/catalog.ts';
import type { BonusKind } from '../engine/index.ts';
import type { AbilityRecord, GameRecord } from './record.ts';

export interface Proportion {
  /** Éxitos (puede ser fraccionario si hay empates repartidos). */
  k: number;
  n: number;
  rate: number;
  /** Intervalo de confianza de Wilson al 95 %. */
  low: number;
  high: number;
}

export function proportion(k: number, n: number): Proportion {
  if (n <= 0) return { k, n, rate: 0, low: 0, high: 0 };
  const z = 1.96;
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { k, n, rate: p, low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

export interface Distribution {
  n: number;
  mean: number;
  sd: number;
  min: number;
  p10: number;
  median: number;
  p90: number;
  max: number;
}

export function distribution(values: readonly number[]): Distribution {
  const n = values.length;
  if (!n) return { n: 0, mean: 0, sd: 0, min: 0, p10: 0, median: 0, p90: 0, max: 0 };
  const sorted = values.slice().sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const q = (f: number): number => sorted[Math.min(n - 1, Math.floor(f * n))];
  return { n, mean, sd, min: sorted[0], p10: q(0.1), median: q(0.5), p90: q(0.9), max: sorted[n - 1] };
}

export interface CardStats {
  key: string;
  name: string;
  /** Veces jugada por partida. */
  playsPerGame: number;
  /** Jugadas por partida de quien acaba ganando, frente a la media de un jugador (1 = neutro). */
  winnerLift: number;
  /** De las copias presentes al resolverse un desafío, fracción que estaba en la pila ganadora. */
  inWinningPile: Proportion;
}

export interface AbilityStats {
  ability: Ability;
  /** Veces con efecto por partida. */
  perGame: number;
  /** Fracción de las veces jugada que no tuvo efecto. */
  noEffect: Proportion;
  onRival: Proportion;
  onOwn: Proportion;
  onSelf: Proportion;
  inChallenge: Proportion;
}

export interface Report {
  label: string;
  numPlayers: number;
  games: number;
  bots: string[];
  /** Victorias por posición en el orden de turno (0 = jugador inicial). */
  bySeatOrder: Proportion[];
  /** Diferencia entre la posición que más gana y la que menos. */
  seatSpread: number;
  /**
   * Desequilibrio real entre asientos: desviación típica de la tasa de victoria por asiento,
   * descontando la que saldría por puro azar con ese número de partidas. 0 = asientos iguales.
   */
  seatImbalance: number;
  /** Victorias por bot (si hay bots distintos). */
  byBot: { bot: string; wins: Proportion }[];
  draws: Proportion;
  reasons: Record<string, number>;
  turns: Distribution;
  rounds: Distribution;
  /** Ganó quien conquistó el primer territorio. */
  firstConquerorWins: Proportion;
  challengesPerGame: number;
  failedPerGame: number;
  /** El iniciador gana su desafío. */
  initiatorWins: Proportion;
  /** El territorio lo gana quien puso en él la primera carta. */
  firstPlacerWins: Proportion;
  /** El desafío lo gana alguien distinto de quien iba ganando al proclamarse. */
  upsets: Proportion;
  /** Desafíos forzados por un Mensajero rival. */
  forced: Proportion;
  /** Desafíos con al menos 2 jugadores con cartas. */
  contested: Proportion;
  /** Disputados y decididos por 2 puntos o menos. */
  close: Proportion;
  /** Sin rival o decididos por 6 puntos o más. */
  blowouts: Proportion;
  /** Desafíos ganados con menos cartas que el tope. */
  wonShort: Proportion;
  /** Jugadores con cartas en el territorio al resolverse. */
  participants: Distribution;
  /** Cambios de líder en un territorio antes de resolverse. */
  leadChanges: Distribution;
  /** Turnos entre la primera carta de un territorio y su resolución. */
  territoryLife: Distribution;
  /** Cartas en territorios resueltos que estaban en pilas perdedoras. */
  wastedCards: Proportion;
  /** Cartas que quedaban en mesa al acabar la partida. */
  strandedPerGame: number;
  winnerCards: Record<number, number>;
  winnerTotal: Distribution;
  margin: Distribution;
  tiebreaks: Record<string, number>;
  /** Bono del ganador de cada desafío. */
  winnerBonus: Record<string, Proportion>;
  /** Bono de todas las pilas que puntuaron. */
  anyBonus: Record<string, Proportion>;
  /** Conquistas por ciudad del territorio. */
  byCity: Record<string, number>;
  cards: CardStats[];
  abilities: AbilityStats[];
  reshuffleGames: Proportion;
  passesPerGame: number;
  maxHand: Distribution;
  /** Opciones (carta y territorio) que tiene un jugador al empezar su turno. */
  optionsPerTurn: number;
  /** Puntos de victoria del ganador y media de todos al terminar. */
  winnerPoints: number;
  meanPoints: number;

  // ── Pelear hasta el final ──
  /** Turnos con un desafío rival abierto en los que el jugador responde allí (carta o habilidad). */
  responseRate: Proportion;
  /** Cartas jugadas donde el jugador no va ganando: entra donde ya hay rivales o refuerza una pila perdedora. */
  chaseRate: Proportion;
  /** Cartas jugadas en territorios vacíos y en territorios que el jugador ya va ganando. */
  openingRate: Proportion;
  leadingRate: Proportion;
  /** Fuerza del segundo frente a la del ganador, en territorios disputados. */
  runnerUpShare: number;
  /** Perdedores que quedaron por debajo de la mitad de la fuerza del ganador. */
  stragglers: Proportion;

  // ── Jugar a dos bandas ──
  /** Territorios en los que un jugador tiene cartas al empezar su turno. */
  fronts: number;
  /** Cartas distintas que tiene un jugador en la mano al empezar su turno. */
  handChoices: number;
  /** Jugadas hechas con dos o más frentes abiertos y dos o más cartas distintas en la mano. */
  twoFrontRate: Proportion;
  /** Jugadas que van al territorio donde el jugador ya tenía más cartas. */
  predictability: Proportion;
  /** Jugadas en un territorio distinto del de la jugada anterior del mismo jugador. */
  switchRate: Proportion;

  // ── Tensión de la partida ──
  /** Cambios de líder estimado de la partida, por cada 10 turnos. */
  gameLeadChanges: number;
  /** Parte de la partida en la que el ganador final no iba primero. */
  winnerBehind: number;
  /** Partidas en las que quien iba primero a tres cuartos de partida acabó ganando. */
  decidedEarly: Proportion;

  /** Turnos en los que se afecta a cartas de un rival o se bloquea un territorio. */
  interactionRate: Proportion;
  withdrawalsPerGame: number;
  hiddenPerGame: number;
}

const BONUS_KEYS: (BonusKind | 'none')[] = ['balance', 'allLocal', 'monoOther', 'localMajority', 'none'];
const ABILITIES = Object.keys(ABILITY_LABEL) as Ability[];

export function aggregate(label: string, records: readonly GameRecord[], cardsPerTerritory = 4): Report {
  const games = records.length;
  if (!games) throw new Error('No hay partidas que agregar.');
  const n = records[0].numPlayers;
  const types = CARD_TYPES.length;

  const seatWins = new Array<number>(n).fill(0);
  const botWins = new Map<string, { k: number; n: number }>();
  const reasons: Record<string, number> = {};
  let draws = 0;
  let firstConq = 0;
  let firstConqWins = 0;
  const turns: number[] = [];
  const rounds: number[] = [];
  const maxHand: number[] = [];

  let challenges = 0;
  let failed = 0;
  let initiatorWins = 0;
  let firstPlacerKnown = 0;
  let firstPlacerWins = 0;
  let upsets = 0;
  let forced = 0;
  let contested = 0;
  let close = 0;
  let blowouts = 0;
  let wonShort = 0;
  let cardsResolved = 0;
  let cardsWasted = 0;
  let stranded = 0;
  const participants: number[] = [];
  const leadChanges: number[] = [];
  const life: number[] = [];
  const winnerCards: Record<number, number> = {};
  const winnerTotals: number[] = [];
  const margins: number[] = [];
  const tiebreaks: Record<string, number> = {};
  const winnerBonus: Record<string, number> = Object.fromEntries(BONUS_KEYS.map((k) => [k, 0]));
  const anyBonus: Record<string, number> = Object.fromEntries(BONUS_KEYS.map((k) => [k, 0]));
  let piles = 0;
  const byCity: Record<string, number> = { toledo: 0, granada: 0 };

  const plays = new Array<number>(types).fill(0);
  const winnerPlays = new Array<number>(types).fill(0);
  let winnerSeats = 0;
  const inWinPile = new Array<number>(types).fill(0);
  const inAnyPile = new Array<number>(types).fill(0);

  const ab = Object.fromEntries(
    ABILITIES.map((a) => [a, { used: 0, noEffect: 0, onRival: 0, onOwn: 0, onSelf: 0, inChallenge: 0 }]),
  ) as Record<Ability, AbilityRecord>;
  let reshuffleGames = 0;
  let passes = 0;
  let decisions = 0;
  let options = 0;
  let winnerPoints = 0;
  let winnerPointSeats = 0;
  let allPoints = 0;
  const cap = cardsPerTerritory;
  const sum = {
    fronts: 0,
    handChoices: 0,
    twoFronts: 0,
    plays: 0,
    opening: 0,
    leading: 0,
    chasing: 0,
    withCards: 0,
    predictable: 0,
    afterFirst: 0,
    switching: 0,
    responseTurns: 0,
    responses: 0,
    gameLeadChanges: 0,
    winnerBehind: 0,
    decided: 0,
    decidedEarly: 0,
    interactions: 0,
    withdrawals: 0,
    hidden: 0,
    turns: 0,
    runnerUp: 0,
    runnerUpN: 0,
    losers: 0,
    stragglers: 0,
  };

  for (const r of records) {
    const teams = new Set(r.winners.map((p) => r.teamOf[p]));
    const share = teams.size ? 1 / teams.size : 0;
    if (r.draw) draws++;
    reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
    for (let p = 0; p < n; p++) {
      const won = r.winners.includes(p) ? share : 0;
      seatWins[(p - r.first + n) % n] += won;
      const b = botWins.get(r.seats[p]) ?? { k: 0, n: 0 };
      b.k += won;
      b.n += 1;
      botWins.set(r.seats[p], b);
      for (let t = 0; t < types; t++) {
        plays[t] += r.cardPlays[p][t];
        if (won > 0 && !r.draw) winnerPlays[t] += r.cardPlays[p][t];
      }
      if (won > 0 && !r.draw) winnerSeats++;
      allPoints += r.points[p];
      if (won > 0) {
        winnerPoints += r.points[p];
        winnerPointSeats++;
      }
    }
    if (r.firstConqueror >= 0) {
      firstConq++;
      if (!r.draw && r.winners.some((p) => r.teamOf[p] === r.teamOf[r.firstConqueror])) firstConqWins++;
    }
    turns.push(r.turns);
    rounds.push(r.turns / n);
    maxHand.push(r.maxHand);
    failed += r.failedChallenges;
    if (r.reshuffles > 0) reshuffleGames++;
    passes += r.passes;
    decisions += r.decisions;
    options += r.options;
    stranded += r.strandedCards;
    sum.fronts += r.fronts;
    sum.handChoices += r.handChoices;
    sum.twoFronts += r.playsTwoFronts;
    sum.plays += r.plays;
    sum.opening += r.playsOpening;
    sum.leading += r.playsLeading;
    sum.chasing += r.playsChasing;
    sum.withCards += r.playsWithCards;
    sum.predictable += r.playsPredictable;
    sum.afterFirst += r.playsAfterFirst;
    sum.switching += r.playsSwitching;
    sum.responseTurns += r.responseTurns;
    sum.responses += r.responses;
    sum.gameLeadChanges += r.gameLeadChanges;
    sum.interactions += r.interactions;
    sum.withdrawals += r.withdrawals;
    sum.hidden += r.hiddenPlays;
    sum.turns += r.turns;
    if (!r.draw) {
      sum.decided++;
      sum.winnerBehind += r.winnerBehind;
      if (r.leaderAtThreeQuarters) sum.decidedEarly++;
    }

    for (const c of r.challenges) {
      challenges++;
      if (c.winner === c.initiator) initiatorWins++;
      if (c.firstPlacer >= 0) {
        firstPlacerKnown++;
        if (c.firstPlacer === c.winner) firstPlacerWins++;
      }
      if (c.winner !== c.leader) upsets++;
      if (c.by === 'move') forced++;
      if (c.participants >= 2) {
        contested++;
        if (c.margin <= 2) close++;
        if (c.winnerTotal > 0) {
          sum.runnerUp += c.secondTotal / c.winnerTotal;
          sum.runnerUpN++;
        }
      }
      sum.losers += c.losers;
      sum.stragglers += c.stragglers;
      if (c.participants < 2 || c.margin >= 6) blowouts++;
      participants.push(c.participants);
      leadChanges.push(c.leadChanges);
      life.push(c.life);
      cardsResolved += c.winnerTypes.length + c.loserTypes.length;
      cardsWasted += c.loserTypes.length;
      winnerCards[c.winnerCards] = (winnerCards[c.winnerCards] ?? 0) + 1;
      winnerTotals.push(c.winnerTotal);
      margins.push(c.margin);
      if (c.tiebreak) tiebreaks[c.tiebreak] = (tiebreaks[c.tiebreak] ?? 0) + 1;
      winnerBonus[c.winnerBonus ?? 'none']++;
      for (const b of c.bonuses) {
        anyBonus[b ?? 'none']++;
        piles++;
      }
      byCity[c.city]++;
      for (const t of c.winnerTypes) {
        inWinPile[t]++;
        inAnyPile[t]++;
      }
      for (const t of c.loserTypes) inAnyPile[t]++;
    }
    for (const key of ABILITIES) {
      const src = r.abilities[key];
      const dst = ab[key];
      dst.used += src.used;
      dst.noEffect += src.noEffect;
      dst.onRival += src.onRival;
      dst.onOwn += src.onOwn;
      dst.onSelf += src.onSelf;
      dst.inChallenge += src.inChallenge;
    }
  }
  for (const [k, v] of Object.entries(winnerCards)) if (Number(k) < cap) wonShort += v;

  const totalSeats = games * n;
  const cards: CardStats[] = CARD_TYPES.map((t, i) => ({
    key: t.key,
    name: t.name,
    playsPerGame: plays[i] / games,
    winnerLift: winnerSeats && plays[i] ? winnerPlays[i] / winnerSeats / (plays[i] / totalSeats) : 0,
    inWinningPile: proportion(inWinPile[i], inAnyPile[i]),
  })).filter((c) => c.playsPerGame > 0);

  const abilities: AbilityStats[] = ABILITIES.map((key) => {
    const a = ab[key];
    return {
      ability: key,
      perGame: a.used / games,
      noEffect: proportion(a.noEffect, a.used + a.noEffect),
      onRival: proportion(a.onRival, a.used),
      onOwn: proportion(a.onOwn, a.used),
      onSelf: proportion(a.onSelf, a.used),
      inChallenge: proportion(a.inChallenge, a.used),
    };
  }).filter((a) => a.perGame > 0 || a.noEffect.n > 0);

  const bySeatOrder = seatWins.map((k) => proportion(k, games));
  const rates = bySeatOrder.map((p) => p.rate);
  const meanRate = rates.reduce((a, b) => a + b, 0) / rates.length;
  const seatVariance = rates.reduce((a, r) => a + (r - meanRate) ** 2, 0) / rates.length;
  const seatNoise = games ? (meanRate * (1 - meanRate)) / games : 0;

  return {
    label,
    numPlayers: n,
    games,
    bots: [...botWins.keys()].sort(),
    bySeatOrder,
    seatSpread: Math.max(...rates) - Math.min(...rates),
    seatImbalance: Math.sqrt(Math.max(0, seatVariance - seatNoise)),
    byBot: [...botWins.entries()].map(([bot, v]) => ({ bot, wins: proportion(v.k, v.n) })).sort((a, b) => b.wins.rate - a.wins.rate),
    draws: proportion(draws, games),
    reasons,
    turns: distribution(turns),
    rounds: distribution(rounds),
    firstConquerorWins: proportion(firstConqWins, firstConq),
    challengesPerGame: challenges / games,
    failedPerGame: failed / games,
    initiatorWins: proportion(initiatorWins, challenges),
    firstPlacerWins: proportion(firstPlacerWins, firstPlacerKnown),
    upsets: proportion(upsets, challenges),
    forced: proportion(forced, challenges),
    contested: proportion(contested, challenges),
    close: proportion(close, challenges),
    blowouts: proportion(blowouts, challenges),
    wonShort: proportion(wonShort, challenges),
    participants: distribution(participants),
    leadChanges: distribution(leadChanges),
    territoryLife: distribution(life),
    wastedCards: proportion(cardsWasted, cardsResolved),
    strandedPerGame: stranded / games,
    winnerCards,
    winnerTotal: distribution(winnerTotals),
    margin: distribution(margins),
    tiebreaks,
    winnerBonus: Object.fromEntries(BONUS_KEYS.map((k) => [k, proportion(winnerBonus[k], challenges)])),
    anyBonus: Object.fromEntries(BONUS_KEYS.map((k) => [k, proportion(anyBonus[k], piles)])),
    byCity,
    cards,
    abilities,
    reshuffleGames: proportion(reshuffleGames, games),
    passesPerGame: passes / games,
    maxHand: distribution(maxHand),
    optionsPerTurn: decisions ? options / decisions : 0,
    winnerPoints: winnerPointSeats ? winnerPoints / winnerPointSeats : 0,
    meanPoints: allPoints / totalSeats,
    responseRate: proportion(sum.responses, sum.responseTurns),
    chaseRate: proportion(sum.chasing, sum.plays),
    openingRate: proportion(sum.opening, sum.plays),
    leadingRate: proportion(sum.leading, sum.plays),
    runnerUpShare: sum.runnerUpN ? sum.runnerUp / sum.runnerUpN : 0,
    stragglers: proportion(sum.stragglers, sum.losers),
    fronts: decisions ? sum.fronts / decisions : 0,
    handChoices: decisions ? sum.handChoices / decisions : 0,
    twoFrontRate: proportion(sum.twoFronts, sum.plays),
    predictability: proportion(sum.predictable, sum.withCards),
    switchRate: proportion(sum.switching, sum.afterFirst),
    gameLeadChanges: sum.turns ? (sum.gameLeadChanges / sum.turns) * 10 : 0,
    winnerBehind: sum.decided ? sum.winnerBehind / sum.decided : 0,
    decidedEarly: proportion(sum.decidedEarly, sum.decided),
    interactionRate: proportion(sum.interactions, sum.turns),
    withdrawalsPerGame: sum.withdrawals / games,
    hiddenPerGame: sum.hidden / games,
  };
}

/** Valor p (bilateral) de la diferencia entre dos proporciones. */
export function pValue(a: Proportion, b: Proportion): number {
  if (!a.n || !b.n) return 1;
  const pooled = (a.k + b.k) / (a.n + b.n);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / a.n + 1 / b.n));
  if (se === 0) return 1;
  const z = Math.abs(a.rate - b.rate) / se;
  // Aproximación de la cola de la normal (Abramowitz-Stegun 26.2.17).
  const t = 1 / (1 + 0.2316419 * z);
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const tail = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return Math.min(1, 2 * tail);
}
