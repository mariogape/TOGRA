/**
 * Tests de propiedades: partidas completas al azar comprobando invariantes en cada paso,
 * reproducibilidad por semilla y corrección de la información oculta.
 */
import { describe, expect, it } from 'vitest';
import {
  actionKey,
  applyAction,
  cloneState,
  createGame,
  determinize,
  legalActions,
  makeRng,
  rngInt,
} from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import { OFFICIAL, VARIANTS, withRules, type RuleConfig } from '../src/rules/config.ts';
import { blankGame, give, invariantErrors, play, stackDeck } from './helpers.ts';

function randomGame(numPlayers: number, config: RuleConfig, seed: number, check = true): GameState {
  const s = createGame({ numPlayers, config, seed, record: true });
  const rng = makeRng(seed ^ 0x9e3779b9);
  let steps = 0;
  while (s.phase !== 'over') {
    const actions = legalActions(s);
    if (!actions.length) throw new Error(`sin jugadas legales en el turno ${s.turn}`);
    applyAction(s, actions[rngInt(rng, actions.length)]);
    if (check) {
      const errs = invariantErrors(s);
      if (errs.length) throw new Error(`semilla ${seed}, turno ${s.turn}: ${errs.join('; ')}`);
    }
    if (++steps > 20000) throw new Error('la partida no termina');
  }
  return s;
}

describe('partidas completas al azar', () => {
  it.each([2, 3, 4, 5])('con %i jugadores terminan y cumplen los invariantes en cada paso', (n) => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = randomGame(n, OFFICIAL, seed * 31 + n);
      expect(s.winners.length).toBeGreaterThan(0);
      expect(s.reason).not.toBeNull();
    }
  });

  it('duelo por equipos (4 jugadores)', () => {
    const cfg = withRules(OFFICIAL, { teams: true });
    for (let seed = 1; seed <= 60; seed++) {
      const s = randomGame(4, cfg, seed);
      if (s.reason === 'conquest') expect(s.winners.length).toBe(2);
    }
  });

  it.each(VARIANTS.map((v) => [v.key, v] as const))('variante %s', (_key, v) => {
    const cfg = withRules(OFFICIAL, v.patch);
    for (const n of [2, 3, 5]) {
      for (let seed = 1; seed <= 12; seed++) randomGame(n, cfg, seed * 7 + n);
    }
  });

  it('todas las variantes combinadas', () => {
    const combinable = VARIANTS.filter((v) => !['word-literal', 'candado-4-inmediato'].includes(v.key));
    const cfg = withRules(OFFICIAL, ...combinable.map((v) => v.patch));
    for (const n of [2, 3, 4, 5]) for (let seed = 1; seed <= 10; seed++) randomGame(n, cfg, seed);
  });

  it('la misma semilla y las mismas decisiones dan exactamente la misma partida', () => {
    const a = randomGame(4, OFFICIAL, 1234, false);
    const b = randomGame(4, OFFICIAL, 1234, false);
    expect(a.events).toEqual(b.events);
    expect(a.winners).toEqual(b.winners);
    const c = randomGame(4, OFFICIAL, 1235, false);
    expect(c.events).not.toEqual(a.events);
  });

  it('las partidas se ganan casi siempre por conquista', () => {
    let conquest = 0;
    const total = 200;
    for (let seed = 1; seed <= total; seed++) if (randomGame(3, OFFICIAL, seed, false).reason === 'conquest') conquest++;
    expect(conquest / total).toBeGreaterThan(0.95);
  });

  it('las jugadas legales no tienen duplicados y las claves distinguen jugadas distintas', () => {
    const s = createGame({ numPlayers: 4, seed: 77 });
    const rng = makeRng(5);
    while (s.phase !== 'over') {
      const actions = legalActions(s);
      const keys = actions.map((a) => actionKey(s, a));
      expect(new Set(keys).size).toBe(keys.length);
      applyAction(s, actions[rngInt(rng, actions.length)]);
    }
  });

  it('cloneState produce una copia independiente', () => {
    const s = createGame({ numPlayers: 3, seed: 8, record: true });
    const copy = cloneState(s);
    const before = JSON.stringify({ ...s, events: null });
    const rng = makeRng(3);
    for (let i = 0; i < 30 && copy.phase !== 'over'; i++) {
      const actions = legalActions(copy);
      applyAction(copy, actions[rngInt(rng, actions.length)]);
    }
    expect(JSON.stringify({ ...s, events: null })).toBe(before);
    expect(copy.events).toBeNull();
  });
});

describe('información oculta', () => {
  function midGame(seed: number, n = 4): GameState {
    const s = createGame({ numPlayers: n, seed });
    const rng = makeRng(seed);
    for (let i = 0; i < 25 && s.phase !== 'over'; i++) {
      const actions = legalActions(s);
      applyAction(s, actions[rngInt(rng, actions.length)]);
    }
    return s;
  }

  it('una determinización conserva todo lo que el observador puede ver', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = midGame(seed);
      if (s.phase === 'over') continue;
      const observer = seed % 4;
      const d = determinize(s, observer, makeRng(seed + 1000));
      expect(d.hands[observer]).toEqual(s.hands[observer]);
      expect(d.slots).toEqual(s.slots);
      expect(d.discard).toEqual(s.discard);
      expect(d.conquered).toEqual(s.conquered);
      expect(d.current).toBe(s.current);
      expect(d.turn).toBe(s.turn);
      expect(d.deck.length).toBe(s.deck.length);
      expect(d.hands.map((h) => h.length)).toEqual(s.hands.map((h) => h.length));
      expect(d.territoryDeck.slice().sort()).toEqual(s.territoryDeck.slice().sort());
      expect(invariantErrors(d)).toEqual([]);
    }
  });

  it('rebaraja las cartas que el observador no ve', () => {
    const s = midGame(5);
    const d1 = determinize(s, 0, makeRng(1));
    const d2 = determinize(s, 0, makeRng(2));
    expect(d1.hands[1]).not.toEqual(d2.hands[1]);
    expect(d1.deck).not.toEqual(d2.deck);
    // El conjunto de cartas ocultas es el mismo; solo cambia su reparto.
    const hidden = (x: GameState): number[] => [...x.hands[1], ...x.hands[2], ...x.hands[3], ...x.deck].sort((a, b) => a - b);
    expect(hidden(d1)).toEqual(hidden(s));
    expect(hidden(d2)).toEqual(hidden(s));
  });

  it('no modifica el estado original', () => {
    const s = midGame(9);
    const before = JSON.stringify(s);
    determinize(s, 1, makeRng(4));
    expect(JSON.stringify(s)).toBe(before);
  });

  it('cada carta oculta puede aparecer en cualquier mano rival o en el mazo', () => {
    const s = createGame({ numPlayers: 2, seed: 11 });
    const target = s.hands[1][0];
    let inHand = 0;
    const samples = 600;
    const rng = makeRng(99);
    for (let i = 0; i < samples; i++) if (determinize(s, 0, rng).hands[1].includes(target)) inHand++;
    // 4 de las 58 cartas que J0 no ve están en la mano de J1.
    const expected = (4 / 58) * samples;
    expect(inHand).toBeGreaterThan(expected * 0.5);
    expect(inHand).toBeLessThan(expected * 1.6);
  });

  it('las cartas que mira el Ojeador las conoce quien lo jugó, no sus rivales', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer', 'silk-guild');
    stackDeck(s, 'toledo-steelmaster', 'warden-of-the-alhambra');
    play(s, 'tagus-lookout', 0);
    const revealed = (s.pending as { revealed: number[] }).revealed.slice();

    const own = determinize(s, 0, makeRng(1));
    expect((own.pending as { revealed: number[] }).revealed).toEqual(revealed);

    let same = 0;
    const rng = makeRng(2);
    for (let i = 0; i < 100; i++) {
      const rival = determinize(s, 1, rng);
      if ((rival.pending as { revealed: number[] }).revealed.join() === revealed.join()) same++;
      expect(rival.hands[1]).toEqual(s.hands[1]);
    }
    expect(same).toBeLessThan(10);
  });

  it('tras rebarajar, las cartas ocultas que no entraron en el mazo nuevo solo pueden estar en manos rivales', () => {
    const s = blankGame(3);
    give(s, 0, 'damascene-forge', 'silk-guild');
    give(s, 1, 'cartographer', 'toledo-steelmaster', 'warden-of-the-alhambra');
    give(s, 2, 'road-alliance', 'capitulations');
    // Mazo agotado: los descartes (públicos) forman el mazo nuevo al robar.
    s.discard = s.deck;
    s.deck = [];
    const rivalsBefore = [...s.hands[1], ...s.hands[2]];
    play(s, 'damascene-forge', 0);
    expect(s.reshuffles).toBe(1);
    const newDeck = new Set([...s.deck, ...s.hands[0]]);
    for (const c of rivalsBefore) expect(s.inCycle[c]).toBe(0);

    const rng = makeRng(3);
    for (let i = 0; i < 50; i++) {
      const d = determinize(s, 0, rng);
      // Ninguna carta que ya estaba en una mano rival puede aparecer en el mazo.
      for (const c of d.deck) expect(rivalsBefore.includes(c)).toBe(false);
      for (const c of rivalsBefore) expect(d.hands[1].includes(c) || d.hands[2].includes(c)).toBe(true);
      for (const c of d.deck) expect(newDeck.has(c)).toBe(true);
      expect(invariantErrors(d)).toEqual([]);
    }
  });
});
