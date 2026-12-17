/**
 * Versión de producción (autor, 16-12-2026): las reglas que la distinguen del resto de variantes.
 * Mensajero que mueve una carta propia a cualquier territorio, Ojeador sin carta extra y Candado
 * que dura una ronda entera.
 */
import { describe, expect, it } from 'vitest';
import { botAction, makeBot } from '../src/ai/index.ts';
import { applyAction, createGame, legalActions, makeRng, outcome, ranking, rngInt, scorePile, tableValue, toMove, victoryScore } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import { PRODUCTION, PRODUCTION_OPEN, configFromVariants, isProduction } from '../src/rules/config.ts';
import { pileTargets, targetAction } from '../src/ui/targets.ts';
import { abilityRule } from '../src/ui/text.ts';
import { blankGame, canPlay, eventsOf, give, invariantErrors, move, pileKeys, place, play, rules, stackDeck } from './helpers.ts';

const production = configFromVariants(PRODUCTION);
const relocateTo = (s: GameState): number[] => legalActions(s).flatMap((a) => (a.type === 'relocate' ? [a.to] : []));

describe('Mensajero de la versión de producción', () => {
  const cfg = rules({ abilities: { messenger: { ownOnly: true, maxValue: 3, destination: 'any' } } });

  function table(config = cfg): GameState {
    const s = blankGame(3, config, ['toledo', 'toledo', 'granada']);
    place(s, 0, 0, 'cartographer', 'damascene-forge'); // J0 en el hueco 0: la última es Damascene Forge (valor 2)
    place(s, 1, 0, 'royal-interpreter'); // J0 en el hueco 1
    place(s, 1, 1, 'silk-guild'); // J1 en el hueco 1
    give(s, 0, 'toledo-emissary', 'road-alliance');
    give(s, 1, 'silk-guild');
    give(s, 2, 'silk-guild');
    return s;
  }

  it('mueve solo cartas propias, de cualquier valor, y solo la última de cada pila', () => {
    const s = table();
    play(s, 'toledo-emissary', 2);
    expect(s.pending).toMatchObject({ kind: 'messenger', slot: 2 });
    const moves = legalActions(s).map((a) => (a.type === 'move' ? `${a.owner}:${a.from}:${s.setup.cardType[a.card]}` : a.type));
    // Damascene Forge (hueco 0) y Royal Interpreter (hueco 1), las dos de J0. Ni la carta de J1 ni el propio Mensajero.
    expect(legalActions(s).every((a) => a.type === 'move' && a.owner === 0)).toBe(true);
    expect(moves.length).toBe(2);
    expect(legalActions(s).some((a) => a.type === 'move' && a.from === 2)).toBe(false);
  });

  it('la carta va al territorio que elija quien lo juega, no al del Mensajero', () => {
    const s = table();
    play(s, 'toledo-emissary', 2);
    move(s, 'damascene-forge', 0, 0);
    expect(s.pending).toMatchObject({ kind: 'relocate', by: 'messenger', from: 0, player: 0 });
    expect(toMove(s)).toBe(0);
    expect(relocateTo(s).sort()).toEqual([1, 2, 3]); // cualquier territorio menos el de origen (con 3 jugadores hay 4 en mesa)
    applyAction(s, { type: 'relocate', to: 1 });
    expect(pileKeys(s, 0, 0)).toEqual(['cartographer']);
    expect(pileKeys(s, 1, 0)).toEqual(['royal-interpreter', 'damascene-forge']);
    expect(pileKeys(s, 2, 0)).toEqual(['toledo-emissary']);
    expect(eventsOf(s, 'move')[0]).toMatchObject({ player: 0, owner: 0, from: 0, to: 1 });
    expect(s.current).toBe(1); // el turno ha terminado
    expect(invariantErrors(s)).toEqual([]);
  });

  it('no puede sacar cartas de un territorio bloqueado ni llevarlas a uno bloqueado', () => {
    const s = table();
    s.slots[1]!.lockOwner = 1;
    s.slots[1]!.lockUntil = 2;
    play(s, 'toledo-emissary', 2);
    // Del hueco 1 (bloqueado) no sale nada: solo queda la carta del hueco 0…
    expect(legalActions(s).map((a) => (a.type === 'move' ? a.from : -1))).toEqual([0]);
    move(s, 'damascene-forge', 0, 0);
    // …y no puede ir al hueco 1, que está bloqueado.
    expect(relocateTo(s).sort()).toEqual([2, 3]);
  });

  it('si no tiene ninguna carta propia que mover, no tiene efecto', () => {
    const s = blankGame(2, cfg, ['toledo', 'toledo']);
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'silk-guild');
    play(s, 'toledo-emissary', 1);
    expect(s.pending).toBeNull();
    expect(eventsOf(s, 'noEffect').length).toBe(1);
  });

  it('si la carta movida le deja con el tope en el destino, proclama allí el desafío', () => {
    const s = table(rules({ cardsPerTerritory: 3, abilities: { messenger: { ownOnly: true, maxValue: 3, destination: 'any' } } }));
    place(s, 1, 0, 'cartographer'); // J0 pasa a tener 2 cartas en el hueco 1
    play(s, 'toledo-emissary', 2);
    move(s, 'damascene-forge', 0, 0);
    applyAction(s, { type: 'relocate', to: 1 });
    expect(s.slots[1]!.challenge).toBe(0);
    expect(eventsOf(s, 'challenge')[0]).toMatchObject({ initiator: 0, slot: 1, by: 'move', actor: 0 });
    expect(s.slots[2]!.challenge).toBe(-1);
  });

  it('el texto de la carta lo explica', () => {
    const text = abilityRule('messenger', production);
    expect(text).toContain('tuya');
    expect(text).toContain('cualquier otro territorio que no esté bloqueado');
  });
});

describe('Ojeador sin carta extra', () => {
  it('la carta elegida es el robo del turno: la mano no crece', () => {
    const s = blankGame(2, rules({ abilities: { scout: { replacesDraw: true } } }), ['toledo', 'toledo']);
    give(s, 0, 'tagus-lookout', 'cartographer', 'cartographer', 'road-alliance');
    give(s, 1, 'silk-guild');
    stackDeck(s, 'capitulations', 'damascene-forge', 'toledo-steelmaster');
    play(s, 'tagus-lookout', 0);
    expect(s.pending).toMatchObject({ kind: 'scout' });
    const keep = legalActions(s).find((a) => a.type === 'keep')!;
    applyAction(s, keep);
    expect(s.current).toBe(1);
    expect(s.hands[0].length).toBe(4); // 4 antes de jugar, 4 después
    expect(eventsOf(s, 'draw').filter((ev) => ev.player === 0).length).toBe(0);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('con el reglamento sin la aclaración, el Ojeador da una carta de más', () => {
    const s = blankGame(2, rules(), ['toledo', 'toledo']);
    give(s, 0, 'tagus-lookout', 'cartographer', 'cartographer', 'road-alliance');
    give(s, 1, 'silk-guild');
    play(s, 'tagus-lookout', 0);
    applyAction(s, legalActions(s).find((a) => a.type === 'keep')!);
    expect(s.hands[0].length).toBe(5);
  });

  it('si el Ojeador no tiene efecto (mazo agotado), se roba con normalidad', () => {
    const s = blankGame(2, rules({ abilities: { scout: { replacesDraw: true } }, deck: { reshuffleDiscard: false } }), ['toledo', 'toledo']);
    give(s, 0, 'tagus-lookout', 'cartographer');
    give(s, 1, 'silk-guild');
    s.deck.length = 0;
    play(s, 'tagus-lookout', 0);
    expect(s.pending).toBeNull();
    expect(s.hands[0].length).toBe(1);
    expect(s.keptThisTurn).toBe(0);
  });
});

describe('Candado de la versión de producción', () => {
  it('bloquea el territorio una ronda entera: ningún rival juega allí hasta que vuelve el turno a quien lo jugó', () => {
    const s = blankGame(4, production, ['toledo', 'toledo', 'granada']);
    place(s, 0, 1, 'silk-guild'); // J1 ya está en el hueco 0: J0 juega el Candado en igualdad (0 cartas frente a 1 es inferioridad)
    give(s, 0, 'alcazar-sentinel', 'cartographer');
    for (const p of [1, 2, 3]) give(s, p, 'cartographer', 'royal-interpreter');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(0);
    for (const p of [1, 2, 3]) {
      expect(s.current).toBe(p);
      expect(canPlay(s, 'cartographer', 0)).toBe(false); // bloqueado para los tres rivales
      play(s, 'cartographer', 1);
    }
    // Vuelve el turno a quien lo jugó: el bloqueo ha terminado.
    expect(s.current).toBe(0);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(canPlay(s, 'cartographer', 0)).toBe(true);
  });
});

describe('partidas completas con la versión de producción', () => {
  it('la IA juega de 2 a 5 jugadores sin jugadas ilegales, usando el Mensajero libre y el canje', () => {
    let moves = 0;
    let swaps = 0;
    for (const [n, seed] of [[2, 21], [3, 22], [4, 23], [5, 24], [4, 25]] as const) {
      const s = createGame({ numPlayers: n, config: production, seed, record: true });
      const rng = makeRng(seed);
      const bots = Array.from({ length: n }, (_, i) => makeBot(i === 0 ? 'ismcts:30' : 'greedy'));
      let steps = 0;
      let over = false;
      while (!over && steps++ < 6000) {
        applyAction(s, botAction(bots[toMove(s)], s, rng));
        expect(invariantErrors(s)).toEqual([]);
        over = s.phase === 'over';
      }
      expect(over).toBe(true);
      // El Mensajero nunca mueve cartas ajenas, y el Ojeador nunca deja la mano por encima de lo repartido más los pases.
      for (const ev of eventsOf(s, 'move')) expect(ev.owner).toBe(ev.player);
      moves += eventsOf(s, 'move').length;
      swaps += eventsOf(s, 'exchange').length;
    }
    expect(moves).toBeGreaterThan(0);
    expect(swaps).toBeGreaterThan(0);
  });
});

describe('las habilidades solo alcanzan a la última carta de cada pila', () => {
  it('con dos copias de la misma carta en una pila, solo la última se puede pulsar', () => {
    const s = blankGame(2, production, ['toledo', 'toledo']);
    // J1 tiene dos Cartographer en el hueco 0, con otra carta en medio: solo la de arriba es objetivo.
    const [below, , top] = place(s, 0, 1, 'cartographer', 'silk-guild', 'cartographer');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'silk-guild');
    play(s, 'toledo-cutpurse', 1);
    expect(s.pending).toMatchObject({ kind: 'thief' });
    const targets = pileTargets(s, legalActions(s));
    expect(targetAction(s, targets, 0, 1, top)).toMatchObject({ type: 'steal', card: top });
    expect(targetAction(s, targets, 0, 1, below)).toBeUndefined();
  });

  it('si la habilidad puede elegir cualquier carta de la pila, las copias iguales sí valen', () => {
    const s = blankGame(2, rules({ abilities: { thief: { uncoveredOnly: false } } }), ['toledo', 'toledo']);
    const [below, middle, top] = place(s, 0, 1, 'cartographer', 'silk-guild', 'cartographer');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'silk-guild');
    play(s, 'toledo-cutpurse', 1);
    const targets = pileTargets(s, legalActions(s));
    for (const c of [below, middle, top]) expect(targetAction(s, targets, 0, 1, c)?.type).toBe('steal');
  });

  it('una carta a la vista nunca delata a una tapada igual que ella', () => {
    const s = blankGame(2, production, ['toledo', 'toledo']);
    const [visible, hidden] = place(s, 0, 1, 'cartographer', 'cartographer');
    s.hidden[hidden] = 1;
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'silk-guild');
    play(s, 'toledo-cutpurse', 1);
    const targets = pileTargets(s, legalActions(s));
    expect(targetAction(s, targets, 0, 1, hidden)?.type).toBe('steal');
    expect(targetAction(s, targets, 0, 1, visible)).toBeUndefined();
  });

  it('en partidas enteras jugadas al azar, Ladrón, Mensajero, Volteador y Alguacil solo tocan la última carta', () => {
    let checked = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const n = 2 + (seed % 4);
      const s = createGame({ numPlayers: n, config: production, seed, record: true });
      const rng = makeRng(seed * 7919);
      let steps = 0;
      let over = false;
      while (!over && steps++ < 4000) {
        const actions = legalActions(s);
        for (const a of actions) {
          if (a.type !== 'move' && a.type !== 'steal' && a.type !== 'flip' && a.type !== 'exile') continue;
          const pile = s.slots[a.type === 'move' ? a.from : a.slot]!.piles[a.owner];
          expect(pile[pile.length - 1]).toBe(a.card);
          checked++;
        }
        applyAction(s, actions[rngInt(rng, actions.length)]);
        over = s.phase === 'over';
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
});

describe('Alguacil de la versión de producción', () => {
  it('obliga a mover la última carta de una pila rival, valga lo que valga', () => {
    const s = blankGame(3, production, ['toledo', 'toledo', 'granada']);
    const [, silk] = place(s, 2, 1, 'road-alliance', 'silk-guild'); // J1: la última vale 2
    place(s, 0, 2, 'cartographer', 'courts-of-the-tagus'); // J2: la última vale 3
    give(s, 0, 'alhambra-bailiff');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'alhambra-bailiff', 1);
    expect(s.pending).toMatchObject({ kind: 'exile' });
    const targets = legalActions(s).flatMap((a) => (a.type === 'exile' ? [`${a.owner}:${s.setup.cardType[a.card]}`] : []));
    expect(targets.length).toBe(2); // la Silk Guild de J1 y la Courts of the Tagus de J2; nunca las de debajo
    applyAction(s, legalActions(s).find((a) => a.type === 'exile' && a.card === silk)!);
    // Decide su dueño adónde la lleva.
    expect(s.pending).toMatchObject({ kind: 'relocate', player: 1 });
    expect(toMove(s)).toBe(1);
    applyAction(s, { type: 'relocate', to: 0 });
    expect(pileKeys(s, 2, 1)).toEqual(['road-alliance']);
    expect(pileKeys(s, 0, 1)).toEqual(['silk-guild']);
    expect(invariantErrors(s)).toEqual([]);
  });
});

describe('final con desafíos abiertos', () => {
  const base = { territoriesToWin: 1, territoriesOnTable: { 3: 3 } };
  const withRule = rules({ ...base, victory: { finishOpenChallenges: true } });
  const FILL = ['road-alliance', 'silk-guild', 'capitulations'];

  /**
   * J0 tiene un desafío en el hueco 0 que se resuelve al empezar su siguiente turno (turno 3) y J1 otro en
   * el hueco 1 que se resuelve un turno después. Con ganar a 1 territorio, J0 alcanza la meta en el turno 3.
   */
  function twoChallenges(config = withRule): GameState {
    const s = blankGame(3, config, ['toledo', 'toledo', 'granada']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    place(s, 1, 1, 'damascene-forge', 'cartographer');
    place(s, 1, 2, 'royal-interpreter');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    s.slots[1]!.challenge = 1;
    s.slots[1]!.resolveAt = 4;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p], FILL[p]);
    return s;
  }
  /** El jugador en turno juega una carta sin habilidad en el hueco 2, que no está en disputa. */
  const filler = (s: GameState): void => play(s, FILL[s.current], 2);
  const round = (s: GameState): void => {
    for (let k = 0; k < 3; k++) filler(s);
  };

  it('sin la regla, la partida acaba en cuanto alguien llega a la meta', () => {
    const s = twoChallenges(rules(base));
    round(s);
    expect(s.phase).toBe('over');
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
    expect(s.slots[1]!.challenge).toBe(1); // el desafío de J1 se queda sin resolver
  });

  it('con la regla, la partida sigue hasta que se resuelven los desafíos que estaban abiertos', () => {
    const s = twoChallenges();
    round(s);
    expect(s.conquered[0].length).toBe(1);
    expect(s.phase).toBe('play');
    expect(s.closing).toBe(0);
    expect(s.slots[1]!.final).toBe(true);
    expect(eventsOf(s, 'closing')[0]).toMatchObject({ player: 0, slots: [1] });
    expect(s.current).toBe(0);
    filler(s); // J0 juega su turno con normalidad
    // Al empezar el turno de J1 se resuelve su desafío y la partida termina.
    expect(s.conquered[1].length).toBe(1);
    expect(s.phase).toBe('over');
  });

  it('si los dos acaban igualados en todo, gana quien llegó primero a la meta', () => {
    const s = twoChallenges();
    round(s);
    filler(s);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false, reason: 'conquest' });
  });

  it('a igualdad de territorios gana quien tiene más puntos sin canjear', () => {
    const s = twoChallenges(rules({ ...base, victory: { mode: 'hybrid', exchange: 20, exchangeTiming: 'turn', finishOpenChallenges: true }, points: { strength: 'losers', winnerBonus: 0, secondBonus: 0 } }));
    s.points[1] = 6;
    round(s);
    expect(s.phase).toBe('play');
    filler(s);
    expect(s.phase).toBe('over');
    expect(s.conquered.map((c) => c.length)).toEqual([1, 1, 0]);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('si el desafío pendiente lo gana otro jugador que no llega a la meta, gana quien ya había llegado', () => {
    const s = twoChallenges(rules({ ...base, territoriesToWin: 2, victory: { finishOpenChallenges: true } }));
    s.conquered[0].push(s.territoryDeck.pop()!); // J0 ya tenía un territorio: con el del hueco 0 llega a 2
    round(s);
    expect(s.closing).toBe(0);
    filler(s);
    expect(s.phase).toBe('over');
    expect(s.conquered.map((c) => c.length)).toEqual([2, 1, 0]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('si no hay más desafíos abiertos, la partida acaba al momento', () => {
    const s = twoChallenges();
    s.slots[1]!.challenge = -1;
    s.slots[1]!.resolveAt = -1;
    round(s);
    expect(s.phase).toBe('over');
    expect(s.closing).toBe(-1);
    expect(outcome(s)).toMatchObject({ winners: [0] });
  });

  it('un desafío proclamado después de alcanzarse la meta no alarga la partida', () => {
    const s = twoChallenges(rules({ ...base, cardsPerTerritory: 4, victory: { finishOpenChallenges: true } }));
    round(s); // tras la ronda, J0 tiene 1 carta en el hueco 2 y la partida está en la recta final
    expect(s.closing).toBe(0);
    place(s, 2, 0, 'cartographer', 'cartographer'); // J0 pasa a tener 3 cartas en el hueco 2
    filler(s); // con la cuarta proclama un desafío nuevo
    expect(eventsOf(s, 'challenge').some((ev) => ev.slot === 2)).toBe(true);
    // Aun así, la partida ha terminado al resolverse el desafío de J1, que era el que estaba abierto.
    expect(s.phase).toBe('over');
  });

  it('la versión de producción sin el recuento final lleva la regla y se juega entera sin errores', () => {
    const waiting = configFromVariants(PRODUCTION.filter((k) => k !== 'final-recuento'));
    expect(waiting.victory).toMatchObject({ finishOpenChallenges: true, settleTable: false });
    let closings = 0;
    for (let seed = 101; seed <= 130; seed++) {
      const n = 2 + (seed % 4);
      const s = createGame({ numPlayers: n, config: waiting, seed, record: true });
      const rng = makeRng(seed);
      const bots = Array.from({ length: n }, () => makeBot('greedy'));
      let steps = 0;
      let over = false;
      while (!over && steps++ < 6000) {
        applyAction(s, botAction(bots[toMove(s)], s, rng));
        over = s.phase === 'over';
      }
      expect(over).toBe(true);
      expect(invariantErrors(s)).toEqual([]);
      const closing = eventsOf(s, 'closing');
      closings += closing.length;
      // Si hubo recta final, todos los desafíos que se esperaban quedaron resueltos (o fallaron) antes del final.
      for (const ev of closing) {
        const done = (s.events ?? []).filter((x) => (x.e === 'resolve' || x.e === 'failed') && x.turn >= ev.turn).map((x) => (x as { slot: number }).slot);
        for (const slot of ev.slots) expect(done).toContain(slot);
      }
    }
    expect(closings).toBeGreaterThan(0);
  });
});

describe('canje automático al acabar la partida', () => {
  const base = {
    territoriesToWin: 2,
    territoriesOnTable: { 3: 3 },
    points: { strength: 'losers' as const, winnerBonus: 0, secondBonus: 0 },
  };
  const victory = { mode: 'hybrid' as const, exchange: 20, exchangeTiming: 'turn' as const };
  const FILL = ['road-alliance', 'silk-guild', 'capitulations'];

  /**
   * J0 y J1 tienen un territorio cada uno. J0 tiene un desafío que gana al empezar su siguiente turno: llega a 2
   * y termina la partida. Entretanto J1 ha reunido `points1` puntos fuera de su turno, sin poder canjearlos.
   */
  function ending(finalExchange: boolean, points1: number, points0 = 0): GameState {
    const s = blankGame(3, rules({ ...base, victory: { ...victory, finalExchange } }), ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.conquered[1].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p]);
    play(s, FILL[0], 2);
    play(s, FILL[1], 2);
    // Los puntos le llegan a J1 cuando ya ha pasado su turno.
    s.points[1] = points1;
    s.points[0] = points0;
    play(s, FILL[2], 2);
    return s;
  }

  it('sin la opción, gana quien llega a la meta aunque un rival tenga puntos de sobra para canjear', () => {
    const s = ending(false, 24);
    expect(s.phase).toBe('over');
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
    expect(s.points[1]).toBe(24);
    expect(s.exchanged[1]).toBe(0);
  });

  it('con la opción, esos puntos se canjean solos y, a igualdad de territorios, gana quien tiene más puntos', () => {
    const s = ending(true, 24);
    expect(s.phase).toBe('over');
    expect(s.exchanged).toEqual([0, 1, 0]);
    expect(s.points[1]).toBe(4);
    expect(eventsOf(s, 'exchange')[0]).toMatchObject({ player: 1, spent: 20, left: 4, auto: true });
    // J0: 2 territorios y 0 puntos. J1: 2 territorios (uno canjeado) y 4 puntos.
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
    expect(invariantErrors(s)).toEqual([]);
  });

  it('si tras el canje siguen igualados en territorios y en puntos, gana quien llegó primero a la meta', () => {
    const s = ending(true, 24, 4);
    expect(s.points).toEqual([4, 4, 0]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('quien no llega a los puntos del canje no canjea nada', () => {
    const s = ending(true, 19);
    expect(s.exchanged).toEqual([0, 0, 0]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('con puntos para dos canjes puede acabar por delante de quien llegó a la meta', () => {
    const s = ending(true, 41);
    expect(s.exchanged[1]).toBe(2);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('se combina con la espera a los desafíos abiertos: el canje se hace cuando la partida acaba de verdad', () => {
    const s = blankGame(3, rules({ ...base, victory: { ...victory, finalExchange: true, finishOpenChallenges: true } }), ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.conquered[1].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    place(s, 1, 2, 'damascene-forge', 'cartographer');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    s.slots[1]!.challenge = 2;
    s.slots[1]!.resolveAt = 5;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p], FILL[p]);
    for (let k = 0; k < 2; k++) play(s, FILL[s.current], 2);
    s.points[1] = 24;
    play(s, FILL[2], 2);
    // J0 llega a la meta, pero queda abierto el desafío de J2: todavía no se canjea nada.
    expect(s.phase).toBe('play');
    expect(s.closing).toBe(0);
    expect(s.exchanged).toEqual([0, 0, 0]);
    play(s, FILL[0], 2);
    // En su turno J1 puede canjear él mismo; si no lo hace, se canjeará al final.
    expect(legalActions(s).some((a) => a.type === 'exchange')).toBe(true);
    play(s, FILL[1], 2);
    expect(s.phase).toBe('over');
    expect(s.exchanged[1]).toBe(1);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('la versión de producción trae activadas las reglas del final, y todas se pueden quitar', () => {
    expect(production.victory).toMatchObject({ settleTable: true, finishOpenChallenges: true, finalExchange: true });
    const options = PRODUCTION_OPEN.map((o) => o.variant);
    expect(options).toEqual(['mano-5', 'ganar-4', 'final-recuento', 'final-desafios-abiertos', 'canje-final-automatico']);
    // Las dos reglas anteriores solo se ofrecen sin el recuento, que tiene prioridad.
    expect(PRODUCTION_OPEN.filter((o) => o.unless === 'final-recuento').map((o) => o.variant)).toEqual(['final-desafios-abiertos', 'canje-final-automatico']);
    const bare = configFromVariants(PRODUCTION.filter((k) => !options.includes(k)));
    expect(bare.victory).toMatchObject({ settleTable: false, finishOpenChallenges: false, finalExchange: false });
    expect(isProduction(PRODUCTION)).toBe(true);
    expect(isProduction(PRODUCTION.filter((k) => !options.includes(k)))).toBe(true);
    expect(isProduction(PRODUCTION.filter((k) => k !== 'desafio-5'))).toBe(false);
  });
});

describe('recuento final al llegar alguien a la meta', () => {
  const base = {
    territoriesToWin: 2,
    territoriesOnTable: { 3: 3 },
    points: { strength: 'losers' as const, winnerBonus: 0, secondBonus: 0 },
  };
  const victory = { mode: 'hybrid' as const, exchange: 20, exchangeTiming: 'turn' as const, settleTable: true };
  const cfg = rules({ ...base, victory });
  // Valores: Road Alliance 2, Albaicín Silk Guild 2, Capitulations 3.
  const FILL = ['road-alliance', 'silk-guild', 'capitulations'];

  /**
   * J0 y J1 tienen un territorio cada uno. J0 tiene un desafío en el hueco 0 que gana al empezar su siguiente
   * turno (llega a 2 y acaba la partida); J1 tiene otro en el hueco 1 que vencería más tarde, con una carta
   * de J2 dentro. En el hueco 2 no hay desafío: los tres juegan ahí una carta.
   */
  function table(config = cfg, before: (s: GameState) => void = () => {}): GameState {
    const s = blankGame(3, config, ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.conquered[1].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    place(s, 1, 1, 'damascene-forge', 'cartographer');
    place(s, 1, 2, 'royal-interpreter');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    s.slots[1]!.challenge = 1;
    s.slots[1]!.resolveAt = 7;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p]);
    play(s, FILL[0], 2);
    play(s, FILL[1], 2);
    before(s);
    play(s, FILL[2], 2);
    return s;
  }

  it('la partida acaba en el acto: los desafíos abiertos se resuelven sin esperar a su turno', () => {
    const s = table();
    expect(s.phase).toBe('over');
    expect(s.turn).toBe(3);
    expect(eventsOf(s, 'closing')).toMatchObject([{ player: 0, slots: [1], settle: true }]);
    // Se resuelven los dos: el de J0, que vencía, y el de J1, que aún no.
    expect(eventsOf(s, 'resolve').map((ev) => [ev.slot, ev.winner])).toEqual([[0, 0], [1, 1]]);
    expect(s.conquered.map((c) => c.length)).toEqual([2, 2, 0]);
    expect(s.slots.every((sl) => !sl || sl.challenge < 0)).toBe(true);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('en el desafío resuelto los rivales suman su pila como siempre; en el territorio sin desafío cada uno suma sus cartas', () => {
    const s = table();
    // Hueco 1: gana J1 (no suma) y J2 suma su pila, bonos incluidos.
    const resolved = eventsOf(s, 'resolve').find((ev) => ev.slot === 1)!;
    expect(resolved.gains[1]).toBe(0);
    expect(resolved.gains[2]).toBe(resolved.scores.find((sc) => sc.player === 2)!.total);
    // Hueco 2: nadie lo conquista y cada jugador suma el valor de su carta.
    const tally = eventsOf(s, 'tally');
    expect(tally).toHaveLength(1);
    expect(tally[0]).toMatchObject({ slot: 2, gains: [2, 2, 3] });
    expect(eventsOf(s, 'conquer')).toHaveLength(2);
    expect(s.points).toEqual([2, 2, 3 + resolved.gains[2]]);
  });

  it('en el territorio sin desafío no se aplican bonos', () => {
    // J1 deja dos Albaicín Silk Guild en un territorio de Granada: en un desafío llevarían bono.
    const s = table(cfg, (st) => place(st, 2, 1, 'silk-guild'));
    const slot = s.slots[2]!;
    const raw = slot.piles[1].reduce((sum, c) => sum + tableValue(s, c), 0);
    expect(raw).toBe(4);
    expect(scorePile(s, slot, 1).total).toBeGreaterThan(raw);
    expect(eventsOf(s, 'tally')[0].gains[1]).toBe(raw);
  });

  it('los puntos del recuento se canjean solos si llegan al canje, y a igualdad de territorios gana quien tiene más puntos', () => {
    // J1 llega con 18 puntos: con los 2 de su carta alcanza los 20 y los canjea. Quedan 3 territorios contra 2.
    const s = table(cfg, (st) => {
      st.points[1] = 18;
    });
    expect(eventsOf(s, 'exchange')).toMatchObject([{ player: 1, spent: 20, left: 0, auto: true }]);
    expect(s.exchanged).toEqual([0, 1, 0]);
    expect([0, 1, 2].map((p) => victoryScore(s, p))).toEqual([2, 3, 0]);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('gana quien tiene más territorios y, si empatan, más puntos', () => {
    // Sin el desafío de J1: J0 acaba con 2 territorios y J1 con 1 más el canjeado. J1 se queda 5 puntos; J0, 2.
    const s = blankGame(3, cfg, ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.conquered[1].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p]);
    play(s, FILL[0], 2);
    play(s, FILL[1], 2);
    s.points[1] = 23;
    play(s, FILL[2], 2);
    expect(s.phase).toBe('over');
    expect([0, 1].map((p) => victoryScore(s, p))).toEqual([2, 2]);
    expect(s.points.slice(0, 2)).toEqual([2, 5]);
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false });
  });

  it('si siguen igualados en territorios y en puntos, gana quien llegó primero a la meta', () => {
    const s = blankGame(3, cfg, ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    s.conquered[1].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge');
    s.slots[0]!.challenge = 0;
    s.slots[0]!.resolveAt = 3;
    for (const p of [0, 1, 2]) give(s, p, FILL[p], FILL[p]);
    play(s, FILL[0], 2);
    play(s, FILL[1], 2);
    s.points[1] = 20;
    play(s, FILL[2], 2);
    expect([0, 1].map((p) => victoryScore(s, p))).toEqual([2, 2]);
    expect(s.points.slice(0, 2)).toEqual([2, 2]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('también se hace el recuento si se llega a la meta canjeando puntos en el turno', () => {
    const s = blankGame(3, cfg, ['toledo', 'toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    place(s, 1, 1, 'damascene-forge', 'cartographer');
    place(s, 2, 2, 'capitulations');
    s.slots[1]!.challenge = 1;
    s.slots[1]!.resolveAt = 7;
    give(s, 0, 'road-alliance');
    s.points[0] = 20;
    applyAction(s, { type: 'exchange' });
    expect(s.phase).toBe('over');
    expect(eventsOf(s, 'closing')).toMatchObject([{ player: 0, slots: [1], settle: true }]);
    expect(s.conquered[1]).toHaveLength(1);
    expect(eventsOf(s, 'tally')).toMatchObject([{ slot: 2, gains: [0, 0, 3] }]);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false });
  });

  it('sin la regla, la partida acaba sin tocar la mesa', () => {
    const s = table(rules({ ...base, victory: { ...victory, settleTable: false } }));
    expect(s.phase).toBe('over');
    expect(s.slots[1]!.challenge).toBe(1);
    expect(eventsOf(s, 'tally')).toHaveLength(0);
    expect(s.points).toEqual([0, 0, 0]);
  });

  it('tiene prioridad sobre la espera a los desafíos abiertos', () => {
    const s = table(rules({ ...base, victory: { ...victory, finishOpenChallenges: true, finalExchange: true } }));
    expect(s.phase).toBe('over');
    expect(s.closing).toBe(-1);
    expect(eventsOf(s, 'resolve')).toHaveLength(2);
  });

  it('si la partida acaba por el límite de turnos no hay recuento: solo se hace cuando alguien llega a la meta', () => {
    const s = table(rules({ ...base, territoriesToWin: 3, maxTurns: 4, victory }));
    // Con la meta en 3 nadie llega: J0 conquista en el turno 3 y la partida sigue hasta el límite.
    expect(s.phase).toBe('play');
    play(s, FILL[0], 2);
    expect(s.phase).toBe('over');
    expect(s.reason).toBe('turnLimit');
    expect(eventsOf(s, 'closing')).toHaveLength(0);
    expect(eventsOf(s, 'tally')).toHaveLength(0);
    expect(s.slots[1]!.challenge).toBe(1);
    expect(s.conquered.map((c) => c.length)).toEqual([2, 1, 0]);
  });

  it('se pueden jugar varias cartas tapadas en el mismo territorio', () => {
    const s = blankGame(3, production, ['toledo', 'toledo', 'granada']);
    const [a, b] = give(s, 0, 'road-alliance', 'cartographer');
    give(s, 1, 'silk-guild', 'silk-guild');
    give(s, 2, 'capitulations', 'capitulations');
    applyAction(s, { type: 'play', card: a, slot: 0, hidden: true });
    play(s, 'silk-guild', 1);
    play(s, 'capitulations', 1);
    expect(legalActions(s).some((x) => x.type === 'play' && x.card === b && x.slot === 0 && x.hidden)).toBe(true);
    applyAction(s, { type: 'play', card: b, slot: 0, hidden: true });
    expect(s.slots[0]!.piles[0].filter((c) => s.hidden[c])).toHaveLength(2);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('la clasificación final ordena por territorios y, a igualdad, por puntos', () => {
    const s = table(cfg, (st) => {
      st.points[2] = 30;
    });
    const rows = ranking(s);
    expect(rows[0]).toMatchObject({ player: s.winners[0], place: 1 });
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1], rows[i]];
      expect(a.territories > b.territories || (a.territories === b.territories && a.points >= b.points) || s.winners.includes(a.player)).toBe(true);
      expect(b.place).toBeGreaterThan(a.place);
    }
    expect(rows.map((r) => r.territories)).toEqual(rows.map((r) => s.conquered[r.player].length + s.exchanged[r.player]));
  });

  it('la versión de producción lleva el recuento y se juega entera sin errores', () => {
    expect(production.victory.settleTable).toBe(true);
    let tallies = 0;
    let resolvedAtEnd = 0;
    for (let seed = 201; seed <= 240; seed++) {
      const n = 2 + (seed % 4);
      const s = createGame({ numPlayers: n, config: production, seed, record: true });
      const rng = makeRng(seed);
      const bots = Array.from({ length: n }, () => makeBot('greedy'));
      let steps = 0;
      while (s.phase !== 'over' && steps++ < 6000) applyAction(s, botAction(bots[toMove(s)], s, rng));
      expect(s.phase).toBe('over');
      expect(invariantErrors(s)).toEqual([]);
      const closing = eventsOf(s, 'closing');
      expect(closing).toHaveLength(1);
      expect(closing[0].settle).toBe(true);
      resolvedAtEnd += closing[0].slots.length;
      tallies += eventsOf(s, 'tally').length;
      // Tras el recuento no queda ningún desafío abierto ni puntos por canjear, y gana quien más territorios tiene.
      expect(s.slots.every((sl) => !sl || sl.challenge < 0)).toBe(true);
      expect(s.points.every((pts) => pts < production.victory.exchange)).toBe(true);
      const best = Math.max(...s.points.map((_, p) => victoryScore(s, p)));
      for (const w of s.winners) expect(victoryScore(s, w)).toBe(best);
    }
    expect(tallies).toBeGreaterThan(0);
    expect(resolvedAtEnd).toBeGreaterThan(0);
  });
});
