import { describe, expect, it } from 'vitest';
import { DIFFICULTY, botAction, heuristicBot, ismctsSearch, makeBot, parseIsmctsOptions, playOut, randomBot, BALANCED, evaluate } from '../src/ai/index.ts';
import type { Bot } from '../src/ai/index.ts';
import { applyAction, createGame, determinize, isLegal, legalActions, makeRng, rewards, rngInt } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import { OFFICIAL, withRules } from '../src/rules/config.ts';
import { blankGame, give, place, typeKey } from './helpers.ts';

function duel(a: Bot, b: Bot, games: number, players = 2): number {
  let score = 0;
  for (let g = 0; g < games; g++) {
    const seatA = g % players;
    const bots = Array.from({ length: players }, (_, i) => (i === seatA ? a : b));
    const s = createGame({ numPlayers: players, seed: 500 + g });
    playOut(s, bots, makeRng(g + 1));
    score += rewards(s)[seatA];
  }
  return score / games;
}

describe('registro de bots', () => {
  it('construye todos los tipos de bot', () => {
    for (const spec of ['random', 'greedy', 'rusher', 'saboteur', 'builder', 'ismcts', 'ismcts:50', 'ismcts:50:rollout=mixed,greedy=0.3,turns=4,c=1']) {
      expect(makeBot(spec).name).toBe(spec === 'random' ? 'random' : spec);
    }
  });

  it('rechaza especificaciones no válidas', () => {
    expect(() => makeBot('alphazero')).toThrow();
    expect(() => makeBot('ismcts:abc')).toThrow();
    expect(() => makeBot('ismcts:100:rollout=psychic')).toThrow();
    expect(() => makeBot('ismcts:100:foo=1')).toThrow();
  });

  it('interpreta las opciones de ISMCTS', () => {
    expect(parseIsmctsOptions('ismcts:1500:rollout=mixed,greedy=0.3,turns=6,c=0.9')).toEqual({
      iterations: 1500,
      rollout: 'mixed',
      greedy: 0.3,
      rolloutTurns: 6,
      exploration: 0.9,
    });
    expect(parseIsmctsOptions('ismcts:0:ms=500')).toMatchObject({ timeMs: 500, iterations: 1_000_000 });
  });

  it('todos los niveles de dificultad de la interfaz son bots válidos', () => {
    for (const level of Object.values(DIFFICULTY)) expect(() => makeBot(level.spec)).not.toThrow();
  });
});

describe('los bots juegan partidas legales', () => {
  it.each(['random', 'greedy', 'rusher', 'saboteur', 'builder', 'ismcts:40', 'ismcts:8:rollout=mixed+greedy=0.2', 'ismcts:40:turns=4'])(
    '%s siempre elige jugadas legales (2 a 5 jugadores)',
    (spec) => {
      const bot = makeBot(spec);
      for (const n of [2, 3, 4, 5]) {
        const s = createGame({ numPlayers: n, seed: 40 + n });
        const rng = makeRng(n);
        let steps = 0;
        while (s.phase !== 'over') {
          const a = botAction(bot, s, rng);
          expect(isLegal(s, a)).toBe(true);
          applyAction(s, a);
          expect(++steps).toBeLessThan(3000);
        }
      }
    },
  );

  it('juegan con todas las variantes de reglas a la vez y por equipos', () => {
    const cfg = withRules(OFFICIAL, {
      teams: true,
      challenge: { automatic: false, lockAsFourth: 'none' },
      abilities: { mandatory: false, messenger: { uncoveredOnly: true }, thief: { uncoveredOnly: true }, scout: { rest: 'bottom' } },
    });
    for (const spec of ['greedy', 'ismcts:40']) {
      const s = createGame({ numPlayers: 4, seed: 3, config: cfg });
      playOut(s, [makeBot(spec), makeBot('random'), makeBot(spec), makeBot('random')], makeRng(9));
      expect(s.phase).toBe('over');
    }
  });
});

describe('información oculta de los bots', () => {
  it('el bot recibe una observación: ve su mano y la mesa, pero no las cartas ocultas reales', () => {
    let differences = 0;
    let calls = 0;
    const real: { state: GameState | null } = { state: null };
    const spy: Bot = {
      name: 'spy',
      choose(obs, player, rng) {
        const s = real.state!;
        calls++;
        expect(obs.hands[player]).toEqual(s.hands[player]);
        expect(obs.slots).toEqual(s.slots);
        expect(obs.discard).toEqual(s.discard);
        expect(obs.events).toBeNull();
        const rival = (player + 1) % s.setup.numPlayers;
        if (obs.hands[rival].join() !== s.hands[rival].join() || obs.deck.join() !== s.deck.join()) differences++;
        const actions = legalActions(obs);
        return actions[rngInt(rng, actions.length)];
      },
    };
    for (let seed = 1; seed <= 5; seed++) {
      const s = createGame({ numPlayers: 3, seed, record: true });
      real.state = s;
      playOut(s, [spy, spy, spy], makeRng(seed));
    }
    expect(calls).toBeGreaterThan(50);
    // Prácticamente todas las observaciones difieren del estado real en lo oculto.
    expect(differences / calls).toBeGreaterThan(0.95);
  });
});

describe('calidad de juego', () => {
  it('el heurístico gana con claridad al aleatorio', () => {
    expect(duel(heuristicBot('greedy', BALANCED), randomBot, 100)).toBeGreaterThan(0.85);
  });

  it('ISMCTS gana con claridad al aleatorio con pocas simulaciones', () => {
    expect(duel(makeBot('ismcts:200'), randomBot, 30)).toBeGreaterThan(0.8);
  });

  it('ISMCTS gana al aleatorio también con 4 jugadores', () => {
    // Al azar ganaría el 25 %.
    expect(duel(makeBot('ismcts:200'), randomBot, 24, 4)).toBeGreaterThan(0.6);
  });

  it('la evaluación heurística prefiere tener territorios y ganar los desafíos abiertos', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    const before = evaluate(s, 0, BALANCED);
    s.conquered[0].push(s.territoryDeck.pop()!);
    expect(evaluate(s, 0, BALANCED)).toBeGreaterThan(before);
    expect(evaluate(s, 1, BALANCED)).toBeLessThan(evaluate(s, 0, BALANCED));
    place(s, 0, 1, 'toledo-steelmaster');
    s.slots[0]!.challenge = 1;
    s.slots[0]!.resolveAt = 99;
    const losing = evaluate(s, 0, BALANCED);
    place(s, 0, 0, 'toledo-steelmaster', 'damascene-forge');
    expect(evaluate(s, 0, BALANCED)).toBeGreaterThan(losing);
  });

  it('ISMCTS encuentra la única defensa: Ladrón en el territorio desafiado y robo de la carta clave', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    s.conquered[1].push(s.territoryDeck.pop()!); // el rival está a un territorio de ganar
    // El rival (J1) tiene el desafío abierto con 9 + 3 = 12.
    place(s, 0, 1, 'damascene-forge', 'toledo-cutpurse', 'toledo-steelmaster', 'toledo-steelmaster');
    s.slots[0]!.challenge = 1;
    s.slots[0]!.resolveAt = 1;
    // J0 tiene 7 + 1 = 8 allí. Solo gana jugando el Ladrón allí (8 + 1 = 9) y quitando un Steelmaster (6 + 3 = 9; desempata la base).
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'courts-of-the-tagus');
    give(s, 0, 'toledo-cutpurse', 'royal-interpreter', 'silk-guild', 'cartographer');
    give(s, 1, 'cartographer', 'royal-interpreter');

    const rng = makeRng(2024);
    const first = ismctsSearch(determinize(s, 0, makeRng(1)), 0, { iterations: 4000 }, rng).action;
    expect(first.type).toBe('play');
    if (first.type !== 'play') return;
    expect(typeKey(s, first.card)).toBe('toledo-cutpurse');
    expect(first.slot).toBe(0);
    applyAction(s, first);

    const second = ismctsSearch(determinize(s, 0, makeRng(2)), 0, { iterations: 4000 }, rng).action;
    expect(second.type).toBe('steal');
    if (second.type !== 'steal') return;
    expect(typeKey(s, second.card)).toBe('toledo-steelmaster');
    expect(second.owner).toBe(1);
    applyAction(s, second);

    // Se resuelve al empezar el turno de J1: J0 conquista y evita la derrota.
    expect(s.conquered[0].length).toBe(1);
    expect(s.phase).not.toBe('over');
  });

  it('ISMCTS remata la partida cuando puede ganar el territorio decisivo', () => {
    const s = blankGame(2, OFFICIAL, ['toledo', 'granada']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    // Con la 4.ª carta en el hueco 0, J0 proclama un desafío que el rival casi no puede remontar.
    place(s, 0, 0, 'toledo-steelmaster', 'toledo-steelmaster', 'damascene-forge');
    give(s, 0, 'damascene-forge', 'royal-interpreter', 'mirador-lookout');
    give(s, 1, 'cartographer', 'silk-guild', 'road-alliance', 'capitulations');
    const res = ismctsSearch(determinize(s, 0, makeRng(3)), 0, { iterations: 3000 }, makeRng(7));
    expect(res.action.type).toBe('play');
    if (res.action.type !== 'play') return;
    expect(res.action.slot).toBe(0);
    expect(res.children[0].value).toBeGreaterThan(0.6);
  });

  it('la búsqueda respeta el límite de tiempo', () => {
    const s = createGame({ numPlayers: 3, seed: 5 });
    const t0 = performance.now();
    const res = ismctsSearch(determinize(s, s.current, makeRng(1)), s.current, { iterations: 10_000_000, timeMs: 150 }, makeRng(1));
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(1500);
    expect(res.iterations).toBeGreaterThan(50);
    expect(res.iterations).toBeLessThan(10_000_000);
  });
});
