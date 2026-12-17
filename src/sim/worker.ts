/**
 * Hilo de simulación: recibe lotes de partidas y devuelve sus resúmenes.
 */
import { parentPort } from 'node:worker_threads';
import type { RuleConfig } from '../rules/config.ts';
import { runGame, seatBots, type GameRecord } from './record.ts';

export interface Job {
  id: number;
  config: RuleConfig;
  numPlayers: number;
  bots: string[];
  /** Índices de partida; la semilla es seedBase + índice. */
  games: number[];
  seedBase: number;
}

export interface JobResult {
  id: number;
  records: GameRecord[];
  error?: string;
}

export function runJob(job: Job): GameRecord[] {
  return job.games.map((g) => runGame(job.config, job.numPlayers, seatBots(job.bots, job.numPlayers, g), job.seedBase + g));
}

parentPort?.on('message', (job: Job) => {
  try {
    parentPort!.postMessage({ id: job.id, records: runJob(job) } satisfies JobResult);
  } catch (err) {
    parentPort!.postMessage({ id: job.id, records: [], error: String((err as Error)?.stack ?? err) } satisfies JobResult);
  }
});
