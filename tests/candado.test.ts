/**
 * Duración del Candado: una ronda (oficial), un solo turno, o hasta que alguien lo quite (prueba).
 */
import { describe, expect, it } from 'vitest';
import { makeBot } from '../src/ai/index.ts';
import { botAction } from '../src/ai/bot.ts';
import { applyAction, createGame, isLegal, legalActions } from '../src/engine/index.ts';
import { CARD_TYPES } from '../src/cards/catalog.ts';
import type { GameState } from '../src/engine/index.ts';
import { OFFICIAL, configFromVariants } from '../src/rules/config.ts';
import { blankGame, eventsOf, give, invariantErrors, pileKeys, place, play, typeKey } from './helpers.ts';

const PERMANENTE = configFromVariants(['candado-permanente']);
const UN_TURNO = configFromVariants(['candado-1-turno']);

/** J0 va por detrás en el hueco 0 y juega un Candado; J1 y J2 tienen cartas para seguir jugando. */
function locked(config = PERMANENTE) {
  const s = blankGame(3, config);
  place(s, 0, 1, 'damascene-forge', 'silk-guild');
  give(s, 0, 'alcazar-sentinel', 'cartographer', 'cartographer');
  give(s, 1, 'royal-interpreter', 'royal-interpreter', 'royal-interpreter');
  give(s, 2, 'road-alliance', 'road-alliance', 'road-alliance');
  play(s, 'alcazar-sentinel', 0);
  return s;
}

/** El jugador en turno juega una carta sin habilidad en el hueco indicado. */
function playPlain(s: GameState, slot: number): void {
  const a = legalActions(s).find((x) => x.type === 'play' && x.slot === slot && !x.hidden && CARD_TYPES[s.setup.cardType[x.card]].ability === null);
  if (!a) throw new Error(`El jugador ${s.current} no tiene carta sin habilidad para el hueco ${slot}`);
  applyAction(s, a);
}

/** ¿Puede el jugador en turno jugar alguna carta en ese hueco? */
const open = (s: GameState, slot: number): boolean => legalActions(s).some((x) => x.type === 'play' && x.slot === slot);

describe('duración del Candado', () => {
  it('oficial: dura una ronda; con «un turno», solo el turno del jugador siguiente', () => {
    const round = locked(OFFICIAL);
    expect(round.slots[0]!.lockOwner).toBe(0);
    playPlain(round, 1); // J1
    expect(round.slots[0]!.lockOwner).toBe(0);
    playPlain(round, 1); // J2: al acabar su turno termina la ronda
    expect(round.slots[0]!.lockOwner).toBe(-1);

    const turn = locked(UN_TURNO);
    expect(open(turn, 0)).toBe(false);
    playPlain(turn, 1); // J1: al acabar su turno ya no está bloqueado
    expect(turn.slots[0]!.lockOwner).toBe(-1);
    expect(open(turn, 0)).toBe(true);
  });

  it('hasta que lo quiten: sigue bloqueado ronda tras ronda, también para quien lo puso', () => {
    const s = locked();
    for (let k = 0; k < 5; k++) {
      expect(s.slots[0]!.lockOwner).toBe(0);
      expect(open(s, 0)).toBe(false);
      playPlain(s, k % 2 === 0 ? 1 : 2);
    }
    expect(s.slots[0]!.lockOwner).toBe(0);
    expect(eventsOf(s, 'unlock')).toHaveLength(0);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('un Ladrón puede descartar ese Candado, y solo esa carta del territorio bloqueado', () => {
    const s = locked();
    give(s, 1, 'toledo-cutpurse');
    play(s, 'toledo-cutpurse', 1);
    const inLocked = legalActions(s).filter((a) => a.type === 'steal' && a.slot === 0);
    expect(inLocked).toHaveLength(1);
    expect(inLocked[0].type === 'steal' && inLocked[0].owner).toBe(0);
    expect(inLocked[0].type === 'steal' && typeKey(s, inLocked[0].card)).toBe('alcazar-sentinel');
    applyAction(s, inLocked[0]);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(s.slots[0]!.lockCard).toBe(-1);
    expect(eventsOf(s, 'unlock')).toHaveLength(1);
    expect(pileKeys(s, 0, 0)).toEqual([]);
    // Ya se puede volver a jugar ahí.
    expect(open(s, 0)).toBe(true);
  });

  it('un Mensajero puede llevarse ese Candado a otro territorio, y el bloqueo no viaja con él', () => {
    const s = locked();
    give(s, 1, 'toledo-emissary');
    play(s, 'toledo-emissary', 1);
    const moves = legalActions(s).filter((a) => a.type === 'move' && a.from === 0);
    expect(moves).toHaveLength(1);
    applyAction(s, moves[0]);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(s.slots[1]!.lockOwner).toBe(-1);
    expect(pileKeys(s, 1, 0)).toEqual(['alcazar-sentinel']);
  });

  it('con la duración oficial un territorio bloqueado sigue sin poder tocarse', () => {
    const s = locked(OFFICIAL);
    give(s, 1, 'toledo-cutpurse');
    play(s, 'toledo-cutpurse', 1);
    expect(legalActions(s).filter((a) => a.type === 'steal' && a.slot === 0)).toHaveLength(0);
  });

  it('la IA juega partidas completas con el Candado permanente', () => {
    const s = createGame({ numPlayers: 3, config: PERMANENTE, seed: 11, firstPlayer: 0, record: true });
    const bot = makeBot('greedy');
    const rng = { rng: 5 };
    let steps = 0;
    while (s.phase !== 'over' && steps++ < 4000) {
      const action = botAction(bot, s, rng);
      expect(isLegal(s, action)).toBe(true);
      applyAction(s, action);
    }
    expect(s.phase).toBe('over');
    expect(invariantErrors(s)).toEqual([]);
  });
});
