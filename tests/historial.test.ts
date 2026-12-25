/**
 * Historial en imágenes, resumen de reglas, franja de aviso y visor del reglamento.
 */
import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { makeBot, playOut } from '../src/ai/index.ts';
import { CARD_TYPES } from '../src/cards/catalog.ts';
import { applyAction, createGame, legalActions, makeRng, toMove } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import { OFFICIAL, PRODUCTION, configFromVariants } from '../src/rules/config.ts';
import { Prompt } from '../src/ui/GameScreen.tsx';
import { spread } from '../src/ui/Rulebook.tsx';
import data from '../src/ui/rulebook.json';
import { DEFAULT_SETTINGS } from '../src/ui/settings.ts';
import { describeEvent, followsRulebook, rulesSummary, variantList } from '../src/ui/text.ts';
import { buildTimeline, type Chip } from '../src/ui/timeline.ts';
import { TimelinePanel } from '../src/ui/TimelinePanel.tsx';
import type { GameController } from '../src/ui/useGame.ts';
import { blankGame, give, play, stackDeck } from './helpers.ts';

const NAMES = ['Ana', 'Beto', 'Carla', 'Dani', 'Eva'];
const production = configFromVariants(PRODUCTION);
const kinds = (chips: readonly Chip[]): string[] => chips.map((c) => c.kind);

function controller(s: GameState, viewer: number): GameController {
  const nothing = (): void => {};
  const n = s.setup.numPlayers;
  return {
    state: s,
    settings: { ...DEFAULT_SETTINGS, seats: NAMES.slice(0, n).map((name, i) => ({ name, kind: i === viewer ? 'human' : 'ai', level: 'normal' })) },
    names: NAMES.slice(0, n),
    seed: 1,
    viewer,
    canSee: (p) => p === viewer,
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

describe('historial en imágenes', () => {
  it('no pierde ningún suceso: las frases de las filas son las del historial completo, en orden', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const n = 2 + (seed % 4);
      const s = createGame({ numPlayers: n, seed, config: seed % 3 ? production : OFFICIAL, record: true });
      playOut(s, Array.from({ length: n }, () => makeBot(seed % 2 ? 'greedy' : 'random')), makeRng(seed));
      const all = s.events!.filter((e) => e.e !== 'start').map((e) => describeEvent(s, e, NAMES, () => true)!.text);
      const rows = buildTimeline(s, NAMES, () => true);
      expect(rows.flatMap((r) => r.text.split('\n'))).toEqual(all);
      // Una fila por jugada o resolución: muchas menos que frases.
      expect(rows.length).toBeLessThan(all.length / 1.5);
      for (const r of rows) expect(r.chips.length, r.text).toBeGreaterThan(0);
      for (let i = 1; i < rows.length; i++) expect(rows[i].turn).toBeGreaterThanOrEqual(rows[i - 1].turn);
    }
  });

  it('una jugada es una fila: la carta, el territorio y lo que hizo su habilidad', () => {
    const s = blankGame(2);
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    stackDeck(s, 'silk-guild', 'silk-guild');
    play(s, 'toledo-cutpurse', 0);
    applyAction(s, legalActions(s)[0]); // elige la carta que descarta: no hay otra que el propio Ladrón
    const rows = buildTimeline(s, NAMES, () => false);
    expect(rows).toHaveLength(1);
    expect(rows[0].player).toBe(0);
    expect(kinds(rows[0].chips)).toEqual(['card', 'arrow', 'territory', 'ability', 'card']);
    expect(rows[0].chips[4]).toMatchObject({ state: 'gone', owner: 0 });
  });

  it('una carta tapada no se revela a quien no la conoce, ni en el dibujo ni en el texto', () => {
    const s = blankGame(2, production, ['toledo', 'granada']);
    const [card] = give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'cartographer');
    stackDeck(s, 'silk-guild', 'silk-guild');
    applyAction(s, { type: 'play', card, slot: 0, hidden: true });
    const chip = buildTimeline(s, NAMES, () => false)[0].chips[0];
    expect(chip).toMatchObject({ kind: 'card', type: null, state: 'hidden' });
    const html = renderToStaticMarkup(createElement(TimelinePanel, { game: controller(s, 1), onDownload: () => {} }));
    expect(html).not.toContain('Espadero');
    expect(html).not.toContain('toledo-steelmaster');
    expect(html).not.toContain(`card:${s.setup.cardType[card]}`);
    // Al acabar la partida ya se sabe cuál era.
    s.phase = 'over';
    expect(buildTimeline(s, NAMES, () => false)[0].chips[0]).toMatchObject({ type: CARD_TYPES.findIndex((t) => t.key === 'toledo-steelmaster') });
  });

  it('la última jugada va arriba y se puede descargar el historial entero', () => {
    const s = createGame({ numPlayers: 3, seed: 4, config: production, record: true });
    for (let i = 0; i < 6; i++) applyAction(s, legalActions(s)[0]);
    const html = renderToStaticMarkup(createElement(TimelinePanel, { game: controller(s, 0), onDownload: () => {} }));
    const turns = [...html.matchAll(/move-turn" aria-hidden="true">(\d*)</g)].map((m) => Number(m[1])).filter(Boolean);
    expect(turns).toEqual([...turns].sort((a, b) => b - a));
    expect(html).toContain('Descargar');
  });
});

describe('avisos de una línea', () => {
  it('el pie resume las reglas: la versión de producción se nombra, sin listar sus variantes', () => {
    expect(rulesSummary(production)).toBe('Versión de producción');
    expect(followsRulebook(production)).toBe(true);
    const five = configFromVariants([...PRODUCTION, 'mano-5']);
    expect(rulesSummary(five)).toContain('Versión de producción');
    expect(rulesSummary(five)).toContain('5');
    expect(followsRulebook(five)).toBe(false);
    expect(followsRulebook(OFFICIAL)).toBe(false);
    for (const config of [production, five, OFFICIAL]) expect(rulesSummary(config).length).toBeLessThan(70);
    // La lista completa sigue a mano (sale al pasar el cursor).
    expect(variantList(production).length).toBeGreaterThan(200);
  });

  it('la franja solo dice qué hay que hacer: no repite la última jugada', () => {
    const s = createGame({ numPlayers: 2, seed: 4, config: production, record: true, firstPlayer: 1 });
    applyAction(s, legalActions(s)[0]);
    const game = controller(s, 0);
    const html = renderToStaticMarkup(createElement(Prompt, { game, selected: null, onCancel: () => {}, tapada: false, onTapada: () => {} } as never));
    expect(html).toContain('Elige una carta de tu mano.');
    expect(html).not.toContain('Beto');
  });
});

describe('visor del reglamento', () => {
  it('se abre como un cuadernillo: portada sola, dobles páginas y contraportada sola', () => {
    expect([1, 2, 3, 4, 31, 32].map((p) => spread(p, 32, true))).toEqual([[1], [2, 3], [2, 3], [4, 5], [30, 31], [32]]);
    expect([1, 2, 32].map((p) => spread(p, 32, false))).toEqual([[1], [2], [32]]);
  });

  it('las dos ediciones llevan las mismas páginas, con sus imágenes, su índice y sus enlaces', () => {
    const { es, en } = data;
    expect(en.pages).toBe(es.pages);
    expect(en.index.map((i) => i.page)).toEqual(es.index.map((i) => i.page));
    // Las mismas referencias en cada página. En el glosario, que va por orden alfabético, cambian de sitio.
    const glossary = es.index.find((i) => i.title === 'Glosario')!.page;
    const refs = (links: typeof es.links, sorted: boolean): string[] => {
      const list = links.filter((l) => (l.page >= glossary && l.page < es.pages) === sorted).map((l) => (sorted ? `${l.to}` : `${l.page} → ${l.to}`));
      return sorted ? list.sort() : list;
    };
    expect(refs(en.links, false)).toEqual(refs(es.links, false));
    expect(refs(en.links, true)).toEqual(refs(es.links, true));
    for (const [lang, book] of Object.entries(data)) {
      for (let p = 1; p <= book.pages; p++) expect(existsSync(`public/reglas/${lang}/${String(p).padStart(2, '0')}.webp`), `${lang} ${p}`).toBe(true);
      expect(book.links.length).toBeGreaterThan(book.index.length);
      for (const l of book.links) {
        expect(l.to).toBeGreaterThan(1);
        expect(l.to).toBeLessThanOrEqual(book.pages);
        const [x, y, w, h] = l.box;
        expect(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1, JSON.stringify(l)).toBe(true);
      }
    }
    for (const pdf of ['TOGRA-reglamento-pantalla', 'TOGRA-rulebook-screen']) expect(existsSync(`imprenta/reglamento/pdf/${pdf}.pdf`), pdf).toBe(true);
  });
});
