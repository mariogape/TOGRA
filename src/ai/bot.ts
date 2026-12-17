/**
 * Interfaz común de los jugadores artificiales.
 *
 * Un bot nunca recibe el estado real de la partida: recibe una *observación*, que es un estado
 * posible desde su punto de vista (ver engine/observe.ts). Así es imposible que use información
 * que un jugador humano no tendría.
 */
import { actionKey, applyAction, determinize, decisionActions, rngFork, toMove, type RngHolder } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';

export interface Bot {
  /** Identificador de la configuración del bot, p. ej. "ismcts:2000". */
  readonly name: string;
  /** Elige una jugada para `player`, que es quien debe decidir en la observación. */
  choose(obs: GameState, player: number, rng: RngHolder): Action;
}

/**
 * Pide una jugada al bot para el estado real: construye la observación, deja elegir al bot
 * y traduce su jugada a una jugada legal del estado real.
 */
export function botAction(bot: Bot, state: GameState, rng: RngHolder): Action {
  const player = toMove(state);
  const legal = decisionActions(state);
  if (!legal.length) throw new Error('No hay jugadas legales.');
  if (legal.length === 1) return legal[0];
  const obs = determinize(state, player, { rng: rngFork(rng) });
  const chosen = bot.choose(obs, player, rng);
  const key = actionKey(obs, chosen);
  const real = legal.find((a) => actionKey(state, a) === key);
  if (!real) throw new Error(`El bot ${bot.name} eligió una jugada ilegal.`);
  return real;
}

/** Juega una partida completa entre bots (uno por asiento). Modifica y devuelve el estado. */
export function playOut(state: GameState, bots: readonly Bot[], rng: RngHolder): GameState {
  while (state.phase !== 'over') {
    applyAction(state, botAction(bots[toMove(state)], state, rng));
  }
  return state;
}
