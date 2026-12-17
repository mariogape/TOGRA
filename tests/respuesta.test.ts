/**
 * Respuesta con dos cartas (prueba): quien responde a un desafío rival puede jugar en su turno
 * dos cartas en el territorio desafiado, y roba dos. Evita tener que contar turnos de respuesta.
 */
import { describe, expect, it } from 'vitest';
import { makeBot } from '../src/ai/index.ts';
import { botAction } from '../src/ai/bot.ts';
import { applyAction, createGame, isLegal, legalActions } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import { OFFICIAL, configFromVariants } from '../src/rules/config.ts';
import { blankGame, eventsOf, give, handKeys, invariantErrors, pileKeys, place, play, stackDeck, typeKey } from './helpers.ts';

const DOS = configFromVariants(['respuesta-dos-cartas']);

/** J0 proclama un desafío en el hueco 0 con su 4.ª carta; J1 tiene 1 carta allí y cartas en la mano. */
function challenged(config = DOS, players = 2): GameState {
  const s = blankGame(players, config, ['toledo']);
  place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'cartographer');
  place(s, 0, 1, 'silk-guild');
  give(s, 0, 'toledo-steelmaster');
  give(s, 1, 'royal-interpreter', 'road-alliance', 'capitulations');
  play(s, 'toledo-steelmaster', 0);
  expect(s.slots[0]!.challenge).toBe(0);
  return s;
}

const skip = (s: GameState): void => applyAction(s, { type: 'skip' });

describe('respuesta con dos cartas (prueba)', () => {
  it('sin la variante se juega una sola carta por turno', () => {
    const s = challenged(OFFICIAL);
    expect(OFFICIAL.challenge.responseCards).toBe(1);
    play(s, 'royal-interpreter', 0);
    // El turno ha pasado y el desafío se ha resuelto: J0 se lleva el territorio.
    expect(s.pending).toBeNull();
    expect(s.conquered[0]).toHaveLength(1);
    expect(eventsOf(s, 'play').filter((e) => e.player === 1)).toHaveLength(1);
  });

  it('tras responder en el territorio desafiado se puede jugar una segunda carta ahí, y se roban dos', () => {
    const s = challenged();
    stackDeck(s, 'cartographer', 'cartographer');
    play(s, 'royal-interpreter', 0);
    expect(s.pending).toEqual({ kind: 'extraPlay', slot: 0 });
    expect(s.current).toBe(1);
    // Solo puede jugar en ese territorio, o no jugar más.
    const options = legalActions(s);
    expect(options.some((a) => a.type === 'skip')).toBe(true);
    expect(options.filter((a) => a.type === 'play').every((a) => a.type === 'play' && a.slot === 0)).toBe(true);
    const second = options.find((a) => a.type === 'play' && typeKey(s, a.card) === 'capitulations')!;
    applyAction(s, second);
    // Ha jugado dos cartas y ha robado dos; el desafío se resuelve al volver el turno a J0.
    expect(eventsOf(s, 'play').filter((e) => e.player === 1)).toHaveLength(2);
    expect(eventsOf(s, 'draw').filter((e) => e.player === 1)).toHaveLength(2);
    const resolve = eventsOf(s, 'resolve')[0];
    expect(resolve.piles[1]).toHaveLength(3);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('la segunda carta es opcional: si no se juega, se roba solo una', () => {
    const s = challenged();
    play(s, 'royal-interpreter', 0);
    skip(s);
    expect(eventsOf(s, 'play').filter((e) => e.player === 1)).toHaveLength(1);
    expect(eventsOf(s, 'draw').filter((e) => e.player === 1)).toHaveLength(1);
    expect(eventsOf(s, 'resolve')).toHaveLength(1);
  });

  it('no hay carta extra si se juega en otro territorio, ni fuera de un desafío rival', () => {
    const away = challenged();
    play(away, 'royal-interpreter', 1);
    expect(eventsOf(away, 'play').filter((e) => e.player === 1)).toHaveLength(1);
    expect(eventsOf(away, 'resolve')).toHaveLength(1); // el turno pasó sin oferta de segunda carta

    const calm = blankGame(2, DOS);
    give(calm, 0, 'cartographer', 'royal-interpreter');
    give(calm, 1, 'cartographer');
    play(calm, 'cartographer', 0);
    expect(calm.pending).toBeNull();
    expect(calm.current).toBe(1);
  });

  it('quien proclamó no juega dos cartas en su propio desafío', () => {
    const s = challenged(DOS, 3);
    give(s, 2, 'cartographer');
    // J1 responde con una y pasa; J2 juega en otro sitio; vuelve J0 y se resuelve.
    play(s, 'royal-interpreter', 0);
    skip(s);
    play(s, 'cartographer', 1);
    expect(s.conquered[0]).toHaveLength(1);
  });

  it('no se ofrece la segunda carta si ya no cabe ninguna más en la pila', () => {
    const s = blankGame(2, DOS, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'cartographer');
    place(s, 0, 1, 'silk-guild', 'silk-guild', 'royal-interpreter');
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'road-alliance', 'capitulations');
    play(s, 'toledo-steelmaster', 0);
    play(s, 'road-alliance', 0); // la cuarta: tope alcanzado
    expect(eventsOf(s, 'play').filter((e) => e.player === 1)).toHaveLength(1);
    expect(eventsOf(s, 'resolve')).toHaveLength(1);
    expect(pileKeys(s, 0, 1)).toEqual([]); // resuelto y descartado
  });

  it('la habilidad de la primera carta se resuelve antes de ofrecer la segunda', () => {
    const s = challenged();
    give(s, 1, 'toledo-cutpurse');
    play(s, 'toledo-cutpurse', 0);
    expect(s.pending?.kind).toBe('thief');
    const steal = legalActions(s).find((a) => a.type === 'steal' && a.owner === 0)!;
    applyAction(s, steal);
    expect(s.pending).toEqual({ kind: 'extraPlay', slot: 0 });
    expect(handKeys(s, 1)).toContain('capitulations');
  });

  it('la IA juega partidas completas con la variante sin jugadas ilegales, y usa la segunda carta', () => {
    let doubles = 0;
    for (const [spec, seed] of [['greedy', 3], ['greedy', 4], ['greedy', 5], ['ismcts:40', 3]] as const) {
      const s = createGame({ numPlayers: 3, config: DOS, seed, firstPlayer: 0, record: true });
      const bot = makeBot(spec);
      const rng = { rng: 17 };
      let steps = 0;
      while (s.phase !== 'over' && steps++ < 4000) {
        const action = botAction(bot, s, rng);
        expect(isLegal(s, action)).toBe(true);
        if (s.pending?.kind === 'extraPlay' && action.type === 'play') doubles++;
        applyAction(s, action);
      }
      expect(s.phase).toBe('over');
      expect(invariantErrors(s)).toEqual([]);
    }
    expect(doubles).toBeGreaterThan(0);
  });
});
