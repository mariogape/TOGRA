/**
 * Hilo de IA del navegador: calcula la jugada de un bot sin bloquear la interfaz.
 * Recibe el estado real, pero el bot solo ve una observación (ver ai/bot.ts).
 */
import { botAction, makeBot } from '../ai/index.ts';
import { makeRng } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';

export interface AiRequest {
  id: number;
  state: GameState;
  spec: string;
  seed: number;
}

export interface AiResponse {
  id: number;
  action?: Action;
  error?: string;
  ms: number;
}

self.onmessage = (msg: MessageEvent<AiRequest>) => {
  const { id, state, spec, seed } = msg.data;
  const t0 = performance.now();
  try {
    const action = botAction(makeBot(spec), state, makeRng(seed));
    (self as unknown as Worker).postMessage({ id, action, ms: performance.now() - t0 } satisfies AiResponse);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String((err as Error)?.message ?? err), ms: performance.now() - t0 } satisfies AiResponse);
  }
};
