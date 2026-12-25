/**
 * Lógica de la interfaz que no depende del navegador: textos del historial (con la información
 * oculta respetada), reglas mostradas y ajustes de partida.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { makeBot, playOut } from '../src/ai/index.ts';
import { applyAction, createGame, determinize, legalActions, makeRng, toMove } from '../src/engine/index.ts';
import type { GameEvent, GameState } from '../src/engine/index.ts';
import { CARD_TYPES, TERRITORIES } from '../src/cards/catalog.ts';
import { OFFICIAL, PRODUCTION, VARIANTS, configFromVariants, isProduction, withRules, type RuleConfig } from '../src/rules/config.ts';
import { PlayersBar, Prompt, TerritoryColumn } from '../src/ui/GameScreen.tsx';
import { GameOverModal, GameRules, RulesModal } from '../src/ui/Modals.tsx';
import { DEFAULT_SETTINGS, buildConfig, deckCopies, deckSize, settingsProblems, upgradeProduction, variantCopies, type GameSettings } from '../src/ui/settings.ts';
import { abilityRule, cardKnown, describeEvent, exportLog, territoryName } from '../src/ui/text.ts';
import type { GameController } from '../src/ui/useGame.ts';
import { blankGame, eventsOf, give, keep, play, stackDeck } from './helpers.ts';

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
        expect(log).toMatch(/ganan? la partida|Empate entre/);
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
    expect(describeEvent(s, draw, NAMES, (p) => p === 0)!.text).toBe('Ana roba Espadero de Toledo.');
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
    expect(hidden).toContain('Trujamán del Rey');
    expect(hidden).not.toContain('Espadero de Toledo');
    expect(describeEvent(s, scout, NAMES, () => true)!.text).toContain('Espadero de Toledo');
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
    expect(hidden).not.toContain('Trujamán del Rey');
    expect(hidden).not.toContain('Espadero de Toledo');
  });
});

describe('texto de las habilidades', () => {
  it('muestra la regla vigente, no el texto impreso en la carta', () => {
    expect(abilityRule('messenger', OFFICIAL)).toContain('de cualquier jugador');
    expect(abilityRule('messenger', OFFICIAL)).toContain('valor 1');
    expect(abilityRule('scout', OFFICIAL)).toContain('descarta');
    expect(abilityRule('lock', OFFICIAL)).toContain('hasta tu siguiente turno');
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

  it('los ajustes guardados con la versión de producción anterior al 17-12-2026 se ponen al día', () => {
    const added = ['tapadas-sin-mirar', 'candado-4-inmediato', 'desafio-forzado-ronda', 'territorios-dobles'];
    const before = PRODUCTION.filter((k) => !added.includes(k));
    expect(isProduction(before)).toBe(false);
    const saved = JSON.stringify({ ...DEFAULT_SETTINGS, variants: [...before, 'mano-5'], pace: 300 });
    const upgraded = JSON.parse(upgradeProduction(saved)!) as GameSettings;
    expect(isProduction(upgraded.variants)).toBe(true);
    expect(upgraded.variants.slice().sort()).toEqual([...PRODUCTION, 'mano-5'].sort());
    expect(upgraded.pace).toBe(300);
    // El orden de las variantes no importa: las reglas son las de la versión de producción.
    expect({ ...buildConfig({ ...upgraded, variants: upgraded.variants.filter((k) => k !== 'mano-5') }), name: '' }).toEqual({ ...configFromVariants(PRODUCTION), name: '' });
    // Lo mismo con los ajustes guardados antes de la corrección del Candado: solo les falta esa regla.
    const beforeLock = PRODUCTION.filter((k) => k !== 'candado-no-delante');
    expect(isProduction(beforeLock)).toBe(false);
    const upgradedLock = JSON.parse(upgradeProduction(JSON.stringify({ ...DEFAULT_SETTINGS, variants: beforeLock }))!) as GameSettings;
    expect(upgradedLock.variants.slice().sort()).toEqual([...PRODUCTION].sort());
    expect(buildConfig(upgradedLock).abilities.lock.behindVs).toBe('notAhead');
    // Cualquier otra combinación guardada se deja como estaba.
    const other = JSON.stringify({ ...DEFAULT_SETTINGS, variants: ['mano-5', 'desafio-5'] });
    expect(upgradeProduction(other)).toBe(other);
    expect(upgradeProduction(null)).toBeNull();
    expect(upgradeProduction('{')).toBeNull();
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
    expect(deckSize(production)).toBe(68);
    expect(variantCopies(production)['toledo-cutpurse']).toBe(5);
    const edited: GameSettings = { ...production, deck: { 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2 } };
    expect(deckCopies(edited)).toMatchObject({ 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2, 'albayzin-shadow': 5 });
    expect(deckSize(edited)).toBe(68 - 2 + 1 + 2);
    expect(variantCopies(edited)['toledo-cutpurse']).toBe(5);
    const cfg = buildConfig(edited);
    expect(cfg.deck.copies).toMatchObject({ 'toledo-cutpurse': 3, 'toledo-steelmaster': 2, 'toledo-herald': 2 });
    expect(createGame({ numPlayers: 4, config: cfg, seed: 3 }).setup.cardType.length).toBe(69);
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

/** Controlador de partida de mentira para pintar piezas de la mesa: `viewer` es el humano que mira (-1, espectador). */
function controller(s: GameState, viewer: number): GameController {
  const n = s.setup.numPlayers;
  const nothing = (): void => {};
  return {
    state: s,
    settings: { ...DEFAULT_SETTINGS, seats: NAMES.slice(0, n).map((name, i) => ({ name, kind: i === viewer ? 'human' : 'ai', level: 'normal' })) },
    names: NAMES.slice(0, n),
    seed: 1,
    viewer,
    // Como en la partida real: el espectador y el final de la partida lo enseñan todo; un humano, solo lo suyo.
    canSee: (p) => viewer < 0 || s.phase === 'over' || p === viewer,
    resolution: null,
    handoff: false,
    thinking: false,
    options: toMove(s) === viewer ? legalActions(s) : [],
    decider: toMove(s),
    paused: false,
    error: null,
    act: nothing,
    dismissResolution: nothing,
    confirmHandoff: nothing,
    setPaused: nothing,
    restart: nothing,
  };
}

/** HTML de la columna de un territorio tal como la ve `viewer`. */
function column(s: GameState, viewer: number, slotIdx = 0): string {
  return renderToStaticMarkup(
    createElement(TerritoryColumn, {
      game: controller(s, viewer),
      slot: s.slots[slotIdx]!,
      slotIdx,
      order: s.hands.map((_, p) => p),
      legal: false,
      legalLabel: '',
      targets: { byCard: new Map(), byKind: new Map() },
      recent: new Set<number>(),
      onPlay: () => {},
      onFocus: () => {},
    }),
  );
}

describe('cartas tapadas: nadie las mira (versión de producción, 17-12-2026)', () => {
  const production = configFromVariants(PRODUCTION);
  /** La versión de producción de antes: la dueña de una carta tapada podía mirarla. */
  const peeking = configFromVariants(PRODUCTION.filter((k) => k !== 'tapadas-sin-mirar'));
  const OWNER = 0;
  const RIVAL = 1;
  const SPECTATOR = -1;

  /** Ana (J0) juega un Cartógrafo tapado en el hueco 0; después le toca a Beto. */
  function table(config: RuleConfig, rivalCards: string[] = ['royal-interpreter']): { s: GameState; card: number } {
    const s = blankGame(2, config, ['toledo', 'toledo']);
    const [card] = give(s, 0, 'cartographer');
    give(s, 1, ...rivalCards);
    stackDeck(s, 'capitulations'); // lo que roba Ana: que no sea otro Cartógrafo
    applyAction(s, { type: 'play', card, slot: 0, hidden: true });
    return { s, card };
  }

  it('la variante está en la versión de producción y solo cambia lo que enseña la interfaz', () => {
    expect(PRODUCTION).toContain('tapadas-sin-mirar');
    expect(production.hidden).toMatchObject({ enabled: true, ownerCanLook: false });
    expect(OFFICIAL.hidden.ownerCanLook).toBe(true);
    // El motor y la IA no cambian: quien la jugó sigue sabiendo cuál es en sus mundos posibles.
    const { s, card } = table(production);
    for (let k = 0; k < 20; k++) expect(determinize(s, OWNER, { rng: 500 + k }).slots[0]!.piles[OWNER]).toEqual([card]);
  });

  it('la mesa enseña el reverso también a su dueña: ni imagen ni nombre', () => {
    const { s, card } = table(production);
    for (const viewer of [OWNER, RIVAL, SPECTATOR]) {
      expect(cardKnown(s, card, OWNER, controller(s, viewer).canSee)).toBe(false);
      const html = column(s, viewer);
      expect(html).toContain('Tapada');
      expect(html).toContain('Carta boca abajo');
      expect(html).not.toContain('Cartógrafo');
    }
    // Antes de la decisión, su dueña (y el espectador) la veían; el rival, nunca.
    const before = table(peeking);
    expect(cardKnown(before.s, before.card, OWNER, controller(before.s, OWNER).canSee)).toBe(true);
    expect(column(before.s, OWNER)).toContain('Cartógrafo');
    expect(column(before.s, SPECTATOR)).toContain('Cartógrafo');
    expect(column(before.s, RIVAL)).not.toContain('Cartógrafo');
  });

  it('el historial tampoco dice cuál es: ni a su dueña ni al guardarlo', () => {
    const { s } = table(production);
    const played = eventsOf(s, 'play')[0];
    const where = territoryName(s.slots[0]!.territory);
    expect(describeEvent(s, played, NAMES, (p) => p === OWNER)!.text).toBe(`Ana juega una carta tapada en ${where}.`);
    expect(exportLog(s, NAMES)).not.toContain('Cartógrafo');
    const before = table(peeking).s;
    expect(describeEvent(before, eventsOf(before, 'play')[0], NAMES, (p) => p === OWNER)!.text).toBe(`Ana juega una carta tapada (Cartógrafo) en ${where}.`);
    expect(describeEvent(before, eventsOf(before, 'play')[0], NAMES, () => false)!.text).not.toContain('Cartógrafo');
  });

  it('si un Alguacil la destierra sigue tapada: ni el aviso a su dueña ni el historial la nombran', () => {
    const { s, card } = table(production, ['alhambra-bailiff']);
    play(s, 'alhambra-bailiff', 1);
    applyAction(s, legalActions(s).find((a) => a.type === 'exile' && a.card === card)!);
    // Decide Ana adónde la lleva.
    expect(toMove(s)).toBe(OWNER);
    const prompt = renderToStaticMarkup(createElement(Prompt, { game: controller(s, OWNER), selected: null, onCancel: () => {}, tapada: false, onTapada: null }));
    expect(prompt).toContain('Beto destierra tu carta tapada');
    expect(prompt).not.toContain('Cartógrafo');
    applyAction(s, { type: 'relocate', to: 1 });
    expect(s.hidden[card]).toBe(1);
    for (const canSee of [() => true, () => false]) {
      const line = describeEvent(s, eventsOf(s, 'exile')[0], NAMES, canSee)!.text;
      expect(line).toContain('Beto destierra una carta tapada de Ana');
      expect(line).not.toContain('Cartógrafo');
    }
    expect(column(s, OWNER, 1)).not.toContain('Cartógrafo');
  });

  it('cuando sale de la mesa ya es pública y el historial dice cuál era', () => {
    const { s, card } = table(production, ['toledo-cutpurse']);
    play(s, 'toledo-cutpurse', 1);
    applyAction(s, legalActions(s).find((a) => a.type === 'steal' && a.card === card)!);
    expect(s.discard).toContain(card);
    expect(cardKnown(s, card, OWNER, () => false)).toBe(true);
    expect(describeEvent(s, eventsOf(s, 'play')[0], NAMES, () => false)!.text).toContain('(Cartógrafo)');
  });
});

describe('territorios dobles y canje con carta en la interfaz', () => {
  const production = configFromVariants(PRODUCTION);

  it('el marcador enseña la carta de territorio que el jugador cogió al canjear', () => {
    const s = blankGame(2, production, ['toledo', 'toledo']);
    give(s, 0, 'cartographer');
    give(s, 1, 'cartographer');
    s.points[0] = 20;
    const top = s.territoryDeck[s.territoryDeck.length - 1];
    applyAction(s, { type: 'exchange' });
    const html = renderToStaticMarkup(createElement(PlayersBar, { game: controller(s, 0) }));
    expect(html).toContain(`${TERRITORIES[top].name} (canjeado por 20 puntos)`);
    // Si el mazo estaba agotado no hay carta que enseñar: se ve la ficha del canje.
    const empty = blankGame(2, production, ['toledo', 'toledo']);
    give(empty, 0, 'cartographer');
    give(empty, 1, 'cartographer');
    empty.points[0] = 20;
    empty.territoryDeck.length = 0;
    applyAction(empty, { type: 'exchange' });
    expect(renderToStaticMarkup(createElement(PlayersBar, { game: controller(empty, 0) }))).toContain('Territorio canjeado por 20 puntos');
  });

  it('la pantalla final enseña dos cartas del mismo territorio y las canjeadas', () => {
    const s = blankGame(2, production, ['toledo', 'toledo']);
    const twin = s.slots[0]!.territory;
    s.conquered[0].push(twin, twin);
    s.exchangeCards[0].push(s.slots[1]!.territory);
    s.exchanged[0] = 1;
    s.phase = 'over';
    s.winners = [0];
    s.reason = 'conquest';
    const nothing = (): void => {};
    const html = renderToStaticMarkup(createElement(GameOverModal, { state: s, names: NAMES.slice(0, 2), onAgain: nothing, onSetup: nothing, onExport: nothing, onReview: nothing }));
    expect(html.split(`title="${TERRITORIES[twin].name}"`)).toHaveLength(3);
    expect(html).toContain(`${TERRITORIES[s.slots[1]!.territory].name} (canjeado)`);
    expect(html).toContain('3 territorios');
  });

  it('la ventana de reglas explica las decisiones del 17-12-2026', () => {
    const html = renderToStaticMarkup(createElement(GameRules, { config: production, numPlayers: 3 }));
    expect(html).toContain('Al canjear coges la carta de arriba del mazo de territorios');
    expect(html).toContain('El mazo de territorios lleva 2 cartas de cada territorio');
    expect(html).toContain('su Alguacil');
    expect(html).toContain('se resuelve justo antes de su siguiente turno, no del tuyo');
    expect(html).toContain('los rivales tienen su turno con el territorio bloqueado');
    for (const label of ['Cartas tapadas: nadie las mira', '20 cartas de territorio y canje con carta', 'Desafío forzado: una ronda desde quien lo provoca', 'Candado 4.ª: desafío blindado']) {
      expect(html).toContain(label);
    }
    // El reglamento oficial sigue diciendo lo de siempre.
    const official = renderToStaticMarkup(createElement(GameRules, { config: OFFICIAL, numPlayers: 3 }));
    expect(official).toContain('el desafío es tuyo y se resuelve antes de tu siguiente turno');
    expect(official).not.toContain('mazo de territorios');
  });

  it('la ventana de reglas abre el reglamento maquetado si la partida lo sigue; si no, las reglas de la partida', () => {
    const open = (config: RuleConfig): string => renderToStaticMarkup(createElement(RulesModal, { config, numPlayers: 3, onClose: () => {} }));
    expect(open(production)).toContain('/reglas/es/01.webp');
    expect(open(production)).toContain('TOGRA-reglamento-pantalla.pdf');
    expect(open(production)).not.toContain('cambia reglas del reglamento');
    expect(open(OFFICIAL)).toContain('cambia reglas del reglamento');
    expect(open(OFFICIAL)).toContain('Tu turno');
    expect(open(OFFICIAL)).not.toContain('/reglas/es/01.webp');
  });
});
