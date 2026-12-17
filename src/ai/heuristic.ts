/**
 * Bots sencillos: aleatorio y heurístico (voraz a un turno).
 *
 * El heurístico prueba cada jugada, completa el turno con las mejores sub-decisiones y puntúa
 * la posición resultante con una función de evaluación con pesos. Sirve de rival de referencia
 * para medir a ISMCTS, de política de simulación y, cambiando los pesos, de "estilo de juego".
 */
import { applyAction, cloneState, decisionActions, progress, rngInt, standing, toMove, type RngHolder } from '../engine/index.ts';
import type { PileScore } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { Bot } from './bot.ts';

export const randomBot: Bot = {
  name: 'random',
  choose(obs, _player, rng) {
    const actions = decisionActions(obs);
    return actions[rngInt(rng, actions.length)];
  },
};

export interface Weights {
  /** Valor de cada territorio conquistado por mi equipo. */
  territory: number;
  /** Penalización por cada territorio del rival más adelantado. */
  rivalTerritory: number;
  /** Ir ganando un territorio en desafío. */
  challengeLead: number;
  /** Ir perdiendo un territorio en desafío. */
  challengeBehind: number;
  /** Por cada carta mía en un territorio donde voy por delante. */
  cardAhead: number;
  /** Por cada carta mía en un territorio donde voy por detrás. */
  cardBehind: number;
  /** Por punto de ventaja (o desventaja) de fuerza en un territorio. */
  margin: number;
  /** Rival a una carta de proclamar un desafío que ganaría. */
  threat: number;
  /** Valor de cada carta en mano. */
  handCard: number;
  /** Ruido aleatorio añadido a la evaluación (variedad de juego). */
  noise: number;
}

export const BALANCED: Weights = {
  territory: 100,
  rivalTerritory: 45,
  challengeLead: 40,
  challengeBehind: 30,
  cardAhead: 5,
  cardBehind: 1.5,
  margin: 1.5,
  threat: 14,
  handCard: 1.2,
  noise: 0.5,
};

/** Estilos de juego: mismos principios, distintas prioridades. */
export const STYLES: Readonly<Record<string, Weights>> = {
  /** Equilibrado. */
  greedy: BALANCED,
  /** Acumula cartas rápido en un territorio para desafiar cuanto antes. */
  rusher: { ...BALANCED, cardAhead: 9, cardBehind: 4, margin: 0.8, threat: 6, handCard: 0.5 },
  /** Prioriza frenar al rival: amenazas y desafíos ajenos pesan más. */
  saboteur: { ...BALANCED, threat: 30, challengeBehind: 55, rivalTerritory: 80, cardAhead: 3 },
  /** Busca ventajas grandes de puntos y conserva la mano. */
  builder: { ...BALANCED, margin: 3, cardAhead: 3, handCard: 2.5 },
};

/** Avance hacia la victoria (fracción de la meta) que daría ganar ahora un territorio con esa pila. */
function gainIfWins(s: GameState, sc: PileScore | undefined): number {
  const cfg = s.setup.config;
  const v = cfg.victory;
  const pts = cfg.points.winnerBonus + (cfg.points.strength === 'none' || cfg.points.strength === 'losers' ? 0 : (sc?.total ?? 0));
  if (v.mode === 'points') return pts / v.points;
  if (v.mode === 'hybrid') return (1 + pts / v.exchange) / cfg.territoriesToWin;
  return 1 / cfg.territoriesToWin;
}

/** Evalúa una posición para `player`. Más alto es mejor. */
export function evaluate(s: GameState, player: number, w: Weights): number {
  const n = s.setup.numPlayers;
  const team = s.setup.teamOf[player];
  if (s.phase === 'over') {
    const mine = s.winners.some((p) => s.setup.teamOf[p] === team);
    const shared = new Set(s.winners.map((p) => s.setup.teamOf[p])).size;
    return mine ? 10_000 / shared : -10_000;
  }
  const cfg = s.setup.config;
  const cap = cfg.cardsPerTerritory;
  // Con la meta oficial (2 territorios), cada territorio vale w.territory.
  const unit = 2;

  const myProgress = progress(s, player);
  let rivalBest = 0;
  for (let p = 0; p < n; p++) if (s.setup.teamOf[p] !== team) rivalBest = Math.max(rivalBest, progress(s, p));
  let score = unit * (w.territory * myProgress - w.rivalTerritory * rivalBest);

  for (const slot of s.slots) {
    if (!slot) continue;
    const inChallenge = slot.challenge >= 0;
    const res = standing(s, slot, inChallenge ? slot.challenge : player);
    if (res.winner < 0) continue;
    const leaderIsMine = s.setup.teamOf[res.winner] === team;
    const gain = gainIfWins(s, res.scores.find((sc) => sc.player === res.winner));
    let mineBest = -1;
    let rivalTop = -1;
    let myCards = 0;
    for (const sc of res.scores) {
      if (s.setup.teamOf[sc.player] === team) {
        if (sc.total > mineBest) mineBest = sc.total;
        if (sc.player === player) myCards = sc.cards;
      } else if (sc.total > rivalTop) rivalTop = sc.total;
    }
    const margin = Math.max(mineBest, 0) - Math.max(rivalTop, 0);

    if (inChallenge) {
      // Un desafío abierto es casi un territorio adjudicado.
      if (leaderIsMine) score += w.challengeLead + (myProgress + gain >= 1 ? w.territory : 0);
      else score -= w.challengeBehind + (progress(s, res.winner) + gain >= 1 ? w.territory : 0);
      score += w.margin * margin * 0.5;
      continue;
    }

    if (mineBest >= 0) {
      score += (leaderIsMine ? w.cardAhead : w.cardBehind) * myCards + w.margin * margin;
    }
    // Amenaza: un rival a una carta del desafío en un territorio que va ganando.
    if (!leaderIsMine && slot.lockOwner < 0) {
      for (let p = 0; p < n; p++) {
        if (s.setup.teamOf[p] !== team && slot.piles[p].length === cap - 1) {
          score -= w.threat * (progress(s, p) + gain >= 1 ? 3 : 1);
          break;
        }
      }
    }
  }

  score += w.handCard * s.hands[player].length;
  return score;
}

/**
 * Aplica `action` y completa el turno del jugador eligiendo vorazmente las sub-decisiones
 * (objetivo del Ladrón, carta del Mensajero, etc.). Devuelve la evaluación resultante.
 */
function scoreAction(obs: GameState, action: Action, player: number, w: Weights): number {
  const s = cloneState(obs);
  applyAction(s, action);
  while (s.phase !== 'over' && s.pending && toMove(s) === player) {
    const options = decisionActions(s);
    let best = options[0];
    let bestValue = -Infinity;
    if (options.length > 1) {
      for (const opt of options) {
        const v = scoreAction(s, opt, player, w);
        if (v > bestValue) {
          bestValue = v;
          best = opt;
        }
      }
    }
    applyAction(s, best);
  }
  return evaluate(s, player, w);
}

export function heuristicBot(name: string, weights: Weights): Bot {
  return {
    name,
    choose(obs, player, rng: RngHolder) {
      const actions = decisionActions(obs);
      let best = actions[0];
      let bestValue = -Infinity;
      for (const a of actions) {
        const v = scoreAction(obs, a, player, weights) + (weights.noise ? weights.noise * (rngInt(rng, 1000) / 1000) : 0);
        if (v > bestValue) {
          bestValue = v;
          best = a;
        }
      }
      return best;
    },
  };
}

/** Elige con la heurística sin construir un bot (para simulaciones internas de ISMCTS). */
export function greedyChoice(s: GameState, actions: readonly Action[], w: Weights): Action {
  const player = toMove(s);
  let best = actions[0];
  let bestValue = -Infinity;
  for (const a of actions) {
    const v = scoreAction(s, a, player, w);
    if (v > bestValue) {
      bestValue = v;
      best = a;
    }
  }
  return best;
}
