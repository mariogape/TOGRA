/**
 * Lógica de la interfaz que no depende del navegador: textos del historial (con la información
 * oculta respetada), reglas mostradas y ajustes de partida.
 */
import { describe, expect, it } from 'vitest';
import { makeBot, playOut } from '../src/ai/index.ts';
import { createGame, makeRng } from '../src/engine/index.ts';
import type { GameEvent } from '../src/engine/index.ts';
import { CARD_TYPES } from '../src/cards/catalog.ts';
import { OFFICIAL, PRODUCTION, VARIANTS, configFromVariants, withRules } from '../src/rules/config.ts';
import { DEFAULT_SETTINGS, buildConfig, deckCopies, deckSize, settingsProblems, variantCopies, type GameSettings } from '../src/ui/settings.ts';
import { abilityRule, describeEvent, exportLog } from '../src/ui/text.ts';
import { blankGame, give, keep, play, stackDeck } from './helpers.ts';

const NAMES = ['Ana', 'Beto', 'Carla', 'Dani', 'Eva'];

describe('historial', () => {
  it('describe todos los eventos de partidas completas sin huecos', () => {
    const kinds = new Set<GameEvent['e']>();
    for (const [n, cfg] of [
      [2, OFFICIAL],
      [3, OFFICIAL],
      [5, OFFICIAL],
      [4, withRules(OFFICIAL, { teams: true, challenge: { automatic: false }, abilities: { mandatory: false }, scoring: { minCardsToScore: 4 } })],
    ] as const) {
      for (let seed = 1; seed <= 15; seed++) {
        const s = createGame({ numPlayers: n, seed, config: cfg, record: true });
        playOut(s, Array.from({ length: n }, () => makeBot(seed % 2 ? 'greedy' : 'random')), makeRng(seed));
        for (const ev of s.events!) {
          kinds.add(ev.e);
          const line = describeEvent(s, ev, NAMES, () => false);
          expect(line).not.toBeNull();
          expect(line!.text).not.toMatch(/undefined|NaN|null/);
          expect(line!.text.length).toBeGreaterThan(5);
        }
        const log = exportLog(s, NAMES);
        expect(log).toContain('— Turno 1 —');
        expect(log).toMatch(/gana la partida|Empate entre/);
      }
    }
    // Las partidas de prueba cubren prácticamente todos los tipos de evento.
    for (const k of ['start', 'play', 'lock', 'unlock', 'move', 'steal', 'scout', 'noEffect', 'challenge', 'resolve', 'conquer', 'refill', 'draw', 'over'] as const) {
      expect(kinds.has(k)).toBe(true);
    }
  });

  it('no revela la carta que roba un rival, pero sí la propia', () => {
    const s = blankGame(2);
    give(s, 0, 'damascene-forge');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster');
    play(s, 'damascene-forge', 0);
    const draw = s.events!.find((e) => e.e === 'draw')!;
    expect(describeEvent(s, draw, NAMES, () => false)!.text).toBe('Ana roba 1 carta.');
    expect(describeEvent(s, draw, NAMES, (p) => p === 0)!.text).toBe('Ana roba Toledo Steelmaster.');
  });

  it('del Ojeador rival solo se ve la carta descartada', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster', 'royal-interpreter');
    play(s, 'tagus-lookout', 0);
    keep(s, 'toledo-steelmaster');
    const scout = s.events!.find((e) => e.e === 'scout')!;
    const hidden = describeEvent(s, scout, NAMES, () => false)!.text;
    expect(hidden).toContain('una carta');
    expect(hidden).toContain('Royal Interpreter');
    expect(hidden).not.toContain('Toledo Steelmaster');
    expect(describeEvent(s, scout, NAMES, () => true)!.text).toContain('Toledo Steelmaster');
  });

  it('con el Ojeador al fondo del mazo tampoco se revela la carta devuelta', () => {
    const s = blankGame(2, withRules(OFFICIAL, { abilities: { scout: { rest: 'bottom' } } }));
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster', 'royal-interpreter');
    play(s, 'tagus-lookout', 0);
    keep(s, 'toledo-steelmaster');
    const scout = s.events!.find((e) => e.e === 'scout')!;
    const hidden = describeEvent(s, scout, NAMES, () => false)!.text;
    expect(hidden).not.toContain('Royal Interpreter');
    expect(hidden).not.toContain('Toledo Steelmaster');
  });
});

describe('texto de las habilidades', () => {
  it('muestra la regla vigente, no el texto impreso en la carta', () => {
    expect(abilityRule('messenger', OFFICIAL)).toContain('de cualquier jugador');
    expect(abilityRule('messenger', OFFICIAL)).toContain('valor 1');
    expect(abilityRule('scout', OFFICIAL)).toContain('descarta');
    expect(abilityRule('lock', OFFICIAL)).toContain('jugador anterior a ti');
  });

  it('cambia con las variantes', () => {
    const cfg = withRules(OFFICIAL, ...VARIANTS.filter((v) => ['mensajero-propio', 'ojeador-fondo', 'candado-1-turno'].includes(v.key)).map((v) => v.patch));
    expect(abilityRule('messenger', cfg)).toContain('tuya');
    expect(abilityRule('messenger', cfg)).toContain('la última carta');
    expect(abilityRule('scout', cfg)).toContain('fondo del mazo');
    expect(abilityRule('lock', cfg)).toContain('jugador siguiente');
    expect(abilityRule('lock', cfg)).toContain('menos cartas');
    expect(abilityRule('thief', cfg)).toContain('la última carta');
    expect(abilityRule('lock', cfg)).toContain('más cartas que nadie');
  });
});

describe('ajustes de partida', () => {
  const four: GameSettings = {
    ...DEFAULT_SETTINGS,
    variants: [],
    seats: ['Ana', 'Beto', 'Carla', 'Dani'].map((name, i) => ({ name, kind: i ? 'ai' : 'human', level: 'normal' })),
  };

  it('los ajustes por defecto son la versión de producción, para 2 jugadores', () => {
    expect(settingsProblems(DEFAULT_SETTINGS)).toEqual([]);
    expect(DEFAULT_SETTINGS.variants).toEqual([...PRODUCTION]);
    expect(DEFAULT_SETTINGS.deck).toEqual({});
    expect(buildConfig(DEFAULT_SETTINGS)).toEqual(configFromVariants(PRODUCTION));
    expect(DEFAULT_SETTINGS.seats.map((s) => s.kind)).toEqual(['human', 'ai']);
    // Sin variantes, la partida es la del reglamento oficial.
    expect({ ...buildConfig(four), name: OFFICIAL.name }).toEqual(OFFICIAL);
  });

  it('aplica las variantes elegidas', () => {
    const cfg = buildConfig({ ...four, variants: ['mano-5', 'cualquier-carta'] });
    expect(cfg.handSize).toBe(5);
    expect(cfg.abilities.messenger.uncoveredOnly).toBe(false);
    expect(cfg.name).toBe('mano-5+cualquier-carta');
  });

  it('el duelo por equipos solo se activa con número par de jugadores', () => {
    expect(buildConfig({ ...four, teams: true }).teams).toBe(true);
    expect(buildConfig({ ...four, seats: four.seats.slice(0, 3), teams: true }).teams).toBe(false);
  });

  it('la baraja parte de las variantes y los cambios a mano mandan sobre ellas', () => {
    expect(deckSize(four)).toBe(62);
    const production: GameSettings = { ...four, variants: [...PRODUCTION] };
    expect(deckSize(production)).toBe(72);
    expect(variantCopies(production)['toledo-cutpurse']).toBe(5);
    const edited: GameSettings = { ...production, deck: { 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2 } };
    expect(deckCopies(edited)).toMatchObject({ 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2, 'albayzin-shadow': 5 });
    expect(deckSize(edited)).toBe(72 - 2 + 1 + 2);
    expect(variantCopies(edited)['toledo-cutpurse']).toBe(5);
    const cfg = buildConfig(edited);
    expect(cfg.deck.copies).toMatchObject({ 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2 });
    expect(createGame({ numPlayers: 4, config: cfg, seed: 3 }).setup.cardType.length).toBe(73);
    expect(settingsProblems(edited)).toEqual([]);
  });

  it('avisa si la baraja no da para repartir', () => {
    const empty = Object.fromEntries(CARD_TYPES.map((t) => [t.key, 0]));
    expect(settingsProblems({ ...four, deck: empty }).some((e) => e.includes('baraja'))).toBe(true);
    expect(settingsProblems({ ...four, deck: { ...empty, cartographer: 12, 'road-alliance': 8 } })).toEqual([]);
  });

  it('detecta nombres vacíos y semillas no válidas', () => {
    expect(settingsProblems({ ...four, seed: '12a' }).length).toBe(1);
    expect(settingsProblems({ ...four, seed: '123' })).toEqual([]);
    const unnamed = { ...four, seats: four.seats.map((s, i) => (i === 1 ? { ...s, name: ' ' } : s)) };
    expect(settingsProblems(unnamed).length).toBe(1);
  });
});
