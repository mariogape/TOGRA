/**
 * Mecánicas experimentales tomadas del FEEDBACK del reglamento: victoria por puntos y con canje,
 * bonos desde 2 cartas y las cartas nuevas (Volteador, Alguacil y Heraldo).
 */
import { describe, expect, it } from 'vitest';
import { TYPE_INDEX } from '../src/cards/catalog.ts';
import { botAction, makeBot } from '../src/ai/index.ts';
import { applyAction, createGame, decisionActions, legalActions, makeRng, outcome, progress, scorePile, scoreTypes, toMove, victoryScore } from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/index.ts';
import { OFFICIAL, PRODUCTION, configFromVariants } from '../src/rules/config.ts';
import { parseConfig } from '../src/sim/cli.ts';
import { blankGame, canPlay, eventsOf, give, invariantErrors, pileKeys, place, play, rules, steal, typeKey } from './helpers.ts';

/** Aplica la jugada legal que cumple el filtro. */
function choose(s: GameState, match: (a: Action) => boolean): void {
  const a = legalActions(s).find(match);
  if (!a) throw new Error('No hay ninguna jugada legal que cumpla la condición.');
  applyAction(s, a);
}

const onCard = (s: GameState, type: Action['type'], key: string, slot: number, owner: number) => (a: Action) =>
  a.type === type && 'card' in a && 'owner' in a && typeKey(s, a.card) === key && a.owner === owner && ('slot' in a ? a.slot === slot : true);

describe('victoria por puntos', () => {
  const cfg = rules({ victory: { mode: 'points', points: 20 }, points: { strength: 'all', winnerBonus: 3, secondBonus: 0 } });

  function duel(config = cfg): GameState {
    const s = blankGame(2, config, ['toledo', 'toledo']);
    // J0: 7 naranjas + 2 flexibles = 9 + 3 = 12. J1: 2 + 5 de equilibrio = 7.
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    place(s, 0, 1, 'cartographer');
    give(s, 0, 'road-alliance', 'royal-interpreter', 'royal-interpreter');
    give(s, 1, 'silk-guild', 'silk-guild', 'silk-guild');
    return s;
  }

  it('al resolverse un desafío cada jugador suma la fuerza de su pila y el ganador un extra', () => {
    const s = duel();
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(eventsOf(s, 'resolve')[0].gains).toEqual([15, 7]);
    expect(s.points).toEqual([15, 7]);
    expect(s.conquered[0].length).toBe(1);
    expect(s.phase).toBe('play');
    expect(victoryScore(s, 0)).toBe(15);
    expect(progress(s, 0)).toBeCloseTo(0.75);
  });

  it('conquistar territorios no termina la partida: solo cuentan los puntos', () => {
    const s = blankGame(2, rules({ victory: { mode: 'points', points: 99 } }), ['toledo']);
    s.conquered[0].push(s.territoryDeck.pop()!, s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'silk-guild');
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(s.conquered[0].length).toBe(3);
    expect(s.phase).toBe('play');
  });

  it('gana quien llega a la meta de puntos', () => {
    const s = duel();
    s.points[0] = 8;
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(s.points[0]).toBe(23);
    expect(s.phase).toBe('over');
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false, reason: 'points' });
  });

  it('si dos jugadores cruzan la meta a la vez, gana quien tiene más puntos aunque pierda el territorio', () => {
    const s = duel();
    s.points[0] = 6;
    s.points[1] = 16;
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(s.points).toEqual([21, 23]);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('a igualdad de puntos gana quien acaba de conquistar', () => {
    const s = duel();
    s.points[0] = 5;
    s.points[1] = 13;
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(s.points).toEqual([20, 20]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('con "solo el ganador" los demás no suman, y el segundo puede llevarse un extra', () => {
    const s = duel(rules({ victory: { mode: 'points', points: 40 }, points: { strength: 'winner', winnerBonus: 2, secondBonus: 4 } }));
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(s.points).toEqual([14, 4]);
  });

  it('con "todos menos el ganador" el ganador se lleva el territorio sin puntos y los demás suman su pila', () => {
    const s = duel(rules({ territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 20 }, points: { strength: 'losers', winnerBonus: 0, secondBonus: 0 } }));
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(eventsOf(s, 'resolve')[0].gains).toEqual([0, 7]);
    expect(s.points).toEqual([0, 7]);
    expect(s.conquered[0].length).toBe(1);
    // El canje no gasta turno: los puntos cuentan como territorios en cuanto se alcanzan.
    expect(victoryScore(s, 0)).toBe(1);
    expect(victoryScore(s, 1)).toBe(0);
    s.points[1] = 20;
    expect(victoryScore(s, 1)).toBe(1);
  });

  describe('canje en el turno', () => {
    const turnCfg = rules({
      territoriesToWin: 3,
      victory: { mode: 'hybrid', exchange: 20, exchangeTiming: 'turn' },
      points: { strength: 'losers', winnerBonus: 0, secondBonus: 0 },
    });
    const canSwap = (s: GameState): boolean => legalActions(s).some((a) => a.type === 'exchange');

    it('los puntos sin canjear no cuentan y solo se canjean en el turno propio, antes de jugar carta', () => {
      const s = duel(turnCfg);
      s.points[1] = 15;
      play(s, 'road-alliance', 0); // J0 proclama
      expect(canSwap(s)).toBe(false); // J1 tiene 15: no llega
      play(s, 'silk-guild', 1);
      // Se resuelve al empezar el turno de J0: gana el territorio y no suma; J1 suma 7 y llega a 22.
      expect(s.points).toEqual([0, 22]);
      expect(victoryScore(s, 1)).toBe(0);
      expect(progress(s, 1)).toBeCloseTo(22 / 20 / 3);
      expect(s.current).toBe(0);
      expect(canSwap(s)).toBe(false); // no es el turno de J1
      play(s, 'royal-interpreter', 1);
      expect(s.current).toBe(1);
      expect(canSwap(s)).toBe(true);
      // Canjear no gasta el turno: sigue siendo J1 y todavía juega su carta.
      applyAction(s, { type: 'exchange' });
      expect(s.points[1]).toBe(2);
      expect(s.exchanged).toEqual([0, 1]);
      expect(victoryScore(s, 1)).toBe(1);
      expect(eventsOf(s, 'exchange')[0]).toMatchObject({ player: 1, spent: 20, left: 2, exchanged: 1 });
      expect(s.current).toBe(1);
      expect(canSwap(s)).toBe(false);
      expect(canPlay(s, 'silk-guild', 1)).toBe(true);
      expect(invariantErrors(s)).toEqual([]);
    });

    it('canjear es opcional: se puede jugar la carta sin canjear, y ya no se canjea hasta el turno siguiente', () => {
      const s = duel(turnCfg);
      s.points[0] = 25;
      expect(canSwap(s)).toBe(true);
      play(s, 'royal-interpreter', 1);
      expect(s.points[0]).toBe(25);
      expect(s.exchanged[0]).toBe(0);
      expect(s.current).toBe(1);
      expect(canSwap(s)).toBe(false);
    });

    it('con puntos para dos canjes se pueden hacer los dos en el mismo turno', () => {
      const s = duel(turnCfg);
      s.points[0] = 45;
      applyAction(s, { type: 'exchange' });
      expect(canSwap(s)).toBe(true);
      applyAction(s, { type: 'exchange' });
      expect(s.points[0]).toBe(5);
      expect(s.exchanged[0]).toBe(2);
      expect(canSwap(s)).toBe(false);
      expect(s.phase).toBe('play');
    });

    it('el canje que completa la meta gana la partida en ese momento', () => {
      const s = duel(turnCfg);
      s.conquered[0].push(s.territoryDeck.pop()!, s.territoryDeck.pop()!);
      s.points[0] = 20;
      expect(s.phase).toBe('play');
      applyAction(s, { type: 'exchange' });
      expect(s.phase).toBe('over');
      expect(outcome(s)).toMatchObject({ winners: [0], draw: false, reason: 'conquest' });
    });

    it('con el canje automático no existe la acción y los puntos cuentan solos', () => {
      const s = duel(rules({ territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 20 } }));
      s.points[0] = 25;
      expect(canSwap(s)).toBe(false);
      expect(victoryScore(s, 0)).toBe(1);
    });

    it('quien no puede jugar carta todavía puede canjear, y después pasa', () => {
      const s = blankGame(2, turnCfg, ['toledo', 'toledo']);
      give(s, 1, 'silk-guild');
      s.points[0] = 20; // J0 no tiene cartas en la mano
      s.current = 0;
      expect(legalActions(s)).toEqual([{ type: 'pass' }, { type: 'exchange' }]); // canjear es voluntario
      applyAction(s, { type: 'exchange' });
      expect(s.exchanged[0]).toBe(1);
      expect(eventsOf(s, 'pass').length).toBe(1);
      expect(s.current).toBe(1);
    });

    it('la IA canjea en cuanto puede y la partida sigue siendo legal', () => {
      const cfg = configFromVariants(PRODUCTION);
      expect(cfg.victory).toMatchObject({ mode: 'hybrid', exchange: 20, exchangeTiming: 'turn' });
      let swaps = 0;
      for (const [n, seed] of [[2, 11], [3, 12], [4, 13], [5, 14]] as const) {
        const s = createGame({ numPlayers: n, config: cfg, seed, record: true });
        const rng = makeRng(seed);
        const bots = Array.from({ length: n }, () => makeBot('greedy'));
        let steps = 0;
        while (s.phase !== 'over' && steps++ < 5000) {
          const swapping = canSwap(s);
          const mover = s.current;
          if (swapping) expect(decisionActions(s)).toEqual([{ type: 'exchange' }]);
          const action = botAction(bots[toMove(s)], s, rng);
          applyAction(s, action);
          // Si podía canjear, canjea; y nunca juega carta dejando puntos canjeables sin canjear.
          if (swapping) expect(action.type).toBe('exchange');
          if (action.type === 'play') expect(swapping).toBe(false);
          expect(s.points[mover]).toBeGreaterThanOrEqual(0);
          expect(invariantErrors(s)).toEqual([]);
        }
        expect(s.phase).toBe('over');
        swaps += eventsOf(s, 'exchange').length;
      }
      expect(swaps).toBeGreaterThan(0);
    });
  });

  it('si la partida se bloquea gana quien tiene más puntos', () => {
    const s = blankGame(2, rules({ victory: { mode: 'points', points: 40 }, deck: { reshuffleDiscard: false } }));
    s.points[1] = 9;
    give(s, 0, 'damascene-forge');
    s.discard = s.deck;
    s.deck = [];
    play(s, 'damascene-forge', 0);
    expect(outcome(s)).toMatchObject({ winners: [1], reason: 'stalemate' });
  });

  it('la variante con nombre usa 40 puntos y se puede ajustar por ruta', () => {
    expect(configFromVariants(['victoria-puntos']).victory).toMatchObject({ mode: 'points', points: 40 });
    const custom = parseConfig('victory.mode:points+victory.points:30+points.strength:winner', false);
    expect(custom.victory).toMatchObject({ mode: 'points', points: 30 });
    expect(custom.points.strength).toBe('winner');
  });
});

describe('victoria por territorios con canje de puntos', () => {
  const cfg = rules({ territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 15 } });

  it('cada 15 puntos cuentan como un territorio', () => {
    const s = blankGame(2, cfg);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.points[0] = 29;
    expect(victoryScore(s, 0)).toBe(2);
    expect(progress(s, 0)).toBeCloseTo((1 + 29 / 15) / 3);
    s.points[0] = 30;
    expect(victoryScore(s, 0)).toBe(3);
  });

  it('se puede ganar con un territorio conquistado y dos canjeados', () => {
    const s = blankGame(2, cfg, ['toledo']);
    s.points[0] = 18;
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance');
    give(s, 1, 'silk-guild');
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    // 18 + 12 de la pila + 3 por ganar = 33 puntos (2 territorios) + 1 conquistado.
    expect(s.points[0]).toBe(33);
    expect(s.conquered[0].length).toBe(1);
    expect(outcome(s)).toMatchObject({ winners: [0], reason: 'conquest' });
  });

  it('sin canje suficiente la partida sigue', () => {
    const s = blankGame(2, cfg, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'silk-guild');
    play(s, 'road-alliance', 0);
    play(s, 'silk-guild', 1);
    expect(victoryScore(s, 0)).toBe(2); // 1 conquistado + 15 puntos
    expect(s.phase).toBe('play');
  });

  it('en el modo oficial los puntos no influyen en la victoria', () => {
    const s = blankGame(2, OFFICIAL);
    s.points[0] = 500;
    expect(victoryScore(s, 0)).toBe(0);
    expect(progress(s, 0)).toBe(0);
  });
});

describe('bonos desde 2 cartas', () => {
  const cfg = rules({ scoring: { bonusMinCards: 2 } });

  it('una carta sola no tiene bono', () => {
    expect(scoreTypes(cfg, [TYPE_INDEX['road-alliance']], 'toledo').total).toBe(2);
    expect(scoreTypes(OFFICIAL, [TYPE_INDEX['road-alliance']], 'toledo').total).toBe(7);
    expect(scoreTypes(cfg, [TYPE_INDEX['toledo-steelmaster']], 'toledo').bonusKind).toBeNull();
  });

  it('con 2 cartas sí', () => {
    const s = scoreTypes(cfg, [TYPE_INDEX['road-alliance'], TYPE_INDEX['cartographer']], 'toledo');
    expect(s.bonusKind).toBe('balance');
    expect(s.total).toBe(9);
  });
});

describe('Volteador (carta nueva)', () => {
  const cfg = configFromVariants(['carta-volteador']);

  it('la variante añade 4 Volteadores al mazo', () => {
    const s = createGame({ numPlayers: 2, seed: 1, config: cfg });
    expect(s.setup.cardType.length).toBe(66);
    expect(createGame({ numPlayers: 2, seed: 1 }).setup.cardType.length).toBe(62);
  });

  it('pone boca abajo una carta destapada: vale 1 punto flexible, sin color ni habilidad', () => {
    const s = blankGame(2, cfg, ['toledo', 'toledo']);
    place(s, 1, 1, 'damascene-forge', 'toledo-steelmaster'); // 5 + 3 = 8
    give(s, 0, 'toledo-trickster');
    give(s, 1, 'cartographer');
    play(s, 'toledo-trickster', 0);
    expect(s.pending).toMatchObject({ kind: 'flip' });
    choose(s, onCard(s, 'flip', 'toledo-steelmaster', 1, 1));
    expect(eventsOf(s, 'flip')).toMatchObject([{ player: 0, owner: 1, slot: 1, faceDown: true }]);
    // Forge (2 naranjas) + carta boca abajo (1 flexible): 3 + 3 = 6.
    const sc = scorePile(s, s.slots[1]!, 1);
    expect(sc).toMatchObject({ cards: 2, orange: 2, flex: 1, base: 3, total: 6 });
    expect(invariantErrors(s)).toEqual([]);
  });

  it('solo puede elegir cartas destapadas y nunca a sí mismo', () => {
    const s = blankGame(2, cfg);
    place(s, 1, 1, 'damascene-forge', 'toledo-steelmaster');
    place(s, 0, 0, 'silk-guild');
    give(s, 0, 'toledo-trickster');
    give(s, 1, 'cartographer');
    play(s, 'toledo-trickster', 0);
    const targets = legalActions(s).map((a) => (a.type === 'flip' ? typeKey(s, a.card) : '?'));
    // En su propia pila el Volteador tapa a Silk Guild; en la del rival solo se ve Steelmaster.
    expect(targets).toEqual(['toledo-steelmaster']);
  });

  it('sin otra carta destapada no tiene efecto', () => {
    const s = blankGame(2, cfg);
    give(s, 0, 'toledo-trickster');
    give(s, 1, 'cartographer');
    play(s, 'toledo-trickster', 0);
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ ability: 'flip' }]);
    expect(s.current).toBe(1);
  });

  it('dar la vuelta a una carta boca abajo la devuelve a su cara normal', () => {
    const s = blankGame(2, cfg, ['toledo', 'toledo']);
    const [steel] = place(s, 1, 1, 'toledo-steelmaster');
    s.faceDown[steel] = 1;
    give(s, 0, 'toledo-trickster');
    give(s, 1, 'cartographer');
    expect(scorePile(s, s.slots[1]!, 1).base).toBe(1);
    play(s, 'toledo-trickster', 0);
    choose(s, (a) => a.type === 'flip' && a.card === steel);
    expect(s.faceDown[steel]).toBe(0);
    expect(eventsOf(s, 'flip')[0].faceDown).toBe(false);
    expect(scorePile(s, s.slots[1]!, 1).total).toBe(6);
  });

  it('una carta boca abajo puede valer 0 según la configuración', () => {
    const zero = rules({ abilities: { flip: { faceDownPoints: 0 } } });
    const s = blankGame(2, zero, ['toledo']);
    const [steel] = place(s, 0, 1, 'toledo-steelmaster', 'damascene-forge');
    s.faceDown[steel] = 1;
    expect(scorePile(s, s.slots[0]!, 1)).toMatchObject({ cards: 2, base: 2 });
  });

  it('una carta boca abajo vale 1: el Mensajero puede moverla aunque fuera de valor 3', () => {
    const s = blankGame(2, cfg);
    const [steel] = place(s, 1, 1, 'toledo-steelmaster');
    s.faceDown[steel] = 1;
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    choose(s, (a) => a.type === 'move' && a.card === steel);
    expect(s.slots[0]!.piles[1]).toEqual([steel]);
    expect(s.faceDown[steel]).toBe(1); // sigue boca abajo
  });

  it('al descartarse deja de estar boca abajo', () => {
    const s = blankGame(2, cfg);
    const [steel] = place(s, 1, 1, 'toledo-steelmaster');
    s.faceDown[steel] = 1;
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    steal(s, 'toledo-steelmaster', 1, 1);
    expect(s.faceDown[steel]).toBe(0);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('no puede tocar un territorio bloqueado', () => {
    const libre = rules({ abilities: { lock: { onlyWhenBehind: false } }, deck: { copies: { 'albayzin-trickster': 2 } } });
    const s = blankGame(2, libre);
    place(s, 0, 0, 'toledo-steelmaster');
    place(s, 1, 0, 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'albayzin-trickster');
    play(s, 'alcazar-sentinel', 0);
    play(s, 'albayzin-trickster', 2);
    expect(legalActions(s).every((a) => a.type === 'flip' && a.slot === 1)).toBe(true);
  });
});

describe('Alguacil (carta nueva)', () => {
  const cfg = configFromVariants(['carta-alguacil']);

  it('el rival debe mover su carta de valor 1 a otro territorio legal que él elige', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'silk-guild', 'mirador-lookout');
    give(s, 0, 'toledo-bailiff');
    give(s, 1, 'cartographer');
    play(s, 'toledo-bailiff', 0);
    expect(s.pending).toMatchObject({ kind: 'exile' });
    expect(toMove(s)).toBe(0);
    choose(s, onCard(s, 'exile', 'mirador-lookout', 0, 1));

    // Ahora decide el rival, aunque el turno sigue siendo de J0.
    expect(s.pending).toMatchObject({ kind: 'relocate', player: 1, from: 0 });
    expect(s.current).toBe(0);
    expect(toMove(s)).toBe(1);
    expect(legalActions(s)).toEqual([
      { type: 'relocate', to: 1 },
      { type: 'relocate', to: 2 },
    ]);
    applyAction(s, { type: 'relocate', to: 2 });

    expect(pileKeys(s, 0, 1)).toEqual(['silk-guild']);
    expect(pileKeys(s, 2, 1)).toEqual(['mirador-lookout']);
    expect(eventsOf(s, 'exile')).toMatchObject([{ player: 0, owner: 1, from: 0, to: 2 }]);
    // El turno de J0 termina con normalidad.
    expect(s.current).toBe(1);
    expect(toMove(s)).toBe(1);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('solo cartas destapadas de valor 1 de un rival', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'mirador-lookout', 'silk-guild'); // la de valor 1 está tapada
    place(s, 1, 1, 'toledo-steelmaster');
    place(s, 1, 0, 'royal-interpreter'); // propia
    give(s, 0, 'toledo-bailiff');
    give(s, 1, 'cartographer');
    play(s, 'toledo-bailiff', 2);
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ ability: 'exile' }]);
  });

  it('si el rival no tiene adónde llevarla, se descarta', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'mirador-lookout');
    for (const slot of [1, 2]) place(s, slot, 1, 'damascene-forge', 'silk-guild', 'cartographer', 'road-alliance');
    give(s, 0, 'toledo-bailiff');
    give(s, 1, 'royal-interpreter');
    play(s, 'toledo-bailiff', 0);
    choose(s, onCard(s, 'exile', 'mirador-lookout', 0, 1));
    expect(s.pending).toBeNull();
    expect(pileKeys(s, 0, 1)).toEqual([]);
    expect(s.discard.map((c) => typeKey(s, c))).toEqual(['mirador-lookout']);
    expect(eventsOf(s, 'exile')).toMatchObject([{ to: -1 }]);
    expect(s.current).toBe(1);
  });

  it('el destino no puede ser un territorio bloqueado ni el de origen', () => {
    const libre = rules({ abilities: { lock: { onlyWhenBehind: false } }, deck: { copies: { 'toledo-bailiff': 2 } } });
    const s = blankGame(3, libre);
    place(s, 0, 1, 'mirador-lookout');
    s.current = 2;
    give(s, 2, 'alcazar-sentinel');
    give(s, 0, 'toledo-bailiff');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 1); // J2 bloquea el hueco 1
    play(s, 'toledo-bailiff', 3);
    choose(s, onCard(s, 'exile', 'mirador-lookout', 0, 1));
    const dests = legalActions(s).map((a) => (a.type === 'relocate' ? a.to : -1));
    expect(dests).toEqual([2, 3]);
  });

  it('si la carta desterrada deja a su dueño con 4 cartas, el desafío es suyo', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'mirador-lookout');
    place(s, 1, 1, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 2, 1, 'damascene-forge', 'silk-guild', 'cartographer', 'road-alliance');
    give(s, 0, 'toledo-bailiff');
    give(s, 1, 'royal-interpreter');
    play(s, 'toledo-bailiff', 0);
    choose(s, onCard(s, 'exile', 'mirador-lookout', 0, 1));
    // Único destino legal: el hueco 1, donde llega a 4 cartas.
    expect(legalActions(s)).toEqual([{ type: 'relocate', to: 1 }]);
    applyAction(s, { type: 'relocate', to: 1 });
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 1, slot: 1, by: 'move', actor: 0 }]);
  });

  it('en el duelo por equipos no puede desterrar cartas de su compañero', () => {
    const team = rules({ teams: true, deck: { copies: { 'toledo-bailiff': 2 } } });
    const s = blankGame(4, team);
    place(s, 0, 2, 'mirador-lookout'); // compañero de J0
    place(s, 1, 1, 'tagus-lookout'); // rival
    give(s, 0, 'toledo-bailiff');
    for (const p of [1, 2, 3]) give(s, p, 'cartographer');
    play(s, 'toledo-bailiff', 2);
    const owners = legalActions(s).map((a) => (a.type === 'exile' ? a.owner : -1));
    expect(owners).toEqual([1]);
  });
});

describe('Heraldo (carta nueva)', () => {
  const cfg = configFromVariants(['carta-heraldo']);

  it('como 4.ª carta, el desafío se resuelve al final del turno del jugador siguiente', () => {
    const s = blankGame(3, cfg, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'toledo-herald');
    give(s, 1, 'cartographer');
    give(s, 2, 'warden-of-the-alhambra');
    const territory = s.slots[0]!.territory;
    play(s, 'toledo-herald', 0); // turno 0
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 0, by: 'herald', resolveAt: 2 }]);
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'cartographer', 0); // turno 1: J1 responde
    // Empieza el turno 2: ya está resuelto, J2 no ha podido responder.
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 2, initiator: 0, winner: 0 }]);
    expect(s.conquered[0]).toEqual([territory]);
    expect(s.current).toBe(2);
    expect(canPlay(s, 'warden-of-the-alhambra', 0)).toBe(true); // territorio nuevo
  });

  it('con 2 jugadores equivale a un desafío normal', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'toledo-herald');
    give(s, 1, 'cartographer');
    play(s, 'toledo-herald', 0);
    expect(eventsOf(s, 'challenge')[0].resolveAt).toBe(2);
    play(s, 'cartographer', 1);
    expect(eventsOf(s, 'resolve').length).toBe(1);
  });

  it('si no es la 4.ª carta no hace nada', () => {
    const s = blankGame(3, cfg);
    place(s, 0, 0, 'damascene-forge');
    give(s, 0, 'toledo-herald');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'toledo-herald', 0);
    expect(eventsOf(s, 'challenge').length).toBe(0);
    expect(s.current).toBe(1);
  });

  it('el número de turnos de respuesta es configurable', () => {
    const two = rules({ abilities: { herald: { turns: 2 } }, deck: { copies: { 'toledo-herald': 2 } } });
    const s = blankGame(4, two);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'toledo-herald');
    for (const p of [1, 2, 3]) give(s, p, 'cartographer');
    play(s, 'toledo-herald', 0);
    expect(eventsOf(s, 'challenge')[0].resolveAt).toBe(3);
    play(s, 'cartographer', 1);
    play(s, 'cartographer', 1);
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 3 }]);
    expect(s.current).toBe(3);
  });
});

describe('consuelo: el que pierde roba (prueba)', () => {
  it('cada jugador con cartas en el territorio perdido roba 1 carta; el ganador y los ausentes no', () => {
    const s = blankGame(3, configFromVariants(['consuelo-roba']), ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer', 'royal-interpreter');
    give(s, 2, 'cartographer', 'royal-interpreter');
    play(s, 'road-alliance', 0); // J0 desafía
    play(s, 'cartographer', 1);
    play(s, 'cartographer', 1);
    // Se resuelve al empezar el turno de J0: J1 perdió una carta allí y roba; J2 no participó.
    const draws = eventsOf(s, 'draw').filter((e) => e.turn === 3);
    expect(draws.map((e) => e.player)).toEqual([1]);
    expect(s.hands[1].length).toBe(3); // 2 - 1 jugada + 1 del turno + 1 de consuelo
    expect(s.hands[2].length).toBe(2);
    expect(invariantErrors(s)).toEqual([]);
  });
});

describe('dos turnos de respuesta (prueba)', () => {
  it('el desafío se resuelve dos rondas después', () => {
    const s = blankGame(2, configFromVariants(['respuesta-doble']), ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'cartographer', 'silk-guild');
    play(s, 'road-alliance', 0); // turno 0
    expect(eventsOf(s, 'challenge')[0].resolveAt).toBe(4);
    play(s, 'cartographer', 1); // turno 1: primera respuesta
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'royal-interpreter', 1); // turno 2: el iniciador juega en otro sitio
    play(s, 'silk-guild', 0); // turno 3: segunda respuesta
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 4, initiator: 0 }]);
  });
});

describe('retirada (prueba)', () => {
  const withdrawFrom = (s: GameState, slot: number): void => choose(s, (a) => a.type === 'withdraw' && a.slot === slot);

  it('recoger las cartas: con 2 o más cartas en un territorio puedes retirarte en lugar de jugar', () => {
    const s = blankGame(2, configFromVariants(['retirada-mano']));
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    place(s, 1, 0, 'cartographer'); // una sola carta: de aquí no puede retirarse
    give(s, 0, 'royal-interpreter');
    give(s, 1, 'road-alliance');
    const options = legalActions(s).filter((a) => a.type === 'withdraw');
    expect(options).toEqual([{ type: 'withdraw', slot: 0 }]);
    withdrawFrom(s, 0);
    expect(pileKeys(s, 0, 0)).toEqual([]);
    // Recupera las 2 cartas, no juega ninguna y roba al final del turno.
    expect(s.hands[0].length).toBe(1 + 2 + 1);
    expect(s.discard.length).toBe(0);
    expect(eventsOf(s, 'withdraw')).toMatchObject([{ player: 0, slot: 0, gain: 0, toHand: true }]);
    expect(s.current).toBe(1);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('sin la variante no existe la retirada', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    give(s, 0, 'royal-interpreter');
    expect(legalActions(s).some((a) => a.type === 'withdraw')).toBe(false);
    expect(() => applyAction(s, { type: 'withdraw', slot: 0 })).toThrow();
  });

  it('fichas de retirada: 1 punto por carta descartada, y cada 6 puntos cuentan como un territorio', () => {
    const s = blankGame(2, configFromVariants(['retirada-canje']));
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.points[0] = 3;
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'royal-interpreter');
    give(s, 1, 'road-alliance');
    withdrawFrom(s, 0);
    expect(s.points[0]).toBe(6);
    expect(s.discard.length).toBe(3);
    expect(victoryScore(s, 0)).toBe(2);
    // 1 territorio conquistado + 6 puntos canjeados: gana la partida.
    expect(outcome(s)).toMatchObject({ winners: [0], reason: 'conquest' });
  });

  it('todo o nada: retirarse da la mitad de la fuerza de la pila; quedarse y perder no da nada', () => {
    const cfg = configFromVariants(['retirada-todo-o-nada']);
    const s = blankGame(2, cfg, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster'); // 7 + 3 = 10
    place(s, 0, 1, 'silk-guild', 'cartographer'); // 4, sin bono
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'royal-interpreter', 'royal-interpreter');
    play(s, 'road-alliance', 0); // J0 desafía con 9 + 3 = 12
    withdrawFrom(s, 0); // J1 se retira a tiempo: mitad de 4
    expect(s.points[1]).toBe(2);
    // Se resuelve: solo puntúa el ganador (12 + 3).
    expect(s.points[0]).toBe(15);
    expect(eventsOf(s, 'resolve')[0].gains).toEqual([15, 0]);
  });

  it('no puedes retirarte de un territorio bloqueado', () => {
    const cfg = rules({ withdraw: { mode: 'hand', minCards: 2 }, abilities: { lock: { onlyWhenBehind: false } } });
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'damascene-forge', 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(legalActions(s).some((a) => a.type === 'withdraw')).toBe(false);
  });

  it('se puede prohibir la retirada de un territorio ya desafiado', () => {
    const cfg = rules({ withdraw: { mode: 'hand', minCards: 2, inChallenge: false } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    place(s, 0, 1, 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'royal-interpreter');
    play(s, 'road-alliance', 0);
    expect(legalActions(s).some((a) => a.type === 'withdraw')).toBe(false);
  });

  it('sin cartas en la mano todavía puedes retirarte', () => {
    const s = blankGame(2, rules({ withdraw: { mode: 'hand', minCards: 2 }, deck: { reshuffleDiscard: false } }));
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    s.discard = s.deck;
    s.deck = [];
    expect(legalActions(s)).toEqual([{ type: 'withdraw', slot: 0 }]);
  });
});
