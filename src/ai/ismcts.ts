/**
 * ISMCTS: Information Set Monte Carlo Tree Search, variante de observador único (SO-ISMCTS).
 *
 * Algoritmo de Cowling, Powley y Whitehouse, "Information Set Monte Carlo Tree Search",
 * IEEE Transactions on Computational Intelligence and AI in Games 4(2), 2012. La estructura
 * sigue la implementación de referencia de OpenSpiel (open_spiel/algorithms/ismcts, Apache-2.0)
 * y la de los autores: un único árbol compartido por todas las determinizaciones, con selección
 * UCB1 corregida por disponibilidad de cada jugada.
 *
 * En cada iteración:
 *   1. Determinizar: se sortea un estado compatible con lo que ve el observador.
 *   2. Seleccionar: se baja por el árbol con UCB1, considerando solo las jugadas legales en esa
 *      determinización y contando cuántas veces estuvo disponible cada una.
 *   3. Expandir: se añade un nodo para una jugada legal aún no explorada.
 *   4. Simular: se termina la partida con una política de simulación.
 *   5. Retropropagar: cada nodo acumula la recompensa del jugador que hizo la jugada.
 */
import { actionKey, applyAction, determinize, decisionActions, rewards, rngInt, rngNext, toMove, type RngHolder } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { Bot } from './bot.ts';
import { BALANCED, evaluate, greedyChoice, type Weights } from './heuristic.ts';

export interface IsmctsOptions {
  /** Iteraciones por decisión. */
  iterations: number;
  /** Límite de tiempo por decisión en ms (0 = sin límite). Se respeta además de `iterations`. */
  timeMs: number;
  /** Constante de exploración de UCB1 (0,7 en el artículo original). */
  exploration: number;
  /**
   * Política de simulación:
   * - random: jugadas al azar hasta el final.
   * - mixed: en cada jugada, con probabilidad `greedy` se usa la heurística y si no, azar.
   */
  rollout: 'random' | 'mixed';
  /** Probabilidad de jugada heurística en la simulación 'mixed'. */
  greedy: number;
  /**
   * Profundidad máxima de la simulación en turnos (0 = hasta el final). Al cortar, la posición
   * se valora con la función de evaluación heurística.
   */
  rolloutTurns: number;
  /** Pesos de la heurística usada en simulación y corte. */
  weights: Weights;
}

export const ISMCTS_DEFAULTS: IsmctsOptions = {
  iterations: 2000,
  timeMs: 0,
  exploration: 0.7,
  rollout: 'random',
  greedy: 0.5,
  // Medido en partidas de prueba: cortar a 6 turnos y evaluar gana a la simulación completa
  // a igualdad de tiempo (55,8 % en 500 partidas de 2 jugadores) y es más del doble de rápido.
  rolloutTurns: 6,
  weights: { ...BALANCED, noise: 0 },
};

class Node {
  readonly parent: Node | null;
  /** Clave de la jugada que lleva a este nodo. */
  readonly key: number;
  /** Jugador que hizo esa jugada. */
  readonly actor: number;
  visits = 0;
  /** Recompensa acumulada desde el punto de vista de `actor`. */
  total = 0;
  /** Veces que la jugada estuvo disponible cuando se visitó el padre. */
  avail = 0;
  readonly children = new Map<number, Node>();

  constructor(parent: Node | null, key: number, actor: number) {
    this.parent = parent;
    this.key = key;
    this.actor = actor;
  }
}

export interface SearchResult {
  action: Action;
  iterations: number;
  /** Estadísticas de las jugadas de la raíz, de más a menos visitada. */
  children: { action: Action; visits: number; value: number }[];
}

/** Recompensa aproximada de una posición no terminal, a partir de la evaluación heurística. */
function softRewards(s: GameState, w: Weights): number[] {
  const n = s.setup.numPlayers;
  const teamOf = s.setup.teamOf;
  // Softmax por equipos con temperatura: una ventaja de ~100 puntos (un territorio) pesa mucho.
  const teamValue = new Map<number, number>();
  const teamSize = new Map<number, number>();
  for (let p = 0; p < n; p++) {
    const v = Math.exp(evaluate(s, p, w) / 60);
    teamValue.set(teamOf[p], (teamValue.get(teamOf[p]) ?? 0) + v);
    teamSize.set(teamOf[p], (teamSize.get(teamOf[p]) ?? 0) + 1);
  }
  let sum = 0;
  for (const [team, v] of teamValue) {
    const mean = v / teamSize.get(team)!;
    teamValue.set(team, mean);
    sum += mean;
  }
  const out: number[] = [];
  for (let p = 0; p < n; p++) out.push(teamValue.get(teamOf[p])! / sum);
  return out;
}

function rollout(s: GameState, opts: IsmctsOptions, rng: RngHolder): number[] {
  const limit = opts.rolloutTurns > 0 ? s.turn + opts.rolloutTurns : Infinity;
  while (s.phase !== 'over') {
    if (s.turn >= limit && !s.pending) return softRewards(s, opts.weights);
    const actions = decisionActions(s);
    let a: Action;
    if (actions.length === 1) a = actions[0];
    else if (opts.rollout === 'mixed' && rngNext(rng) < opts.greedy) a = greedyChoice(s, actions, opts.weights);
    else a = actions[rngInt(rng, actions.length)];
    applyAction(s, a);
  }
  return rewards(s);
}

/**
 * Busca la mejor jugada para `observer` desde su observación `obs`.
 * `obs` debe ser un estado en el que le toca decidir a `observer` (ver toMove).
 */
export function ismctsSearch(obs: GameState, observer: number, options: Partial<IsmctsOptions>, rng: RngHolder): SearchResult {
  const opts: IsmctsOptions = { ...ISMCTS_DEFAULTS, ...options };
  const rootActions = decisionActions(obs);
  if (!rootActions.length) throw new Error('No hay jugadas legales.');
  const root = new Node(null, -1, -1);
  const c = opts.exploration;
  const deadline = opts.timeMs > 0 ? performance.now() + opts.timeMs : Infinity;

  let done = 0;
  if (rootActions.length > 1) {
    for (; done < opts.iterations; done++) {
      if ((done & 31) === 0 && performance.now() > deadline) break;

      // 1. Determinizar.
      const s = determinize(obs, observer, rng);
      let node = root;

      // 2-3. Seleccionar y expandir.
      while (s.phase !== 'over') {
        const actions = decisionActions(s);
        let untried = 0;
        let pick = -1;
        let best: Node | null = null;
        let bestValue = -Infinity;
        let bestIdx = -1;
        for (let i = 0; i < actions.length; i++) {
          const child = node.children.get(actionKey(s, actions[i]));
          if (!child) {
            // Muestreo uniforme entre las jugadas sin explorar (reservoir sampling).
            untried++;
            if (rngInt(rng, untried) === 0) pick = i;
            continue;
          }
          child.avail++;
          const value = child.total / child.visits + c * Math.sqrt(Math.log(child.avail) / child.visits);
          if (value > bestValue) {
            bestValue = value;
            best = child;
            bestIdx = i;
          }
        }
        if (untried > 0) {
          const a = actions[pick];
          const child = new Node(node, actionKey(s, a), toMove(s));
          child.avail = 1;
          node.children.set(child.key, child);
          applyAction(s, a);
          node = child;
          break;
        }
        applyAction(s, actions[bestIdx]);
        node = best!;
      }

      // 4. Simular.
      const reward = rollout(s, opts, rng);

      // 5. Retropropagar.
      for (let nd: Node | null = node; nd && nd.parent; nd = nd.parent) {
        nd.visits++;
        nd.total += reward[nd.actor];
      }
    }
  }

  const children = rootActions
    .map((action) => {
      const child = root.children.get(actionKey(obs, action));
      return { action, visits: child?.visits ?? 0, value: child && child.visits ? child.total / child.visits : 0 };
    })
    .sort((a, b) => b.visits - a.visits || b.value - a.value);
  return { action: children[0].action, iterations: done, children };
}

export function ismctsBot(name: string, options: Partial<IsmctsOptions>): Bot {
  return {
    name,
    choose(obs, player, rng) {
      return ismctsSearch(obs, player, options, rng).action;
    },
  };
}
