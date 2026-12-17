/**
 * Nota de diversión de una configuración de reglas.
 *
 * La nota resume, con criterios explícitos, lo que el autor quiere del juego:
 * lucha por los territorios, motivos para pelear hasta el final, justicia, estrategia ligera
 * (incluido jugar a dos bandas), tensión de partida y sencillez.
 *
 * Los criterios siguen los que usa la investigación en evaluación automática de juegos
 * (C. Browne, "Evolutionary Game Design", 2011: ventaja, compleción, duración, dramatismo,
 * incertidumbre, cambio de líder, interacción, profundidad), adaptados a un juego de cartas de
 * control de territorios.
 *
 * Cada métrica se convierte en una utilidad de 0 a 10 con dos umbrales: el valor que consideramos
 * inaceptable (0) y el ideal (10). Un pilar es la media de sus utilidades y la nota es la media
 * ponderada de los pilares, menos una penalización por defectos graves (partidas que no acaban,
 * asientos desiguales…): un juego injusto o interminable no se arregla con más lucha.
 * Los umbrales y los pesos están aquí, a la vista, para poder discutirlos.
 * `docs/sistema-evaluacion.md` explica cómo se ha validado.
 */
import type { Report } from './stats.ts';

/** Lo que se guarda de cada configuración y número de jugadores. */
export interface Metrics {
  games: number;
  turns: number;
  draws: number;
  exhausted: number;
  seatSpread: number;
  seatImbalance: number;
  firstMinusLast: number;
  firstConquerorWins: number;
  participants: number;
  contested: number;
  close: number;
  blowouts: number;
  leadChanges: number;
  firstPlacerWins: number;
  initiatorWins: number;
  upsets: number;
  wasted: number;
  bonusA: number;
  options: number;
  responseRate: number;
  chaseRate: number;
  openingRate: number;
  runnerUpShare: number;
  stragglers: number;
  fronts: number;
  handChoices: number;
  twoFrontRate: number;
  predictability: number;
  switchRate: number;
  gameLeadChanges: number;
  winnerBehind: number;
  decidedEarly: number;
  interactionRate: number;
  withdrawals: number;
  hiddenPlays: number;
  challenges: number;
  /** Partidas en las que se agotó el mazo y hubo que rebarajar los descartes (mediciones recientes). */
  reshuffles?: number;
  /** Mano más grande que llegó a tener un jugador, de media (mediciones recientes). */
  maxHand?: number;
}

export function metricsOf(r: Report): Metrics {
  return {
    games: r.games,
    turns: r.turns.mean,
    draws: r.draws.rate,
    exhausted: ((r.reasons.territoriesExhausted ?? 0) + (r.reasons.turnLimit ?? 0) + (r.reasons.stalemate ?? 0)) / r.games,
    seatSpread: r.seatSpread,
    seatImbalance: r.seatImbalance,
    firstMinusLast: r.bySeatOrder[0].rate - r.bySeatOrder[r.bySeatOrder.length - 1].rate,
    firstConquerorWins: r.firstConquerorWins.rate,
    participants: r.participants.mean,
    contested: r.contested.rate,
    close: r.close.rate,
    blowouts: r.blowouts.rate,
    leadChanges: r.leadChanges.mean,
    firstPlacerWins: r.firstPlacerWins.rate,
    initiatorWins: r.initiatorWins.rate,
    upsets: r.upsets.rate,
    wasted: r.wastedCards.rate,
    bonusA: r.winnerBonus.balance.rate,
    options: r.optionsPerTurn,
    responseRate: r.responseRate.rate,
    chaseRate: r.chaseRate.rate,
    openingRate: r.openingRate.rate,
    runnerUpShare: r.runnerUpShare,
    stragglers: r.stragglers.rate,
    fronts: r.fronts,
    handChoices: r.handChoices,
    twoFrontRate: r.twoFrontRate.rate,
    predictability: r.predictability.rate,
    switchRate: r.switchRate.rate,
    gameLeadChanges: r.gameLeadChanges,
    winnerBehind: r.winnerBehind,
    decidedEarly: r.decidedEarly.rate,
    interactionRate: r.interactionRate.rate,
    withdrawals: r.withdrawalsPerGame,
    hiddenPlays: r.hiddenPerGame,
    reshuffles: r.reshuffleGames.rate,
    maxHand: r.maxHand.mean,
    challenges: r.challengesPerGame,
  };
}

export type Pillar = 'lucha' | 'final' | 'justicia' | 'estrategia' | 'tension' | 'sencillez';

export const PILLAR_LABEL: Record<Pillar, string> = {
  lucha: 'Lucha',
  final: 'Hasta el final',
  justicia: 'Justicia',
  estrategia: 'Estrategia',
  tension: 'Tensión',
  sencillez: 'Sencillez',
};

/** Pesos de los pilares. Suman 1. */
export const WEIGHTS: Record<Pillar, number> = {
  lucha: 0.22,
  final: 0.18,
  justicia: 0.18,
  estrategia: 0.18,
  tension: 0.1,
  sencillez: 0.14,
};

/** Minutos estimados por turno. */
export const MINUTES_PER_TURN = 0.5;

/** Lleva x a 0–10: `zero` da 0 e `ideal` da 10 (sirve en los dos sentidos). */
export function utility(x: number, zero: number, ideal: number): number {
  return Math.max(0, Math.min(10, (10 * (x - zero)) / (ideal - zero)));
}

/** 10 dentro de [lo, hi]; baja linealmente hasta 0 en `min` por abajo y en `max` por arriba. */
export function band(x: number, min: number, lo: number, hi: number, max: number): number {
  if (x < lo) return utility(x, min, lo);
  if (x > hi) return utility(x, max, hi);
  return 10;
}

export interface SubScore {
  key: string;
  label: string;
  pillar: Pillar;
  /** Valor medido (ya en la unidad en que se muestra). */
  value: number;
  score: number;
}

export interface SkillData {
  /** Victorias de la IA fuerte y partidas, por número de jugadores. */
  [players: number]: { wins: number; games: number };
}

/**
 * Coste en reglas de cada variante: lo que habría que añadir al reglamento para jugarla.
 * 0 = no añade nada; negativo = simplifica. Es un criterio, no una medida.
 */
export const RULE_COST: Record<string, number> = {
  'tres-territorios': -0.5,
  'territorios-max-3': -0.25,
  'territorios-jugadores': -0.25,
  '5j-3-territorios': 0,
  'dos-bonos': -1,
  'bonos-color-altos': 0,
  'bono-desde-2-cartas': 0.5,
  'bonos-por-cartas': 0.5,
  'compensar-inicio': 0.5,
  'mano-5': 0,
  'desafio-3': 0,
  'desafio-5': 0,
  'ganar-3': 0,
  'respuesta-doble': 0.75,
  'consuelo-roba': 0.75,
  'victoria-puntos': 2,
  'victoria-canje': 3,
  'canje-todos-suman': 3,
  'canje-a-20': 0,
  'canje-rivales-suman': 3,
  'canje-en-turno': 0,
  'final-desafios-abiertos': 0.25,
  'canje-final-automatico': 0.25,
  'final-recuento': 0.5,
  'ganar-4': 0,
  'volteador-cualquier-carta': 0,
  'alguacil-cualquier-valor': 0,
  'segundo-puntua': 2.5,
  'retirada-mano': 1,
  'retirada-canje': 2.5,
  'retirada-todo-o-nada': 3,
  'retirada-canje-fuerza': 4,
  'carta-volteador': 1.5,
  'carta-alguacil': 1.5,
  'carta-heraldo': 1,
  'mensajero-cualquier-valor': -0.25,
  'mensajero-propio': 0,
  'mensajero-libre': 0,
  'ojeador-sin-carta-extra': 0,
  'cualquier-carta': -0.25,
  'respuesta-dos-cartas': 0.75,
  'dos-jugadores-desafio-5': 0.25,
  'dos-jugadores-una-carta': 0.25,
  'candado-1-turno': 0,
  'candado-permanente': 0,
  'carta-tapada': 1,
  'carta-tapada-protegida': 1.25,
  'carta-tapada-vale-1': 1,
  'candado-libre': -0.5,
  'candado-igualdad': 0,
  'candado-jugable-en-superioridad': -0.25,
  'habilidades-opcionales': 0.5,
  'desafio-opcional': 0.5,
  'solo-4-puntuan': 0,
};

export function ruleCost(configName: string, overrides: Record<string, number> = {}): number {
  let cost = 0;
  for (const item of configName.split('+')) cost += overrides[item] ?? RULE_COST[item] ?? 0;
  return cost;
}

/** Con qué pesos y con qué costes en reglas se calcula la nota. */
export interface Profile {
  key: string;
  label: string;
  weights: Record<Pillar, number>;
  /** Costes en reglas que sustituyen a los de `RULE_COST`. */
  costs: Record<string, number>;
}

/** El perfil con el que se validó la nota (docs/sistema-evaluacion.md). */
export const PROFILE_BASE: Profile = { key: 'base', label: 'criterio original', weights: WEIGHTS, costs: {} };

/**
 * Criterio del autor (15 y 16-12-2026): llevar la cuenta de puntos del canje no es mucho más complejo,
 * y no le importa que el juego sea algo menos sencillo. El canje cuenta como una regla corriente y la
 * sencillez pesa la mitad; lo que pierde se reparte entre lucha, hasta el final, justicia y estrategia.
 */
export const PROFILE_AUTOR: Profile = {
  key: 'autor',
  label: 'criterio del autor',
  weights: { lucha: 0.24, final: 0.2, justicia: 0.2, estrategia: 0.19, tension: 0.1, sencillez: 0.07 },
  costs: { 'victoria-canje': 1, 'canje-todos-suman': 1, 'canje-rivales-suman': 1 },
};

export const PROFILES: Record<string, Profile> = { base: PROFILE_BASE, autor: PROFILE_AUTOR };

/** Utilidades de una configuración para un número de jugadores. */
export function subScores(m: Metrics, players: number, skillEdge: number | null, cost: number): SubScore[] {
  const pct = (x: number): number => x * 100;
  const fair = 100 / Math.max(1, m.participants); // lo justo con ese número de jugadores por territorio
  const firstPlacerExcess = pct(m.firstPlacerWins) - fair;
  const initiatorExcess = pct(m.initiatorWins) - fair;
  const snowball = pct(m.firstConquerorWins) - 100 / players;
  const minutes = m.turns * MINUTES_PER_TURN;
  const noWinner = pct(Math.max(m.draws, m.exhausted));
  const out: SubScore[] = [];
  const add = (pillar: Pillar, key: string, label: string, value: number, score: number): void => {
    out.push({ pillar, key, label, value, score });
  };

  // ── Lucha por los territorios ──
  add('lucha', 'contested', 'Territorios disputados (%)', pct(m.contested), utility(pct(m.contested), 50, 95));
  add('lucha', 'close', 'Reñidos, por 2 puntos o menos (%)', pct(m.close), utility(pct(m.close), 20, 65));
  add('lucha', 'blowouts', 'Paseos (%)', pct(m.blowouts), utility(pct(m.blowouts), 55, 10));
  add('lucha', 'leadChanges', 'Cambios de líder por territorio', m.leadChanges, utility(m.leadChanges, 1, 4));

  // ── Pelear hasta el final ──
  add('final', 'response', 'Responde a un desafío rival (%)', pct(m.responseRate), utility(pct(m.responseRate), 25, 75));
  add('final', 'chase', 'Cartas jugadas yendo por detrás (%)', pct(m.chaseRate), utility(pct(m.chaseRate), 20, 50));
  add('final', 'runnerUp', 'Fuerza del segundo frente al ganador (%)', pct(m.runnerUpShare), utility(pct(m.runnerUpShare), 50, 85));
  add('final', 'stragglers', 'Perdedores descolgados (%)', pct(m.stragglers), utility(pct(m.stragglers), 55, 15));
  add('final', 'upsets', 'Vuelcos en el turno de respuesta (%)', pct(m.upsets), utility(pct(m.upsets), 15, 50));

  // ── Justicia ──
  add('justicia', 'firstPlacer', 'Ventaja del primero en colocar (pp)', firstPlacerExcess, utility(firstPlacerExcess, 25, 0));
  // Que iniciar dé una ventaja pequeña está bien; que no dé ninguna, o que sea decisiva, no.
  add('justicia', 'initiator', 'Ventaja de quien inicia el desafío (pp)', initiatorExcess, band(initiatorExcess, -20, 0, 10, 35));
  add('justicia', 'seats', 'Desequilibrio entre asientos (pp)', pct(m.seatImbalance), utility(pct(m.seatImbalance), 8, 1.5));
  add('justicia', 'snowball', 'Ventaja de conquistar primero (pp)', snowball, utility(snowball, 45, 10));
  add('justicia', 'completion', 'Partidas sin ganador claro (%)', noWinner, utility(noWinner, 15, 0));

  // ── Estrategia ligera ──
  if (skillEdge !== null) {
    // Que pensar se note, sin que el que mejor juega gane siempre.
    add('estrategia', 'skill', 'Ventaja de jugar bien (0 azar, 100 gana siempre)', skillEdge * 100, band(skillEdge * 100, 0, 22, 45, 80));
  }
  add('estrategia', 'choices', 'Cartas distintas entre las que elegir', m.handChoices, utility(m.handChoices, 1, 3.3));
  add('estrategia', 'twoFronts', 'Jugadas a dos bandas (%)', pct(m.twoFrontRate), utility(pct(m.twoFrontRate), 5, 45));
  add('estrategia', 'unpredictable', 'Jugadas fuera de su territorio principal (%)', pct(1 - m.predictability), utility(pct(1 - m.predictability), 15, 50));
  add('estrategia', 'interaction', 'Turnos que afectan a un rival (%)', pct(m.interactionRate), utility(pct(m.interactionRate), 8, 28));

  // ── Tensión de la partida ──
  // Con n jugadores, un líder elegido al azar acierta el ganador 1 de cada n veces: se mide frente a eso.
  // Lo ideal es una partida abierta en la que ir por delante sirva de algo, sin que quede sentenciada.
  const behindRatio = m.winnerBehind / (1 - 1 / players);
  const decidedLift = m.decidedEarly * players;
  add('tension', 'gameLead', 'Cambios de líder de la partida (por 10 turnos)', m.gameLeadChanges, utility(m.gameLeadChanges, 1.5, 4.5));
  add('tension', 'winnerBehind', 'Ganador por detrás (1 = como al azar)', behindRatio, band(behindRatio, 0.2, 0.55, 0.9, 1.2));
  add('tension', 'decided', 'Acierto del líder a tres cuartos (1 = al azar)', decidedLift, band(decidedLift, 0.8, 1.25, 2.2, 3.6));
  // Una partida necesita varias batallas para tener arco: con una sola no hay remontada posible.
  add('tension', 'battles', 'Desafíos resueltos por partida', m.challenges, band(m.challenges, 1, 3, 8, 14));

  // ── Sencillez y ritmo ──
  add('sencillez', 'rules', 'Coste en reglas', cost, utility(cost, 3.5, -1));
  add('sencillez', 'options', 'Opciones por turno', m.options, band(m.options, 2, 5, 16, 32));
  add('sencillez', 'duration', 'Duración (min)', minutes, band(minutes, 4, 10, 30, 50));
  return out;
}

export interface Defect {
  key: string;
  label: string;
  /** Puntos que resta a la nota. */
  penalty: number;
}

/**
 * Defectos graves. Se miran con el número de jugadores en que peor sale (un juego roto con
 * 4 jugadores está roto) y restan directamente de la nota: no se compensan con otros pilares.
 */
export function defectsOf(perPlayers: Record<number, Metrics>, edge: number | null): Defect[] {
  const list = Object.values(perPlayers);
  const worst = (f: (m: Metrics) => number): number => Math.max(...list.map(f));
  const out: Defect[] = [];
  const add = (key: string, label: string, penalty: number): void => {
    if (penalty > 0.05) out.push({ key, label, penalty });
  };
  // Partidas que no terminan con un ganador claro: 3 % es tolerable; desde un tercio, el máximo.
  add('completion', 'partidas sin ganador', Math.min(3, 10 * Math.max(0, worst((m) => Math.max(m.draws, m.exhausted)) - 0.03)));
  // Más de 35 minutos deja de ser un juego ligero.
  add('duration', 'partidas largas', Math.min(2, Math.max(0, worst((m) => m.turns) * MINUTES_PER_TURN - 35) / 10));
  // El asiento no debe decidir: penaliza a partir de 8 pp de desequilibrio real (donde su utilidad ya es 0).
  add('seats', 'asientos desiguales', Math.min(2, Math.max(0, worst((m) => m.seatImbalance) * 100 - 8) / 4));
  // Sin cartas entre las que elegir no hay decisiones.
  add('choices', 'sin cartas entre las que elegir', Math.min(2, Math.max(0, 2 - Math.min(...list.map((m) => m.handChoices)))));
  // Si pensar no sirve de nada, es una lotería.
  if (edge !== null) add('luck', 'casi todo azar', Math.min(1.5, Math.max(0, 0.1 - edge) * 15));
  return out;
}

export interface FunScore {
  /** Nota final: media ponderada de los pilares menos la penalización. */
  overall: number;
  /** Media ponderada de los pilares, antes de penalizar. */
  base: number;
  penalty: number;
  defects: Defect[];
  /** Error típico de la nota, estimado partiendo las partidas en bloques. */
  se: number;
  /** Parte de ese error que viene de medir «jugar bien» con un número limitado de partidas. */
  skillSe: number;
  /** La nota recalculada dejando fuera cada bloque de partidas (para comparar dos configuraciones). */
  leaveOut: number[];
  pillars: Record<Pillar, number>;
  /** Utilidades medias entre números de jugadores. */
  subs: SubScore[];
  alerts: string[];
}

export interface ConfigData {
  config: string;
  tag: string;
  bot: string;
  weak: string;
  /** Métricas por número de jugadores, con todas las partidas. */
  players: Record<number, Metrics>;
  /** Las mismas métricas en bloques disjuntos de partidas, para medir la precisión. */
  folds: Record<number, Metrics[]>;
  /** Las métricas con todas las partidas menos las de un bloque (uno por bloque). */
  jack?: Record<number, Metrics[]>;
  skill: SkillData;
  /** Por carta: jugadas por partida, ventaja del ganador y presencia en pila ganadora (media entre jugadores). */
  cards: Record<string, { plays: number; lift: number; inWinningPile: number }>;
  /** Habilidades: usos con efecto por partida y fracción sin efecto. */
  abilities: Record<string, { perGame: number; noEffect: number }>;
}

/** Ventaja de la IA fuerte como fracción del máximo posible, promediada entre números de jugadores. */
export function skillEdge(skill: SkillData): number | null {
  const edges: number[] = [];
  for (const [n, v] of Object.entries(skill)) {
    if (!v.games) continue;
    const chance = 1 / Number(n);
    edges.push((v.wins / v.games - chance) / (1 - chance));
  }
  return edges.length ? edges.reduce((a, b) => a + b, 0) / edges.length : null;
}

/** Error típico de esa ventaja: el de una proporción, por cada número de jugadores. */
export function skillEdgeSe(skill: SkillData): number {
  let variance = 0;
  let k = 0;
  for (const [n, v] of Object.entries(skill)) {
    if (!v.games) continue;
    const p = Math.min(0.98, Math.max(0.02, v.wins / v.games));
    const chance = 1 / Number(n);
    variance += (p * (1 - p)) / v.games / (1 - chance) ** 2;
    k++;
  }
  return k ? Math.sqrt(variance) / k : 0;
}

function pillarsOf(perPlayers: Record<number, Metrics>, edge: number | null, cost: number): { pillars: Record<Pillar, number>; subs: SubScore[] } {
  const counts = Object.keys(perPlayers).map(Number);
  const all = counts.map((n) => subScores(perPlayers[n], n, edge, cost));
  // Media de cada utilidad entre números de jugadores.
  const subs: SubScore[] = all[0].map((s, i) => ({
    ...s,
    value: all.reduce((a, list) => a + list[i].value, 0) / all.length,
    score: all.reduce((a, list) => a + list[i].score, 0) / all.length,
  }));
  const pillars = {} as Record<Pillar, number>;
  for (const pillar of Object.keys(WEIGHTS) as Pillar[]) {
    const mine = subs.filter((s) => s.pillar === pillar);
    pillars[pillar] = mine.reduce((a, s) => a + s.score, 0) / mine.length;
  }
  return { pillars, subs };
}

export function overallOf(pillars: Record<Pillar, number>, weights: Record<Pillar, number> = WEIGHTS): number {
  let total = 0;
  let w = 0;
  for (const pillar of Object.keys(weights) as Pillar[]) {
    total += weights[pillar] * pillars[pillar];
    w += weights[pillar];
  }
  return total / w;
}

export function funScore(data: ConfigData, weights: Record<Pillar, number> = WEIGHTS, costs: Record<string, number> = {}): FunScore {
  const edge = skillEdge(data.skill);
  const cost = ruleCost(data.config, costs);
  const { pillars, subs } = pillarsOf(data.players, edge, cost);
  const base = overallOf(pillars, weights);
  const defects = defectsOf(data.players, edge);
  const penalty = defects.reduce((a, d) => a + d.penalty, 0);
  const overall = Math.max(0, base - penalty);

  // Precisión. Lo mejor es el «jackknife»: la nota recalculada dejando fuera cada bloque de partidas.
  // Si la medición es antigua y no lo trae, se usa la dispersión de la nota entre bloques.
  const scoreOf = (per: Record<number, Metrics>): number => {
    const foldPenalty = defectsOf(per, edge).reduce((a, d) => a + d.penalty, 0);
    return Math.max(0, overallOf(pillarsOf(per, edge, cost).pillars, weights) - foldPenalty);
  };
  const blocks = data.jack ?? data.folds;
  const counts = Object.keys(blocks).map(Number);
  const k = Math.min(...counts.map((n) => blocks[n].length));
  const partial: number[] = [];
  for (let f = 0; f < k; f++) {
    const per: Record<number, Metrics> = {};
    for (const n of counts) per[n] = blocks[n][f];
    partial.push(scoreOf(per));
  }
  const mean = partial.reduce((a, b) => a + b, 0) / Math.max(1, k);
  const spread = partial.reduce((a, b) => a + (b - mean) ** 2, 0);
  const playSe = k < 2 ? 0 : data.jack ? Math.sqrt(((k - 1) / k) * spread) : Math.sqrt(spread / (k - 1) / k);
  const leaveOut = data.jack ? partial : [];

  // «Jugar bien» se mide con otras partidas: su incertidumbre se suma aparte, viendo cuánto cambia
  // la nota al mover esa ventaja un error típico arriba y abajo.
  let skillSe = 0;
  if (edge !== null) {
    const step = skillEdgeSe(data.skill);
    const at = (e: number): number => {
      const penaltyAt = defectsOf(data.players, e).reduce((a, d) => a + d.penalty, 0);
      return Math.max(0, overallOf(pillarsOf(data.players, e, cost).pillars, weights) - penaltyAt);
    };
    skillSe = Math.abs(at(edge + step) - at(edge - step)) / 2;
  }
  const se = Math.hypot(playSe, skillSe);

  const alerts = defects.map((d) => d.label);
  if (edge !== null && edge > 0.6) alerts.push('la IA sencilla no sabe jugarla');
  return { overall, base, penalty, defects, se, skillSe, leaveOut, pillars, subs, alerts };
}

/**
 * Diferencia de nota entre dos configuraciones medidas con las mismas partidas (mismas semillas).
 * Al estar emparejadas, gran parte del azar se cancela y el error de la diferencia es menor
 * que el de cada nota por separado.
 */
export function scoreDiff(a: FunScore, b: FunScore): { diff: number; se: number } {
  const diff = a.overall - b.overall;
  const k = a.leaveOut.length;
  if (k < 2 || b.leaveOut.length !== k) return { diff, se: Math.hypot(a.se, b.se) };
  const d = a.leaveOut.map((v, i) => v - b.leaveOut[i]);
  const mean = d.reduce((x, y) => x + y, 0) / k;
  const paired = Math.sqrt(((k - 1) / k) * d.reduce((x, y) => x + (y - mean) ** 2, 0));
  return { diff, se: Math.hypot(paired, a.skillSe, b.skillSe) };
}
