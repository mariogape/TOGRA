/**
 * Registro de bots. Un bot se describe con una cadena:
 *
 *   random                      jugadas al azar
 *   greedy | rusher | saboteur | builder
 *                               heurístico voraz con distintos estilos
 *   ismcts[:iteraciones[:opciones]]
 *                               ISMCTS; opciones separadas por "+" (o por comas):
 *                               rollout=random|mixed, greedy=0.5, turns=0, c=0.7, ms=0
 *
 * Ejemplos: "ismcts:2000", "ismcts:1500:rollout=mixed+greedy=0.3", "ismcts:0:ms=1500".
 */
import type { Bot } from './bot.ts';
import { STYLES, heuristicBot, randomBot } from './heuristic.ts';
import { ISMCTS_DEFAULTS, ismctsBot, type IsmctsOptions } from './ismcts.ts';

export * from './bot.ts';
export * from './heuristic.ts';
export * from './ismcts.ts';

export function parseIsmctsOptions(spec: string): Partial<IsmctsOptions> {
  const [, iter, extra] = spec.split(':');
  const opts: Partial<IsmctsOptions> = {};
  if (iter !== undefined && iter !== '') {
    const n = Number(iter);
    if (!Number.isFinite(n) || n < 0) throw new Error(`Iteraciones no válidas en "${spec}"`);
    opts.iterations = n;
  }
  for (const pair of (extra ?? '').split(/[,+]/).filter(Boolean)) {
    const [k, v] = pair.split('=');
    switch (k) {
      case 'rollout':
        if (v !== 'random' && v !== 'mixed') throw new Error(`rollout debe ser random o mixed en "${spec}"`);
        opts.rollout = v;
        break;
      case 'greedy':
        opts.greedy = Number(v);
        break;
      case 'turns':
        opts.rolloutTurns = Number(v);
        break;
      case 'c':
        opts.exploration = Number(v);
        break;
      case 'ms':
        opts.timeMs = Number(v);
        break;
      default:
        throw new Error(`Opción de ISMCTS desconocida "${k}" en "${spec}"`);
    }
  }
  // Con límite de tiempo y sin iteraciones explícitas, el tiempo es el único límite.
  if (opts.timeMs && !opts.iterations) opts.iterations = 1_000_000;
  return opts;
}

export function makeBot(spec: string): Bot {
  const kind = spec.split(':')[0];
  if (kind === 'random') return randomBot;
  if (kind in STYLES) return heuristicBot(spec, STYLES[kind]);
  if (kind === 'ismcts') return ismctsBot(spec, { ...ISMCTS_DEFAULTS, ...parseIsmctsOptions(spec) });
  throw new Error(`Bot desconocido: "${spec}". Usa random, ${Object.keys(STYLES).join(', ')} o ismcts[:iteraciones[:opciones]].`);
}

/** Niveles de dificultad de la interfaz. */
export const DIFFICULTY: Readonly<Record<string, { label: string; spec: string; description: string }>> = {
  facil: { label: 'Fácil', spec: 'greedy', description: 'Heurístico: juega con sentido pero no anticipa.' },
  normal: { label: 'Normal', spec: 'ismcts:600', description: 'ISMCTS con 600 simulaciones por jugada.' },
  dificil: { label: 'Difícil', spec: 'ismcts:5000', description: 'ISMCTS con 5000 simulaciones por jugada.' },
  experto: { label: 'Experto', spec: 'ismcts:0:ms=3000', description: 'ISMCTS con 3 segundos de cálculo por jugada.' },
};
