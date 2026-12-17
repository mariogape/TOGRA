/**
 * Carta tapada (prueba): jugar una carta boca abajo sin enseñarla. No activa su habilidad,
 * los rivales no saben cuál es y se descubre al resolver el desafío.
 */
import { describe, expect, it } from 'vitest';
import { makeBot } from '../src/ai/index.ts';
import { botAction } from '../src/ai/bot.ts';
import { applyAction, createGame, determinize, isLegal, legalActions, scorePile } from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/index.ts';
import { OFFICIAL, configFromVariants } from '../src/rules/config.ts';
import { blankGame, eventsOf, give, invariantErrors, pileKeys, place, play, rules, typeKey } from './helpers.ts';

const TAPADA = rules({ hidden: { enabled: true, maxPerPile: 1, protected: false } });
const PROTEGIDA = rules({ hidden: { enabled: true, maxPerPile: 1, protected: true } });

function playHidden(s: GameState, key: string, slot: number): number {
  const a = legalActions(s).find((x) => x.type === 'play' && x.hidden === true && x.slot === slot && typeKey(s, x.card) === key);
  if (!a || a.type !== 'play') throw new Error(`No se puede jugar tapada ${key} en el hueco ${slot}`);
  applyAction(s, a);
  return a.card;
}

const hiddenPlays = (s: GameState): Action[] => legalActions(s).filter((a) => a.type === 'play' && a.hidden === true);

const VALE_1 = configFromVariants(['carta-tapada-vale-1']);

describe('carta tapada que vale 1 punto (propuesta del autor)', () => {
  it('vale siempre 1 punto flexible, sea la carta que sea, y no activa su habilidad', () => {
    const s = blankGame(2, VALE_1, ['toledo']);
    give(s, 0, 'toledo-steelmaster', 'damascene-forge');
    give(s, 1, 'cartographer', 'cartographer');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    expect(s.hidden[card]).toBe(1);
    // Un 3 naranja tapado cuenta como 1 flexible: fuerza 1 + bono de todo local (+3).
    expect(scorePile(s, s.slots[0]!, 0)).toMatchObject({ base: 1, total: 4 });
    play(s, 'cartographer', 1);
    play(s, 'damascene-forge', 0);
    // 2 naranjas + 1 flexible: sigue siendo todo local.
    expect(scorePile(s, s.slots[0]!, 0)).toMatchObject({ base: 3, total: 6 });
  });

  it('sigue valiendo 1 al resolverse el desafío: no se descubre para puntuar', () => {
    const s = blankGame(2, VALE_1, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'cartographer');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'royal-interpreter');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'royal-interpreter', 1);
    const resolve = eventsOf(s, 'resolve')[0];
    const mine = resolve.scores.find((x) => x.player === 0)!;
    expect(mine.base).toBe(2 + 2 + 2 + 1); // el 3 tapado cuenta 1
    expect(resolve.faceDown).toContain(card);
    expect(s.hidden[card]).toBe(0);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('el Mensajero puede moverla aunque la carta de debajo valga más de 1', () => {
    const s = blankGame(2, VALE_1);
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-emissary');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    play(s, 'toledo-emissary', 1);
    const moves = legalActions(s).filter((a) => a.type === 'move' && a.owner === 0);
    expect(moves).toHaveLength(1);
    applyAction(s, moves[0]);
    expect(s.slots[1]!.piles[0]).toEqual([card]);
    expect(scorePile(s, s.slots[1]!, 0).base).toBe(1);
  });

  it('un Volteador puede descubrir una carta tapada: vuelve a valer lo suyo, sin aplicar su habilidad', () => {
    const cfg = configFromVariants(['carta-tapada-vale-1', 'carta-volteador']);
    const s = blankGame(2, cfg, ['toledo']);
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-trickster');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    expect(scorePile(s, s.slots[0]!, 0).base).toBe(1);
    play(s, 'toledo-trickster', 1);
    const flips = legalActions(s).filter((a) => a.type === 'flip' && a.owner === 0);
    expect(flips).toHaveLength(1);
    applyAction(s, flips[0]);
    expect(s.hidden[card]).toBe(0);
    expect(s.faceDown[card]).toBe(0);
    expect(scorePile(s, s.slots[0]!, 0).base).toBe(3);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('con la tapada que puntúa lo que vale, el Volteador no puede tocarla', () => {
    const cfg = configFromVariants(['carta-tapada', 'carta-volteador']);
    const s = blankGame(2, cfg, ['toledo']);
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-trickster');
    playHidden(s, 'toledo-steelmaster', 0);
    play(s, 'toledo-trickster', 1);
    expect(legalActions(s).filter((a) => a.type === 'flip' && a.owner === 0)).toHaveLength(0);
  });

  it('la variante original no cambia: la carta tapada puntúa lo que vale', () => {
    const s = blankGame(2, TAPADA, ['toledo']);
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'cartographer');
    playHidden(s, 'toledo-steelmaster', 0);
    expect(scorePile(s, s.slots[0]!, 0).base).toBe(3);
  });
});

describe('carta tapada (prueba)', () => {
  it('sin la variante no existe', () => {
    const s = blankGame(2);
    give(s, 0, 'damascene-forge');
    expect(hiddenPlays(s)).toHaveLength(0);
    expect(OFFICIAL.hidden.enabled).toBe(false);
    expect(configFromVariants(['carta-tapada']).hidden.enabled).toBe(true);
  });

  it('se puede jugar cualquier carta tapada, en cualquier territorio abierto', () => {
    const s = blankGame(2, TAPADA);
    give(s, 0, 'damascene-forge', 'toledo-cutpurse');
    const open = s.slots.length;
    expect(hiddenPlays(s)).toHaveLength(2 * open);
    const card = playHidden(s, 'damascene-forge', 0);
    expect(s.hidden[card]).toBe(1);
    expect(pileKeys(s, 0, 0)).toEqual(['damascene-forge']);
    expect(eventsOf(s, 'play')[0].hidden).toBe(true);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('no activa la habilidad de la carta', () => {
    const s = blankGame(2, TAPADA);
    place(s, 0, 1, 'damascene-forge');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    playHidden(s, 'toledo-cutpurse', 0);
    // El Ladrón tapado no roba: no hay decisión pendiente y el turno pasa.
    expect(s.pending).toBeNull();
    expect(s.current).toBe(1);
    expect(pileKeys(s, 0, 1)).toEqual(['damascene-forge']);
    expect(eventsOf(s, 'steal')).toHaveLength(0);
  });

  it('solo una carta tapada por jugador y territorio', () => {
    const s = blankGame(2, TAPADA);
    give(s, 0, 'damascene-forge', 'silk-guild');
    give(s, 1, 'cartographer');
    playHidden(s, 'damascene-forge', 0);
    play(s, 'cartographer', 1);
    const again = hiddenPlays(s);
    expect(again.some((a) => a.type === 'play' && a.slot === 0)).toBe(false);
    expect(again.some((a) => a.type === 'play' && a.slot === 1)).toBe(true);
  });

  it('un Candado tapado se puede jugar donde vas por delante (nadie puede comprobarlo)', () => {
    const s = blankGame(2, TAPADA);
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    place(s, 0, 1, 'cartographer');
    give(s, 0, 'alcazar-sentinel');
    const plays = legalActions(s).filter((a) => a.type === 'play' && a.slot === 0);
    expect(plays.some((a) => a.type === 'play' && !a.hidden)).toBe(false);
    expect(plays.some((a) => a.type === 'play' && a.hidden === true)).toBe(true);
    playHidden(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(-1);
  });

  it('cuenta como carta: la cuarta proclama el desafío y puntúa con normalidad al resolverse', () => {
    const s = blankGame(2, TAPADA, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'cartographer');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'royal-interpreter');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    expect(s.slots[0]!.challenge).toBe(0);
    expect(scorePile(s, s.slots[0]!, 0).base).toBe(2 + 2 + 2 + 3);
    play(s, 'royal-interpreter', 1);
    // Al volver el turno al iniciador se resuelve: gana y la carta deja de estar tapada.
    expect(s.conquered[0]).toHaveLength(1);
    expect(s.hidden[card]).toBe(0);
    const resolve = eventsOf(s, 'resolve')[0];
    expect(resolve.piles[0]).toContain(card);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('el Ladrón puede llevársela a ciegas; si está protegida, no', () => {
    const open = blankGame(2, TAPADA);
    give(open, 0, 'toledo-steelmaster');
    give(open, 1, 'toledo-cutpurse');
    const card = playHidden(open, 'toledo-steelmaster', 0);
    play(open, 'toledo-cutpurse', 1);
    const steals = legalActions(open).filter((a) => a.type === 'steal' && a.owner === 0);
    expect(steals).toHaveLength(1);
    applyAction(open, steals[0]);
    expect(open.discard).toContain(card);
    expect(open.hidden[card]).toBe(0);

    const shut = blankGame(2, PROTEGIDA);
    give(shut, 0, 'toledo-steelmaster');
    give(shut, 1, 'toledo-cutpurse');
    playHidden(shut, 'toledo-steelmaster', 0);
    play(shut, 'toledo-cutpurse', 1);
    // El único objetivo posible es el propio Ladrón.
    expect(legalActions(shut).filter((a) => a.type === 'steal' && a.owner === 0)).toHaveLength(0);
  });

  it('el Mensajero puede mover una carta tapada sin mirar su valor, y sigue tapada', () => {
    const s = blankGame(2, TAPADA);
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-emissary');
    const card = playHidden(s, 'toledo-steelmaster', 0);
    play(s, 'toledo-emissary', 1);
    const moves = legalActions(s).filter((a) => a.type === 'move' && a.owner === 0);
    expect(moves).toHaveLength(1); // valor 3: boca arriba no se podría mover
    applyAction(s, moves[0]);
    expect(s.slots[1]!.piles[0]).toEqual([card]);
    expect(s.hidden[card]).toBe(1);
  });

  it('los rivales no saben qué carta es: cada mundo posible pone una distinta', () => {
    const s = createGame({ numPlayers: 3, config: TAPADA, seed: 21, firstPlayer: 0, record: false });
    const a = legalActions(s).find((x) => x.type === 'play' && x.hidden === true)!;
    applyAction(s, a);
    const card = a.type === 'play' ? a.card : -1;
    const slot = a.type === 'play' ? a.slot : -1;
    const seenByRival = new Set<number>();
    const seenByOwner = new Set<number>();
    for (let k = 0; k < 60; k++) {
      const rival = determinize(s, 1, { rng: 1000 + k });
      const mine = determinize(s, 0, { rng: 1000 + k });
      const rc = rival.slots[slot]!.piles[0][0];
      seenByRival.add(rival.setup.cardType[rc]);
      expect(rival.hidden[rc]).toBe(1);
      expect(invariantErrors(rival)).toEqual([]);
      seenByOwner.add(mine.slots[slot]!.piles[0][0]);
    }
    expect(seenByRival.size).toBeGreaterThan(3);
    expect([...seenByOwner]).toEqual([card]); // su dueño sí la conoce
  });

  it('la IA juega partidas completas con cartas tapadas sin hacer jugadas ilegales', () => {
    for (const spec of ['greedy', 'ismcts:40']) {
      const s = createGame({ numPlayers: 3, config: TAPADA, seed: 5, firstPlayer: 0, record: true });
      const bot = makeBot(spec);
      const rng = { rng: 99 };
      let steps = 0;
      while (s.phase !== 'over' && steps++ < 3000) {
        const action = botAction(bot, s, rng);
        expect(isLegal(s, action)).toBe(true);
        applyAction(s, action);
      }
      expect(s.phase).toBe('over');
      expect(invariantErrors(s)).toEqual([]);
      if (spec === 'greedy') continue;
      // Con la búsqueda, alguna carta se juega tapada.
      expect(eventsOf(s, 'play').some((e) => e.hidden)).toBe(true);
    }
  });
});
