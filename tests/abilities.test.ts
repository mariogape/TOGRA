import { describe, expect, it } from 'vitest';
import { applyAction, legalActions } from '../src/engine/index.ts';
import { OFFICIAL, configFromVariants } from '../src/rules/config.ts';
import {
  blankGame,
  canPlay,
  eventsOf,
  give,
  handKeys,
  invariantErrors,
  keep,
  move,
  pileKeys,
  place,
  play,
  rules,
  stackDeck,
  steal,
  typeKey,
} from './helpers.ts';

describe('Candado: mecánica del bloqueo (sin la condición de inferioridad)', () => {
  const LIBRE = rules({ abilities: { lock: { onlyWhenBehind: false } } });

  it('bloquea el territorio hasta el final del turno del jugador anterior a quien lo jugó', () => {
    const s = blankGame(3, LIBRE);
    give(s, 0, 'alcazar-sentinel', 'damascene-forge');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(0);
    expect(s.slots[0]!.lockUntil).toBe(2);
    expect(eventsOf(s, 'lock')).toMatchObject([{ player: 0, slot: 0, until: 2 }]);

    expect(canPlay(s, 'cartographer', 0)).toBe(false); // J1 no puede
    play(s, 'cartographer', 1);
    expect(s.slots[0]!.lockOwner).toBe(0); // sigue bloqueado tras el turno de J1
    expect(canPlay(s, 'cartographer', 0)).toBe(false); // J2 tampoco
    play(s, 'cartographer', 1);

    // Termina el turno de J2 (el jugador a la derecha de J0): se desbloquea.
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(eventsOf(s, 'unlock').length).toBe(1);
    expect(s.current).toBe(0);
    expect(canPlay(s, 'damascene-forge', 0)).toBe(true);
  });

  it('con 2 jugadores dura exactamente el turno del rival', () => {
    const s = blankGame(2, LIBRE);
    give(s, 0, 'alhambra-gatekeeper', 'damascene-forge');
    give(s, 1, 'cartographer', 'cartographer');
    play(s, 'alhambra-gatekeeper', 1);
    expect(canPlay(s, 'cartographer', 1)).toBe(false);
    play(s, 'cartographer', 0);
    expect(s.slots[1]!.lockOwner).toBe(-1);
    expect(canPlay(s, 'damascene-forge', 1)).toBe(true);
  });

  it('el Ladrón no puede descartar cartas de un territorio bloqueado', () => {
    const s = blankGame(2, LIBRE);
    place(s, 0, 0, 'damascene-forge');
    place(s, 2, 0, 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'alcazar-sentinel', 0);
    play(s, 'toledo-cutpurse', 1);
    const targets = legalActions(s);
    expect(targets.every((a) => a.type === 'steal' && a.slot !== 0)).toBe(true);
    expect(targets.some((a) => a.type === 'steal' && a.slot === 2)).toBe(true);
  });

  it('el Mensajero no puede sacar cartas de un territorio bloqueado', () => {
    const s = blankGame(2, LIBRE);
    place(s, 0, 0, 'royal-interpreter');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'sacromonte-guide');
    play(s, 'alcazar-sentinel', 0);
    play(s, 'sacromonte-guide', 1);
    // Sin objetivo legal: la habilidad no tiene efecto y el turno sigue.
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ player: 1, ability: 'messenger' }]);
    expect(pileKeys(s, 0, 0)).toEqual(['royal-interpreter', 'alcazar-sentinel']);
    expect(s.current).toBe(0);
  });

  it('jugado como 4.ª carta bloquea y el desafío se proclama al terminar el bloqueo', () => {
    const s = blankGame(2, LIBRE, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'cartographer', 'cartographer');
    const territory = s.slots[0]!.territory;
    play(s, 'alcazar-sentinel', 0);
    // Un territorio bloqueado no admite desafío.
    expect(s.slots[0]!.piles[0].length).toBe(4);
    expect(s.slots[0]!.lockOwner).toBe(0);
    expect(s.slots[0]!.challenge).toBe(-1);
    expect(eventsOf(s, 'challenge').length).toBe(0);

    play(s, 'cartographer', 1); // J1 no puede jugar en el territorio bloqueado
    // Termina el bloqueo: desafío automático de J0, que todavía no se resuelve.
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 0, slot: 0, by: 'lockExpiry' }]);
    expect(s.current).toBe(0);
    expect(s.conquered[0].length).toBe(0);

    play(s, 'royal-interpreter', 1);
    expect(canPlay(s, 'cartographer', 0)).toBe(true); // ahora J1 tiene su turno de respuesta
    play(s, 'cartographer', 2);
    expect(s.conquered[0]).toEqual([territory]);
  });

  it('con 3 jugadores, tras el bloqueo cada rival tiene exactamente un turno de respuesta', () => {
    const s = blankGame(3, LIBRE);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'road-alliance', 'road-alliance');
    give(s, 2, 'capitulations', 'capitulations');
    play(s, 'alcazar-sentinel', 0); // turno 0: bloqueado hasta el final del turno de J2
    play(s, 'road-alliance', 1); // turno 1
    play(s, 'capitulations', 1); // turno 2: al terminar expira el bloqueo
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'royal-interpreter', 2); // turno 3 (J0): el desafío sigue abierto
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'road-alliance', 0); // turno 4: J1 responde en el territorio
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'capitulations', 0); // turno 5: J2 responde
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 6, initiator: 0 }]);
  });

  it('dos Candados seguidos no dejan el territorio sin salida', () => {
    const s = blankGame(2, LIBRE);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 1, 'tagus-lookout', 'mirador-lookout', 'royal-interpreter');
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'cartographer', 'alhambra-gatekeeper');
    play(s, 'alcazar-sentinel', 0); // J0: 4 cartas y bloqueo
    play(s, 'cartographer', 1);
    expect(s.slots[0]!.challenge).toBe(0); // desafío de J0 al expirar
    play(s, 'royal-interpreter', 1);
    play(s, 'alhambra-gatekeeper', 0); // J1 responde con su 4.ª carta, también un Candado
    // El desafío de J0 se resuelve con normalidad, con 4 cartas por bando: el territorio no se queda muerto.
    expect(eventsOf(s, 'resolve').length).toBe(1);
    expect(eventsOf(s, 'resolve')[0].piles.map((x) => x.length)).toEqual([4, 4]);
    expect(s.conquered[0].length + s.conquered[1].length).toBe(1);
  });

  it('jugado en un territorio en desafío impide más respuestas allí y el desafío se resuelve igual', () => {
    const s = blankGame(3, LIBRE, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance');
    give(s, 1, 'alhambra-gatekeeper');
    give(s, 2, 'warden-of-the-alhambra');
    play(s, 'road-alliance', 0); // J0 desafía
    play(s, 'alhambra-gatekeeper', 0); // J1 bloquea el territorio desafiado
    expect(s.slots[0]!.challenge).toBe(0);
    expect(canPlay(s, 'warden-of-the-alhambra', 0)).toBe(false); // J2 ya no puede responder allí
    play(s, 'warden-of-the-alhambra', 1);
    expect(eventsOf(s, 'resolve')).toMatchObject([{ slot: 0, winner: 0 }]);
    expect(s.slots[0]!.lockOwner).toBe(-1); // territorio nuevo, sin bloqueo
  });

  it('cuando expira sigue siendo una carta de 1 punto en su pila', () => {
    const s = blankGame(2, LIBRE);
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    play(s, 'cartographer', 1);
    expect(pileKeys(s, 0, 0)).toEqual(['alcazar-sentinel']);
  });
});

describe('Candado: solo bloquea en inferioridad', () => {
  it('bloquea si tienes menos cartas que el rival en ese territorio', () => {
    const s = blankGame(2);
    place(s, 0, 1, 'damascene-forge');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0); // 0 cartas contra 1
    expect(s.slots[0]!.lockOwner).toBe(0);
    expect(eventsOf(s, 'lock').length).toBe(1);
  });

  it('no bloquea en un territorio sin rivales', () => {
    const s = blankGame(2);
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ player: 0, ability: 'lock' }]);
    // La carta se queda en la mesa como carta de 1 punto.
    expect(pileKeys(s, 0, 0)).toEqual(['alcazar-sentinel']);
    expect(s.current).toBe(1);
  });

  it('no bloquea con igualdad de cartas ni con ventaja', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0); // 1 contra 1
    expect(s.slots[0]!.lockOwner).toBe(-1);

  });

  it('no se puede jugar en un territorio donde tienes más cartas que nadie', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'cartographer'); // 2 contra 1: superioridad
    place(s, 0, 1, 'silk-guild');
    place(s, 1, 0, 'road-alliance'); // solo en el territorio: también superioridad
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'cartographer');
    expect(canPlay(s, 'alcazar-sentinel', 0)).toBe(false);
    expect(canPlay(s, 'alcazar-sentinel', 1)).toBe(false);
    expect(canPlay(s, 'alcazar-sentinel', 2)).toBe(true); // territorio vacío: se puede, aunque no bloquea
    expect(canPlay(s, 'royal-interpreter', 0)).toBe(true); // las demás cartas no tienen restricción
    expect(() => applyAction(s, { type: 'play', card: s.hands[0][0], slot: 0 })).toThrow();
  });

  it('si solo tienes Candados y vas por delante en todos los territorios, pasas el turno', () => {
    const s = blankGame(2);
    for (const slot of [0, 1, 2]) place(s, slot, 0, 'road-alliance');
    s.current = 1;
    give(s, 1, 'cartographer', 'cartographer');
    give(s, 0, 'alcazar-sentinel');
    s.deck.sort((a, b) => (typeKey(s, a) === 'alhambra-gatekeeper' ? 1 : 0) - (typeKey(s, b) === 'alhambra-gatekeeper' ? 1 : 0));
    play(s, 'cartographer', 0); // ahora J0 ya no va por delante en el hueco 0
    expect(eventsOf(s, 'pass').length).toBe(0);
    expect(s.current).toBe(0);
    expect(canPlay(s, 'alcazar-sentinel', 0)).toBe(true);
    expect(canPlay(s, 'alcazar-sentinel', 1)).toBe(false);
  });

  it('variante: el Candado se puede jugar en superioridad (sin bloquear)', () => {
    const s = blankGame(2, rules({ abilities: { lock: { playableWhenAhead: true } } }));
    place(s, 0, 0, 'damascene-forge', 'cartographer');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(pileKeys(s, 0, 0)).toContain('alcazar-sentinel');
  });

  it('con varios rivales hay que tener menos cartas que cada uno', () => {
    const s = blankGame(3);
    place(s, 0, 0, 'damascene-forge');
    place(s, 0, 1, 'silk-guild', 'cartographer');
    place(s, 0, 2, 'road-alliance'); // J2 tiene las mismas que J0
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(-1);

    const t = blankGame(3);
    place(t, 0, 0, 'damascene-forge');
    place(t, 0, 1, 'silk-guild', 'cartographer');
    place(t, 0, 2, 'road-alliance', 'royal-interpreter');
    give(t, 0, 'alcazar-sentinel');
    give(t, 1, 'cartographer');
    give(t, 2, 'cartographer');
    play(t, 'alcazar-sentinel', 0); // 1 contra 2 y 2
    expect(t.slots[0]!.lockOwner).toBe(0);
  });

  it('como 4.ª carta solo puede bloquear un territorio que el rival ya ha desafiado', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 1, 'toledo-steelmaster', 'damascene-forge', 'tagus-lookout');
    s.current = 1;
    give(s, 1, 'royal-interpreter');
    give(s, 0, 'alcazar-sentinel');
    play(s, 'royal-interpreter', 0); // J1 llega a 4: desafío suyo
    expect(s.slots[0]!.challenge).toBe(1);
    play(s, 'alcazar-sentinel', 0); // J0: 3 contra 4, en inferioridad
    expect(eventsOf(s, 'lock').length).toBe(1);
    // J0 llega a 4 cartas, pero el territorio ya estaba en desafío: no hay un desafío nuevo.
    expect(eventsOf(s, 'challenge').length).toBe(1);
    expect(eventsOf(s, 'resolve')).toMatchObject([{ initiator: 1 }]);
  });

  it('variante "si vas perdiendo": bloquea cuando algún rival tiene más fuerza allí', () => {
    const cfg = rules({ abilities: { lock: { behindBy: 'strength' } } });
    const s = blankGame(2, cfg, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'mirador-lookout'); // con el Candado: 3 cartas, 2 naranjas + 1 azul = 3 + 1
    place(s, 0, 1, 'toledo-steelmaster'); // 3 + 3 = 6
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0); // más cartas que el rival, pero va perdiendo
    expect(s.slots[0]!.lockOwner).toBe(0);

    const t = blankGame(2, cfg, ['toledo']);
    place(t, 0, 0, 'toledo-steelmaster');
    place(t, 0, 1, 'mirador-lookout', 'silk-guild'); // 3 azules en Toledo: 3 + 2 = 5
    give(t, 0, 'alcazar-sentinel');
    give(t, 1, 'cartographer');
    play(t, 'alcazar-sentinel', 0); // menos cartas, pero va ganando: 4 + 3 = 7
    expect(t.slots[0]!.lockOwner).toBe(-1);
  });

  it('variante "inferioridad o igualdad": también bloquea con las mismas cartas que el rival', () => {
    const cfg = rules({ abilities: { lock: { allowTie: true } } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0); // 1 contra 1
    expect(s.slots[0]!.lockOwner).toBe(0);

    const t = blankGame(2, cfg);
    place(t, 0, 0, 'damascene-forge', 'cartographer');
    place(t, 0, 1, 'silk-guild');
    give(t, 0, 'alcazar-sentinel');
    give(t, 1, 'cartographer');
    expect(canPlay(t, 'alcazar-sentinel', 0)).toBe(false); // 2 contra 1: va por delante

    const u = blankGame(2, cfg);
    give(u, 0, 'alcazar-sentinel');
    give(u, 1, 'cartographer');
    play(u, 'alcazar-sentinel', 0); // sin rivales
    expect(u.slots[0]!.lockOwner).toBe(-1);
  });

  it('variante "menos cartas que algún rival"', () => {
    const cfg = rules({ abilities: { lock: { behindVs: 'any' } } });
    const s = blankGame(3, cfg);
    place(s, 0, 0, 'damascene-forge');
    place(s, 0, 1, 'silk-guild', 'cartographer');
    place(s, 0, 2, 'road-alliance'); // J2 tiene las mismas que J0, pero J1 tiene más
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.lockOwner).toBe(0);
  });

  it('variante estricta: la inferioridad se mide contando el propio Candado', () => {
    const cfg = rules({ abilities: { lock: { behindCount: 'after' } } });
    const s = blankGame(2, cfg);
    place(s, 0, 1, 'damascene-forge');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0); // con el Candado, 1 contra 1
    expect(s.slots[0]!.lockOwner).toBe(-1);

    const t = blankGame(2, cfg);
    place(t, 0, 1, 'damascene-forge', 'silk-guild');
    give(t, 0, 'alcazar-sentinel');
    give(t, 1, 'cartographer');
    play(t, 'alcazar-sentinel', 0); // con el Candado, 1 contra 2
    expect(t.slots[0]!.lockOwner).toBe(0);
  });
});

describe('Mensajero', () => {
  it('mueve una carta de valor 1 de otro territorio al territorio donde se jugó', () => {
    const s = blankGame(2);
    place(s, 1, 0, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    expect(s.pending).toMatchObject({ kind: 'messenger', slot: 0 });
    move(s, 'royal-interpreter', 1, 0);
    expect(pileKeys(s, 0, 0)).toEqual(['toledo-emissary', 'royal-interpreter']);
    expect(pileKeys(s, 1, 0)).toEqual([]);
    expect(eventsOf(s, 'move')).toMatchObject([{ player: 0, owner: 0, from: 1, to: 0 }]);
    expect(s.current).toBe(1);
  });

  it('no puede mover cartas de valor 2 o 3', () => {
    const s = blankGame(2);
    place(s, 1, 0, 'damascene-forge', 'toledo-steelmaster');
    place(s, 2, 1, 'cartographer');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ ability: 'messenger' }]);
    expect(s.current).toBe(1);
  });

  it('puede mover una carta de un rival, que sigue siendo de su dueño', () => {
    const s = blankGame(2);
    place(s, 1, 1, 'silk-guild', 'mirador-lookout');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    move(s, 'mirador-lookout', 1, 1);
    expect(pileKeys(s, 0, 1)).toEqual(['mirador-lookout']);
    expect(pileKeys(s, 0, 0)).toEqual(['toledo-emissary']);
    expect(pileKeys(s, 1, 1)).toEqual(['silk-guild']);
  });

  it('no puede mover una carta del mismo territorio donde se juega', () => {
    const s = blankGame(2);
    place(s, 0, 1, 'mirador-lookout');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    expect(eventsOf(s, 'noEffect').length).toBe(1);
  });

  it('respeta el máximo de 4 cartas del propietario en el destino', () => {
    const s = blankGame(3);
    place(s, 0, 1, 'damascene-forge', 'silk-guild', 'cartographer', 'road-alliance');
    place(s, 1, 1, 'mirador-lookout');
    place(s, 1, 2, 'tagus-lookout');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'toledo-emissary', 0);
    const moves = legalActions(s);
    expect(moves.some((a) => a.type === 'move' && a.owner === 1)).toBe(false);
    expect(moves.some((a) => a.type === 'move' && a.owner === 2)).toBe(true);
  });

  it('respeta el máximo de 4 jugadores en el destino', () => {
    const s = blankGame(5);
    for (const p of [1, 2, 3]) place(s, 0, p, 'damascene-forge');
    place(s, 1, 4, 'mirador-lookout');
    place(s, 1, 1, 'tagus-lookout');
    give(s, 0, 'toledo-emissary');
    for (const p of [1, 2, 3, 4]) give(s, p, 'cartographer');
    play(s, 'toledo-emissary', 0); // J0 es el 4.º participante
    const moves = legalActions(s);
    expect(moves.some((a) => a.type === 'move' && a.owner === 4)).toBe(false); // sería el 5.º
    expect(moves.some((a) => a.type === 'move' && a.owner === 1)).toBe(true); // ya participa
  });

  it('solo puede mover la última carta de cada pila', () => {
    const s = blankGame(2);
    place(s, 1, 1, 'mirador-lookout', 'silk-guild'); // la de valor 1 está tapada
    place(s, 2, 1, 'damascene-forge', 'tagus-lookout');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    const moves = legalActions(s).map((a) => (a.type === 'move' ? `${typeKey(s, a.card)}@${a.from}` : ''));
    expect(moves).toEqual(['tagus-lookout@2']);
  });

  it('variante: mueve la última carta de cualquier valor, de cualquier territorio', () => {
    const s = blankGame(3, configFromVariants(['mensajero-cualquier-valor']));
    place(s, 1, 1, 'mirador-lookout', 'toledo-steelmaster');
    place(s, 2, 2, 'silk-guild');
    place(s, 3, 1, 'cartographer');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'toledo-emissary', 0);
    const moves = legalActions(s).map((a) => (a.type === 'move' ? `${typeKey(s, a.card)}@${a.from}` : ''));
    expect(moves.sort()).toEqual(['cartographer@3', 'silk-guild@2', 'toledo-steelmaster@1']);
    move(s, 'toledo-steelmaster', 1, 1);
    expect(pileKeys(s, 0, 1)).toEqual(['toledo-steelmaster']);
    expect(pileKeys(s, 1, 1)).toEqual(['mirador-lookout']);
  });

  it('es obligatorio: si hay un movimiento legal hay que elegir uno', () => {
    const s = blankGame(2);
    place(s, 1, 1, 'mirador-lookout');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    const options = legalActions(s);
    expect(options.length).toBe(1);
    expect(options.every((a) => a.type === 'move')).toBe(true);
    expect(s.current).toBe(0);
  });

  it('mover una carta con habilidad no la vuelve a activar', () => {
    const s = blankGame(2);
    place(s, 1, 0, 'alcazar-sentinel');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    move(s, 'alcazar-sentinel', 1, 0);
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(eventsOf(s, 'lock').length).toBe(0);
  });

  it('puede sacar una carta de un territorio en desafío y cambiar el resultado', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    // J0: 1 + 1 + 1 + 1 naranjas (4 + 3 = 7). J1: Forge (2 + 3 = 5).
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'toledo-emissary');
    place(s, 0, 1, 'damascene-forge');
    give(s, 0, 'royal-interpreter');
    give(s, 1, 'sacromonte-guide');
    play(s, 'royal-interpreter', 0); // desafío de J0
    play(s, 'sacromonte-guide', 1); // J1 responde desde otro territorio
    move(s, 'royal-interpreter', 0, 0); // se lleva la última carta de J0 (sigue siendo suya, ahora en el hueco 1)
    const res = eventsOf(s, 'resolve')[0];
    // J0: 3 cartas, 3 naranjas = 3 + 3 = 6. J1: 2 + 3 = 5. Sigue ganando J0.
    expect(res.scores.find((x) => x.player === 0)!.total).toBe(6);
    expect(res.winner).toBe(0);
    expect(pileKeys(s, 1, 0)).toEqual(['royal-interpreter']);
  });
});

describe('Ladrón', () => {
  it('descarta una carta de cualquier jugador en cualquier territorio', () => {
    const s = blankGame(2);
    place(s, 1, 1, 'silk-guild', 'toledo-steelmaster');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    expect(s.pending).toMatchObject({ kind: 'thief' });
    steal(s, 'toledo-steelmaster', 1, 1);
    expect(pileKeys(s, 1, 1)).toEqual(['silk-guild']);
    expect(s.discard.map((c) => typeKey(s, c))).toEqual(['toledo-steelmaster']);
    expect(eventsOf(s, 'steal')).toMatchObject([{ player: 0, owner: 1, slot: 1 }]);
  });

  it('puede descartar cartas de cualquier valor', () => {
    const s = blankGame(2);
    place(s, 0, 1, 'mirador-lookout');
    place(s, 1, 1, 'toledo-steelmaster');
    place(s, 2, 1, 'silk-guild');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    const keys = legalActions(s).map((a) => (a.type === 'steal' ? typeKey(s, a.card) : ''));
    expect(keys).toEqual(expect.arrayContaining(['toledo-steelmaster', 'silk-guild', 'mirador-lookout']));
  });

  it('solo puede descartar la última carta de cada pila', () => {
    const s = blankGame(2);
    place(s, 1, 1, 'toledo-steelmaster', 'silk-guild', 'mirador-lookout');
    place(s, 0, 0, 'damascene-forge');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    const keys = legalActions(s).map((a) => (a.type === 'steal' ? `${typeKey(s, a.card)}@${a.slot}` : ''));
    // De la pila rival, la última (Mirador Lookout); de la propia, el Ladrón recién jugado, que tapa a Forge.
    expect(keys.sort()).toEqual(['mirador-lookout@1', 'toledo-cutpurse@0']);
  });

  it('variante del Word: puede descartar cualquier carta, también las tapadas', () => {
    const s = blankGame(2, configFromVariants(['cualquier-carta']));
    place(s, 1, 1, 'toledo-steelmaster', 'silk-guild', 'mirador-lookout');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    steal(s, 'toledo-steelmaster', 1, 1);
    expect(pileKeys(s, 1, 1)).toEqual(['silk-guild', 'mirador-lookout']);
  });

  it('puede elegir una carta propia, incluido el propio Ladrón', () => {
    const s = blankGame(2);
    place(s, 1, 0, 'damascene-forge');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    const keys = legalActions(s).map((a) => (a.type === 'steal' ? `${typeKey(s, a.card)}@${a.slot}` : ''));
    expect(keys.sort()).toEqual(['damascene-forge@1', 'toledo-cutpurse@0']);
  });

  it('si la única carta en mesa es él mismo, se descarta a sí mismo', () => {
    const s = blankGame(2);
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    expect(legalActions(s).length).toBe(1);
    steal(s, 'toledo-cutpurse', 0, 0);
    expect(pileKeys(s, 0, 0)).toEqual([]);
    expect(s.discard.length).toBe(1);
  });

  it('quitar una carta al desafiante puede hacerle perder el desafío', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-emissary', 'royal-interpreter'); // 3
    place(s, 0, 1, 'damascene-forge', 'damascene-forge'); // 4 + 3 = 7
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'toledo-steelmaster', 0); // J0: 6 + 3 = 9, desafío
    play(s, 'toledo-cutpurse', 1);
    steal(s, 'toledo-steelmaster', 0, 0); // J0 baja a 3 + 3 = 6
    expect(eventsOf(s, 'resolve')[0]).toMatchObject({ initiator: 0, winner: 1 });
  });
});

describe('Ojeador', () => {
  it('mira 2 cartas, se queda 1 y descarta la otra', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout', 'damascene-forge');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster', 'royal-interpreter', 'silk-guild');
    play(s, 'tagus-lookout', 0);
    expect(s.pending).toMatchObject({ kind: 'scout' });
    const revealed = legalActions(s).map((a) => (a.type === 'keep' ? typeKey(s, a.card) : ''));
    expect(revealed.sort()).toEqual(['royal-interpreter', 'toledo-steelmaster']);
    keep(s, 'toledo-steelmaster');
    expect(s.discard.map((c) => typeKey(s, c))).toEqual(['royal-interpreter']);
    // Mano: Forge + Steelmaster elegida + Silk Guild robada al final del turno.
    expect(handKeys(s, 0).sort()).toEqual(['damascene-forge', 'silk-guild', 'toledo-steelmaster']);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('si las dos cartas son iguales solo hay una opción', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    stackDeck(s, 'silk-guild', 'silk-guild');
    play(s, 'tagus-lookout', 0);
    expect(legalActions(s).length).toBe(1);
    keep(s, 'silk-guild');
    expect(s.discard.length).toBe(1);
  });

  it('si solo queda 1 carta en el mazo la roba y no descarta ninguna', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    s.discard = s.deck.splice(0, s.deck.length - 1);
    const last = typeKey(s, s.deck[0]);
    const discards = s.discard.length;
    play(s, 'tagus-lookout', 0);
    expect(handKeys(s, 0)).toContain(last);
    expect(eventsOf(s, 'scout')).toMatchObject([{ rest: [] }]);
    // No se descartó nada con el Ojeador; después, al robar con el mazo vacío, se rebarajan los descartes.
    expect(eventsOf(s, 'reshuffle').length).toBe(1);
    expect(s.deck.length).toBe(discards - 1);
  });

  it('con el mazo vacío se rebarajan los descartes antes de mirar', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    s.discard = s.deck;
    s.deck = [];
    play(s, 'tagus-lookout', 0);
    expect(eventsOf(s, 'reshuffle').length).toBe(1);
    expect(s.pending).toMatchObject({ kind: 'scout' });
  });

  it('sin mazo ni descartes no tiene efecto', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    s.hands[1].push(...s.deck);
    s.deck = [];
    play(s, 'tagus-lookout', 0);
    expect(eventsOf(s, 'noEffect')).toMatchObject([{ ability: 'scout' }]);
    expect(s.current).toBe(1);
  });

  it('no hay límite de mano: el Ojeador la hace crecer', () => {
    const s = blankGame(2);
    give(s, 0, 'tagus-lookout', 'mirador-lookout', 'tagus-lookout', 'damascene-forge');
    give(s, 1, 'cartographer', 'cartographer');
    play(s, 'tagus-lookout', 0);
    keep(s, typeKey(s, (s.pending as { revealed: number[] }).revealed[0]));
    expect(s.hands[0].length).toBe(5);
    play(s, 'cartographer', 1);
    play(s, 'mirador-lookout', 0);
    keep(s, typeKey(s, (s.pending as { revealed: number[] }).revealed[0]));
    expect(s.hands[0].length).toBe(6);
  });
});
