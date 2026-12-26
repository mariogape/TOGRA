/**
 * El juego en inglés: que no falte ninguna traducción, que las cartas de la aplicación y las de la imprenta digan
 * lo mismo y que con la interfaz en inglés no quede texto en español.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DIFFICULTY, makeBot, playOut } from '../src/ai/index.ts';
import { ABILITY_LABEL_EN, CARD_NAME_EN, TERRITORY_EN } from '../src/cards/catalog.en.ts';
import { ABILITY_LABEL, CARD_TYPES, TERRITORIES, type Ability } from '../src/cards/catalog.ts';
import { applyAction, createGame, legalActions, makeRng, rngInt, toMove } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';
import type { Refusal, RoomSeat, RoomView } from '../src/net/protocol.ts';
import type { RoomSession } from '../src/net/session.ts';
import {
  AUTHOR_GAME,
  FINALS,
  OFFICIAL,
  PRODUCTION,
  PRODUCTION_OPEN,
  PROPOSAL,
  PROPOSAL_BLUFF,
  VARIANTS,
  VARIANT_GROUPS,
  configFromVariants,
  validateConfig,
} from '../src/rules/config.ts';
import { RULES_LABEL_EN, VARIANT_EN } from '../src/rules/variants.en.ts';
import { count, listAnd, ordinal, setLang, tr } from '../src/ui/i18n.ts';
import { cardSrc, difficultyText, seatName } from '../src/ui/labels.ts';
import { CardDetail, DiscardModal, GameOverModal, GameRules, ResolutionModal, RulesModal, TerritoryDetail } from '../src/ui/Modals.tsx';
import { PlayersBar, Prompt, TerritoryColumn } from '../src/ui/GameScreen.tsx';
import { JoinScreen, RoomScreen, unsupportedText } from '../src/ui/Online.tsx';
import { LeaveModal, RoomModal } from '../src/ui/RoomParts.tsx';
import { SetupScreen } from '../src/ui/SetupScreen.tsx';
import { DEFAULT_SETTINGS, settingsProblems } from '../src/ui/settings.ts';
import { pileTargets } from '../src/ui/targets.ts';
import { abilityRule, challengeStatus, describeEvent, exportLog, rulesSummary, variantList } from '../src/ui/text.ts';
import { buildTimeline } from '../src/ui/timeline.ts';
import type { GameController, RoomControls } from '../src/ui/useGame.ts';
import { roomTrouble } from '../src/ui/useRoomGame.ts';

const NAMES = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve'];
const nothing = (): void => {};

interface Design {
  key: string;
  name: string;
  text?: string;
  blurb?: string;
  en: { name: string; text?: string; blurb?: string };
}
const design = JSON.parse(readFileSync('imprenta/diseno.json', 'utf8')) as { mano: Design[]; territorios: Design[] };

/** Nombres propios de cartas y lugares, que llevan tildes y artículos también en inglés. */
const PROPER = [...Object.values(CARD_NAME_EN), ...Object.values(TERRITORY_EN).flatMap((t) => [t.name, t.blurb]), 'Español', 'Trujamán'].sort((a, b) => b.length - a.length);
const SPANISH =
  /[áéíóúñü¿¡«»]|\b(el|la|los|las|del|un|una|unos|unas|que|con|sin|por|para|como|si|cuando|donde|cada|carta|cartas|puntos?|jugador|jugadores|turnos?|territorios?|pila|pilas|mazo|mano|desafío|gana|ganan|partida|reglas?|bono|fuerza|rival|rivales|versión|producción|robas?|juega|también|entre|más|menos)\b/i;

/** Lo que se lee en un HTML: el texto y los atributos que lee una persona o un lector de pantalla. */
function readable(html: string): string {
  const attrs = [...html.matchAll(/ (?:title|aria-label|alt|placeholder|data-tip)="([^"]*)"/g)].map((m) => m[1]);
  return [...attrs, html.replace(/<[^>]*>/g, ' ')].join(' \n ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

function expectEnglish(text: string, where: string): void {
  let rest = text;
  for (const name of PROPER) rest = rest.split(name).join(' ');
  const hit = SPANISH.exec(rest);
  expect(hit && `${where}: …${rest.slice(Math.max(0, hit.index - 60), hit.index + 60)}…`).toBeNull();
}

const expectEnglishView = (el: ReactElement, where: string): void => expectEnglish(readable(renderToStaticMarkup(el)), where);

/** Una partida entera de IA, con el historial grabado. */
function finished(players: number, seed: number, variants: readonly string[]): GameState {
  const s = createGame({ numPlayers: players, seed, config: configFromVariants(variants), record: true });
  playOut(s, Array.from({ length: players }, () => makeBot(seed % 2 ? 'greedy' : 'random')), makeRng(seed));
  return s;
}

/** La partida vista por quien decide: todas las sillas son humanas, así que salen todos los avisos y opciones. */
function controller(s: GameState): GameController {
  const n = s.setup.numPlayers;
  return {
    state: s,
    settings: { ...DEFAULT_SETTINGS, seats: NAMES.slice(0, n).map((name) => ({ name, kind: 'human', level: 'normal' })) },
    names: NAMES.slice(0, n),
    seed: 1,
    viewer: toMove(s),
    canSee: (p) => p === toMove(s),
    resolution: null,
    handoff: false,
    thinking: false,
    options: s.phase === 'over' ? [] : legalActions(s),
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

/** Los avisos de la franja en un momento de la partida: sin carta elegida, con una elegida y con esa carta tapada. */
function prompts(game: GameController): string[] {
  const play = game.options.find((a) => a.type === 'play');
  const cases: [number | null, boolean][] = play?.type === 'play' ? [[null, false], [play.card, false], [play.card, true]] : [[null, false]];
  return cases.map(([selected, tapada]) => renderToStaticMarkup(createElement(Prompt, { game, selected, onCancel: nothing, tapada, onTapada: nothing } as never)));
}

describe('traducciones completas', () => {
  it('cada carta, territorio y habilidad tiene nombre en inglés', () => {
    for (const t of CARD_TYPES) expect(CARD_NAME_EN[t.key], t.key).toBeTruthy();
    for (const t of TERRITORIES) expect(TERRITORY_EN[t.key]?.name && TERRITORY_EN[t.key]?.blurb, t.key).toBeTruthy();
    for (const a of Object.keys(ABILITY_LABEL) as Ability[]) expect(ABILITY_LABEL_EN[a], a).toBeTruthy();
    // Y no sobra ninguno.
    expect(Object.keys(CARD_NAME_EN).filter((k) => !CARD_TYPES.some((t) => t.key === k))).toEqual([]);
    expect(Object.keys(TERRITORY_EN).filter((k) => !TERRITORIES.some((t) => t.key === k))).toEqual([]);
  });

  it('los nombres son los de las cartas impresas, en los dos idiomas', () => {
    for (const d of design.mano) {
      const t = CARD_TYPES.find((c) => c.key === d.key);
      expect(t?.name, d.key).toBe(d.name);
      expect(CARD_NAME_EN[d.key], d.key).toBe(d.en.name);
      expect(!!d.en.text, `${d.key}: texto`).toBe(!!d.text);
    }
    for (const d of design.territorios) {
      const t = TERRITORIES.find((c) => c.key === d.key);
      expect([t?.name, t?.blurb], d.key).toEqual([d.name, d.blurb]);
      expect(TERRITORY_EN[d.key], d.key).toEqual({ name: d.en.name, blurb: d.en.blurb });
    }
  });

  it('cada variante, grupo, opción y juego completo tiene su texto en inglés', () => {
    for (const v of VARIANTS) {
      expect(VARIANT_EN[v.key]?.label && VARIANT_EN[v.key]?.description, v.key).toBeTruthy();
      expectEnglish(`${VARIANT_EN[v.key].label}. ${VARIANT_EN[v.key].description}`, v.key);
    }
    expect(Object.keys(VARIANT_EN).filter((k) => !VARIANTS.some((v) => v.key === k))).toEqual([]);
    const labels = [...VARIANT_GROUPS.map((g) => g.label), ...PRODUCTION_OPEN.map((o) => o.label), ...FINALS.flatMap((f) => [f.label, f.summary])];
    for (const l of labels) expect(RULES_LABEL_EN[l], l).toBeTruthy();
    for (const l of Object.values(RULES_LABEL_EN)) expectEnglish(l, l);
  });

  it('cada carta y territorio con texto tiene su imagen en inglés', () => {
    for (const c of [...CARD_TYPES.filter((t) => !t.experimental), ...TERRITORIES]) {
      expect(existsSync(`public/cards/${c.key}.webp`), c.key).toBe(true);
      expect(existsSync(`public/cards/en/${c.key}.webp`), `en/${c.key}`).toBe(true);
    }
  });
});

describe('interfaz en inglés', () => {
  beforeEach(() => setLang('en'));
  afterEach(() => setLang('es'));

  it('elige el texto, los plurales y las listas del idioma en curso', () => {
    expect(tr('sí', 'yes')).toBe('yes');
    expect(count(1, ['carta', 'cartas'], ['card', 'cards'])).toBe('1 card');
    expect(listAnd(['Ann', 'Ben', 'Cat'])).toBe('Ann, Ben and Cat');
    expect([1, 2, 3, 4, 11, 21].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '21st']);
    expect(seatName('Jugador')).toBe('Player');
    expect(seatName('Jimena')).toBe('Jimena');
    expect(cardSrc('cartographer')).toContain('cards/en/cartographer.webp');
    expect(cardSrc('back')).toContain('cards/back.webp');
    setLang('es');
    expect([tr('sí', 'yes'), ordinal(2), seatName('Player')]).toEqual(['sí', '2.º', 'Jugador']);
    expect(cardSrc('cartographer')).toContain('cards/cartographer.webp');
  });

  it('el historial y su descarga no dejan texto en español', () => {
    const sets = [PRODUCTION, [], PROPOSAL, PROPOSAL_BLUFF, AUTHOR_GAME, ...FINALS.map((f) => f.variants)];
    sets.forEach((variants, k) => {
      for (let seed = 1; seed <= 6; seed++) {
        const players = 2 + ((seed + k) % 4);
        const s = finished(players, seed, variants);
        for (const ev of s.events!) {
          const line = describeEvent(s, ev, NAMES, () => false);
          if (line) expectEnglish(line.text, `${ev.e} (${k}, ${seed})`);
        }
        for (const row of buildTimeline(s, NAMES, () => true)) {
          for (const c of row.chips) if (c.kind === 'text') expectEnglish(c.text, 'historial');
        }
        expectEnglish(exportLog(s, NAMES), `descarga (${k}, ${seed})`);
      }
    });
  });

  it('las reglas de cualquier variante se explican en inglés', () => {
    for (const v of [undefined, ...VARIANTS]) {
      for (const base of [[], PRODUCTION]) {
        const config = configFromVariants(v ? [...base, v.key] : base);
        const where = v?.key ?? 'base';
        for (const a of Object.keys(ABILITY_LABEL) as Ability[]) expectEnglish(abilityRule(a, config), `${where}, ${a}`);
        expectEnglishView(createElement(GameRules, { config, numPlayers: 3 }), where);
        expectEnglish(`${rulesSummary(config)} ${variantList(config)}`, where);
      }
    }
  });

  it('las ventanas y la pantalla de inicio están en inglés', () => {
    const config = configFromVariants(PRODUCTION);
    // El nombre de fábrica cambia con el idioma al abrirse la pantalla; aquí se da ya cambiado.
    const initial = { ...DEFAULT_SETTINGS, seats: DEFAULT_SETTINGS.seats.map((x) => ({ ...x, name: seatName(x.name) })) };
    expectEnglishView(createElement(SetupScreen, { initial, onStart: nothing }), 'inicio');
    expectEnglishView(createElement(RulesModal, { config, numPlayers: 3, onClose: nothing }), 'reglamento');
    for (let type = 0; type < CARD_TYPES.length; type++) expectEnglishView(createElement(CardDetail, { type, config }), CARD_TYPES[type].key);
    for (let territory = 0; territory < TERRITORIES.length; territory++) expectEnglishView(createElement(TerritoryDetail, { territory }), TERRITORIES[territory].key);
    for (const level of Object.keys(DIFFICULTY)) expectEnglish(Object.values(difficultyText(level)).join('. '), level);

    const s = finished(3, 5, PRODUCTION);
    expectEnglishView(createElement(DiscardModal, { state: s, onClose: nothing }), 'descartes');
    expectEnglishView(createElement(GameOverModal, { state: s, names: NAMES, onAgain: nothing, onSetup: nothing, onExport: nothing, onReview: nothing }), 'final');
    const resolved = s.events!.filter((e) => e.e === 'resolve' || e.e === 'failed');
    expect(resolved.length).toBeGreaterThan(2);
    for (const ev of resolved) expectEnglishView(createElement(ResolutionModal, { state: s, ev, names: NAMES, onContinue: nothing }), 'resolución');
  });

  it('la mesa y la franja de avisos están en inglés en cualquier momento de la partida', () => {
    const asked = new Set<string>();
    const choices = ['desafio-opcional', 'habilidades-opcionales', 'respuesta-dos-cartas'];
    [PRODUCTION, [], PROPOSAL, PROPOSAL_BLUFF, AUTHOR_GAME, choices].forEach((variants, k) => {
      for (let seed = 1; seed <= 3; seed++) {
        const s = createGame({ numPlayers: 1 + seed, seed: seed + k, config: configFromVariants(variants), record: true });
        const rng = makeRng(seed);
        for (let step = 0; s.phase !== 'over' && step < 160; step++) {
          const game = controller(s);
          const where = `${k}, ${seed}, ${step}`;
          asked.add(s.pending?.kind ?? 'turno');
          for (const html of prompts(game)) expectEnglish(readable(html), `franja (${where})`);
          if (step % 8 === 0) {
            expectEnglishView(createElement(PlayersBar, { game }), `jugadores (${where})`);
            s.slots.forEach((slot, slotIdx) => {
              if (!slot) return;
              const props = { game, slot, slotIdx, order: s.hands.map((_, p) => p), legal: false, legalLabel: '', targets: pileTargets(s, game.options), recent: new Set<number>(), onPlay: nothing, onFocus: nothing };
              expectEnglishView(createElement(TerritoryColumn, props), `territorio (${where})`);
            });
          }
          applyAction(s, game.options[rngInt(rng, game.options.length)]);
        }
      }
    });
    // Han salido todas las preguntas que hace el juego.
    for (const kind of ['turno', 'messenger', 'thief', 'flip', 'exile', 'relocate', 'scout', 'useAbility', 'declare', 'extraPlay']) expect([...asked]).toContain(kind);
  });

  it('las pantallas de las partidas en línea están en inglés', () => {
    vi.stubGlobal('location', { hostname: 'example.org', origin: 'https://example.org', pathname: '/TOGRA/', hash: '', search: '' });
    const config = configFromVariants(PRODUCTION);
    const seats: RoomSeat[] = [
      { name: 'Ann', kind: 'human', level: 'normal', auto: false },
      { name: 'Ben', kind: 'human', level: 'normal', auto: false },
      { name: 'Cat', kind: 'ai', level: 'facil', auto: false },
      { name: '', kind: 'open', level: 'normal', auto: false },
    ];
    /** Una sala de mentira: solo lo que miran las pantallas. */
    const session = (kind: 'host' | 'guest', view: RoomView | null, room: object = {}, connected = true): RoomSession =>
      ({
        kind,
        code: 'KXMRTP',
        room: { seats, view, status: 'in', why: null, vacant: [], unanswered: false, hostOnline: true, sending: null, ...room },
        subscribe: () => nothing,
        version: () => 1,
        view: () => view,
        online: () => [true, false, true, false],
        connected: () => connected,
        act: nothing,
        leave: nothing,
      }) as unknown as RoomSession;
    const shown = (s: RoomSession, where: string): string => {
      const el = createElement(RoomScreen, { session: s, settings: DEFAULT_SETTINGS, onExit: nothing });
      expectEnglishView(el, where);
      return readable(renderToStaticMarkup(el));
    };

    // Preparación y entrada.
    const initial = { ...DEFAULT_SETTINGS, online: true, seats: seats.slice(0, 3).map((x) => ({ name: x.name, kind: x.kind === 'ai' ? ('ai' as const) : ('human' as const), level: x.level })) };
    for (const busy of [false, true]) {
      expectEnglishView(createElement(SetupScreen, { initial, onStart: nothing, onJoin: nothing, busy, left: { code: 'KXMRTP', resume: nothing, forget: nothing } }), 'crear la sala');
      expectEnglishView(createElement(JoinScreen, { code: '', busy, onJoin: nothing, onBack: nothing }), 'entrar');
    }
    expectEnglish(unsupportedText(), 'navegador antiguo');

    // Sala de espera, de quien la crea y de quien entra.
    const lobby: RoomView = { code: 'KXMRTP', rev: 1, seat: 0, seats, rules: config, game: null };
    expect(shown(session('host', lobby), 'sala del anfitrión')).toContain('One player is missing');
    expect(shown(session('guest', { ...lobby, seat: 1 }), 'sala del invitado')).toContain('You are in');

    // Sin entrar todavía, con cada motivo, y la sala cerrada.
    const waiting: [object, boolean, string][] = [
      [{ status: 'joining' }, true, 'Joining the room'],
      [{ status: 'joining', unanswered: true }, true, 'Nobody is answering'],
      [{ status: 'joining', unanswered: true }, false, 'Could not connect'],
      ...(['full', 'version', 'started'] as Refusal[]).map((why): [object, boolean, string] => [{ status: 'refused', why }, true, 'Room']),
      [{ status: 'refused', why: 'started', vacant: [{ seat: 1, name: 'Ben' }] }, true, 'Ben’s'],
      [{ status: 'closed' }, true, 'has been closed'],
      [{ status: 'closed', why: 'kicked' }, true, 'have left'],
    ];
    for (const [room, connected, expected] of waiting) expect(shown(session('guest', null, room, connected), JSON.stringify(room))).toContain(expected);

    // Avisos de conexión.
    const view = { ...lobby, seat: 1 };
    expect(roomTrouble(session('guest', view), 'Ann')).toBeNull();
    for (const s of [session('guest', view, { hostOnline: false }), session('host', lobby, {}, false)]) expectEnglish(roomTrouble(s, 'Ann')!, 'conexión');

    // La mesa y sus ventanas.
    const s = createGame({ numPlayers: 3, seed: 4, config, record: true });
    const table = { state: s, id: 1, step: 0, options: [] };
    const playing = seats.slice(0, 3);
    for (const auto of [false, true]) {
      const game: RoomView = { ...lobby, seats: playing.map((x, i) => (i === 1 ? { ...x, auto } : x)), game: table };
      expect(shown(session('host', game), 'mesa del anfitrión')).toContain('Room');
      expect(shown(session('guest', { ...game, seat: 2 }, { hostOnline: false }), 'mesa del invitado')).toContain('not responding');
    }
    const room: RoomControls = { code: 'KXMRTP', isHost: true, hostName: 'Ann', online: [true, false, true], auto: [false, false, true], sending: false, trouble: null, setAuto: nothing, toLobby: nothing };
    for (const isHost of [true, false]) {
      const r = { ...room, isHost };
      const game = { ...controller(s), room: r };
      expectEnglishView(createElement(RoomModal, { game, room: r, onClose: nothing }), 'ventana de la sala');
      expectEnglishView(createElement(LeaveModal, { room: r, onStay: nothing, onLeave: nothing }), 'salir de la sala');
      const over = finished(3, 5, PRODUCTION);
      expectEnglishView(createElement(GameOverModal, { state: over, names: NAMES, room: r, onAgain: nothing, onSetup: nothing, onExport: nothing, onReview: nothing }), 'final en línea');
    }
    vi.unstubAllGlobals();
  });

  it('la franja de avisos es corta en los dos idiomas', () => {
    for (const lang of ['es', 'en'] as const) {
      setLang(lang);
      for (let seed = 1; seed <= 6; seed++) {
        const s = createGame({ numPlayers: 2 + (seed % 4), seed, config: configFromVariants(PRODUCTION), record: true });
        const rng = makeRng(seed);
        for (let step = 0; s.phase !== 'over' && step < 200; step++) {
          const game = controller(s);
          for (const html of prompts(game)) expect(/<p>(.*?)(<span|<\/p>)/s.exec(html)![1].length, html).toBeLessThanOrEqual(95);
          applyAction(s, game.options[rngInt(rng, game.options.length)]);
        }
      }
    }
  });

  it('los avisos de estado y los problemas de ajustes están en inglés', () => {
    const s = createGame({ numPlayers: 3, seed: 3, config: configFromVariants(PRODUCTION), record: true });
    let seen = 0;
    for (let k = 0; s.phase !== 'over' && k < 400; k++) {
      const options = legalActions(s);
      applyAction(s, options[(k * 7) % options.length]);
      for (const slot of s.slots) {
        if (!slot || slot.challenge < 0) continue;
        expectEnglish(challengeStatus(s, slot, NAMES), 'desafío');
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(0);

    const empty = { ...DEFAULT_SETTINGS, seed: 'abc', deck: Object.fromEntries(CARD_TYPES.map((t) => [t.key, 0])), seats: DEFAULT_SETTINGS.seats.map((x) => ({ ...x, name: ' ' })) };
    const problems = settingsProblems(empty);
    expect(problems.length).toBeGreaterThan(2);
    for (const p of problems) expectEnglish(p, 'ajustes');
    for (const p of validateConfig({ ...OFFICIAL, handSize: 0, cardsPerTerritory: 0 }, 9, tr)) expectEnglish(p, 'configuración');
  });
});
