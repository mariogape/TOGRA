import { describe, expect, it } from 'vitest';
import { TERRITORIES } from '../src/cards/catalog.ts';
import { applyAction, createGame, legalActions, outcome, rewards } from '../src/engine/index.ts';
import { OFFICIAL } from '../src/rules/config.ts';
import { blankGame, canPlay, eventsOf, give, handKeys, invariantErrors, move, pileKeys, place, play, rules, steal } from './helpers.ts';

describe('preparación', () => {
  it.each([
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
  ])('con %i jugadores hay %i territorios en mesa', (players, territories) => {
    const s = createGame({ numPlayers: players, seed: 1 });
    expect(s.slots.length).toBe(territories);
    expect(s.slots.every((sl) => sl !== null)).toBe(true);
    expect(s.territoryDeck.length).toBe(10 - territories);
  });

  it('reparte 4 cartas a cada jugador y deja el resto como mazo', () => {
    const s = createGame({ numPlayers: 4, seed: 3 });
    for (const hand of s.hands) expect(hand.length).toBe(4);
    expect(s.deck.length).toBe(62 - 16);
    expect(s.discard.length).toBe(0);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('respeta el jugador inicial indicado y, si no, lo elige al azar según la semilla', () => {
    expect(createGame({ numPlayers: 3, seed: 5, firstPlayer: 2 }).current).toBe(2);
    const firsts = new Set<number>();
    for (let seed = 0; seed < 40; seed++) firsts.add(createGame({ numPlayers: 3, seed }).current);
    expect(firsts.size).toBe(3);
  });

  it('la misma semilla produce la misma partida', () => {
    const a = createGame({ numPlayers: 3, seed: 99 });
    const b = createGame({ numPlayers: 3, seed: 99 });
    expect(a.hands).toEqual(b.hands);
    expect(a.deck).toEqual(b.deck);
    expect(a.slots).toEqual(b.slots);
  });

  it('rechaza configuraciones imposibles', () => {
    expect(() => createGame({ numPlayers: 6 })).toThrow();
    expect(() => createGame({ numPlayers: 3, config: rules({ teams: true }) })).toThrow();
  });
});

describe('turno', () => {
  it('jugar una carta la pasa de la mano al territorio, roba 1 y pasa el turno', () => {
    const s = blankGame(2);
    give(s, 0, 'damascene-forge', 'silk-guild');
    give(s, 1, 'cartographer');
    const deckBefore = s.deck.length;
    play(s, 'damascene-forge', 1);
    expect(pileKeys(s, 1, 0)).toEqual(['damascene-forge']);
    expect(s.hands[0].length).toBe(2); // 2 - 1 jugada + 1 robada
    expect(s.deck.length).toBe(deckBefore - 1);
    expect(s.current).toBe(1);
    expect(s.turn).toBe(1);
  });

  it('las cartas solo cuentan para quien las jugó', () => {
    const s = blankGame(2);
    give(s, 0, 'damascene-forge');
    give(s, 1, 'silk-guild');
    play(s, 'damascene-forge', 0);
    play(s, 'silk-guild', 0);
    expect(pileKeys(s, 0, 0)).toEqual(['damascene-forge']);
    expect(pileKeys(s, 0, 1)).toEqual(['silk-guild']);
  });

  it('no se puede tener más de 4 cartas propias en un territorio', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer', 'road-alliance');
    give(s, 0, 'royal-interpreter');
    expect(canPlay(s, 'royal-interpreter', 0)).toBe(false);
    expect(canPlay(s, 'royal-interpreter', 1)).toBe(true);
  });

  it('en un territorio participan como máximo 4 jugadores', () => {
    const s = blankGame(5);
    for (const p of [1, 2, 3, 4]) place(s, 0, p, 'royal-interpreter');
    give(s, 0, 'damascene-forge');
    expect(canPlay(s, 'damascene-forge', 0)).toBe(false);
    expect(canPlay(s, 'damascene-forge', 1)).toBe(true);
    // Quien ya participa sí puede seguir jugando allí.
    s.current = 1;
    give(s, 1, 'silk-guild');
    expect(canPlay(s, 'silk-guild', 0)).toBe(true);
  });

  it('sin jugada legal el jugador pasa y roba', () => {
    const s = blankGame(2);
    for (const slot of [0, 1, 2]) place(s, slot, 0, 'tagus-lookout', 'mirador-lookout', 'toledo-cutpurse', 'albayzin-shadow');
    s.current = 1;
    give(s, 1, 'cartographer', 'cartographer');
    give(s, 0, 'damascene-forge');
    play(s, 'cartographer', 0);
    // J0 tiene 4 cartas en los tres territorios: pasa, roba y vuelve el turno a J1.
    expect(eventsOf(s, 'pass').map((e) => e.player)).toEqual([0]);
    expect(s.hands[0].length).toBe(2);
    expect(s.current).toBe(1);
  });

  it('al agotarse el mazo se barajan los descartes para formar uno nuevo', () => {
    const s = blankGame(2);
    give(s, 0, 'damascene-forge');
    give(s, 1, 'cartographer');
    s.discard = s.deck;
    s.deck = [];
    const total = s.discard.length;
    play(s, 'damascene-forge', 0);
    expect(eventsOf(s, 'reshuffle').length).toBe(1);
    expect(s.reshuffles).toBe(1);
    expect(s.discard.length).toBe(0);
    expect(s.deck.length).toBe(total - 1);
    expect(s.hands[0].length).toBe(1);
  });

  it('variante sin rebarajar: con el mazo vacío no se roba', () => {
    const s = blankGame(2, rules({ deck: { reshuffleDiscard: false } }));
    give(s, 0, 'damascene-forge', 'silk-guild');
    give(s, 1, 'cartographer');
    s.discard = s.deck;
    s.deck = [];
    play(s, 'damascene-forge', 0);
    expect(s.hands[0].length).toBe(1);
    expect(eventsOf(s, 'reshuffle').length).toBe(0);
  });

  it('si nadie puede jugar ni robar, la partida acaba por mayoría de territorios (aquí, empate)', () => {
    const s = blankGame(2, rules({ deck: { reshuffleDiscard: false } }));
    give(s, 0, 'damascene-forge');
    s.discard = s.deck;
    s.deck = [];
    play(s, 'damascene-forge', 0);
    expect(s.phase).toBe('over');
    expect(s.reason).toBe('stalemate');
    expect(outcome(s).draw).toBe(true);
    expect(rewards(s)).toEqual([0.5, 0.5]);
  });

  it('en un bloqueo total gana quien tenga más territorios', () => {
    const s = blankGame(2, rules({ deck: { reshuffleDiscard: false } }));
    s.conquered[1].push(s.territoryDeck.pop()!);
    give(s, 0, 'damascene-forge');
    s.discard = s.deck;
    s.deck = [];
    play(s, 'damascene-forge', 0);
    expect(s.phase).toBe('over');
    expect(outcome(s)).toMatchObject({ winners: [1], draw: false, reason: 'stalemate' });
  });
});

describe('desafío', () => {
  it('se proclama automáticamente al jugar la 4.ª carta en un territorio', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    expect(s.slots[0]!.challenge).toBe(0);
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 0, slot: 0, by: 'play', actor: 0 }]);
  });

  it('con 3 cartas no hay desafío', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    expect(s.slots[0]!.challenge).toBe(-1);
  });

  it('un territorio en desafío no admite otro desafío', () => {
    const s = blankGame(3);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 1, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'road-alliance');
    give(s, 2, 'royal-interpreter');
    play(s, 'road-alliance', 0);
    play(s, 'road-alliance', 0); // J1 también llega a 4 en el mismo territorio
    expect(s.slots[0]!.challenge).toBe(0);
    expect(eventsOf(s, 'challenge').length).toBe(1);
  });

  it('cada rival tiene exactamente 1 turno y se resuelve justo antes del siguiente turno del iniciador', () => {
    const s = blankGame(3);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'silk-guild');
    give(s, 2, 'cartographer');
    const territory = s.slots[0]!.territory;

    play(s, 'road-alliance', 0); // turno 0: desafío
    expect(s.current).toBe(1);
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'silk-guild', 1); // turno 1
    expect(s.slots[0]!.challenge).toBe(0);
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'cartographer', 2); // turno 2

    // Empieza el turno 3 (J0): el desafío ya está resuelto y J0 aún no ha jugado.
    expect(s.current).toBe(0);
    expect(s.turn).toBe(3);
    expect(s.phase).toBe('play');
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 3, slot: 0, initiator: 0, winner: 0 }]);
    expect(s.conquered[0]).toEqual([territory]);
  });

  it('un rival puede responder en el territorio desafiado y ganarlo', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'mirador-lookout');
    place(s, 0, 1, 'toledo-steelmaster', 'toledo-steelmaster', 'damascene-forge');
    give(s, 0, 'royal-interpreter');
    give(s, 1, 'damascene-forge');
    play(s, 'royal-interpreter', 0); // J0: 4 cartas (4 + 5 de equilibrio = 9), desafío
    play(s, 'damascene-forge', 0); // J1 responde y llega a 4: 10 + 3 = 13
    expect(eventsOf(s, 'resolve')[0].winner).toBe(1);
    expect(s.conquered[1].length).toBe(1);
    expect(s.conquered[0].length).toBe(0);
  });

  it('se puede ganar un desafío con menos de 4 cartas', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'mirador-lookout');
    place(s, 0, 1, 'toledo-steelmaster');
    give(s, 0, 'silk-guild');
    give(s, 1, 'damascene-forge');
    play(s, 'silk-guild', 0); // J0: 4 cartas, 2 naranjas + 3 azules en Toledo = 5, sin bono
    play(s, 'damascene-forge', 0); // J1: 2 cartas, 5 + 3 = 8
    const res = eventsOf(s, 'resolve')[0];
    expect(res.winner).toBe(1);
    expect(res.scores.find((x) => x.player === 1)!.cards).toBe(2);
  });

  it('el desafío pertenece al territorio: se resuelve aunque el iniciador pierda cartas', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'royal-interpreter');
    give(s, 0, 'toledo-steelmaster');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'toledo-steelmaster', 0);
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'toledo-cutpurse', 1);
    steal(s, 'toledo-steelmaster', 0, 0);
    const res = eventsOf(s, 'resolve')[0];
    expect(res.initiator).toBe(0);
    expect(res.scores.find((x) => x.player === 0)!.cards).toBe(3);
    expect(res.winner).toBe(0); // sigue ganando con 3 cartas
  });

  it('conquista: el ganador se queda el territorio, se descartan todas las cartas y se repone', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    place(s, 0, 1, 'silk-guild');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    const territory = s.slots[0]!.territory;
    const nextTerritory = s.territoryDeck[s.territoryDeck.length - 1];
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    expect(s.conquered[0]).toEqual([territory]);
    expect(s.discard.length).toBe(5); // 4 de J0 + 1 de J1
    expect(s.slots[0]!.territory).toBe(nextTerritory);
    expect(s.slots[0]!.piles.every((p) => p.length === 0)).toBe(true);
    expect(s.slots[0]!.challenge).toBe(-1);
    expect(s.slots.length).toBe(3);
    expect(eventsOf(s, 'refill')).toMatchObject([{ slot: 0, territory: nextTerritory }]);
    expect(invariantErrors(s)).toEqual([]);
  });

  it('puede haber desafíos simultáneos en territorios distintos; cada uno se resuelve antes del turno de su iniciador', () => {
    const s = blankGame(3);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 1, 1, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'road-alliance', 'royal-interpreter');
    give(s, 2, 'royal-interpreter', 'royal-interpreter');
    play(s, 'road-alliance', 0); // J0 desafía el hueco 0
    play(s, 'road-alliance', 1); // J1 desafía el hueco 1
    expect(s.slots[0]!.challenge).toBe(0);
    expect(s.slots[1]!.challenge).toBe(1);
    play(s, 'royal-interpreter', 2); // J2
    // Turno de J0: su desafío está resuelto, el de J1 sigue abierto.
    expect(s.current).toBe(0);
    expect(s.conquered[0].length).toBe(1);
    expect(s.slots[1]!.challenge).toBe(1);
    expect(s.conquered[1].length).toBe(0);
    play(s, 'royal-interpreter', 2);
    // Turno de J1: ahora se resuelve el suyo.
    expect(s.current).toBe(1);
    expect(s.conquered[1].length).toBe(1);
  });

  it('un Mensajero como 3.ª carta que trae una carta propia de valor 1 proclama el desafío', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild');
    place(s, 1, 0, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    move(s, 'royal-interpreter', 1, 0);
    expect(s.slots[0]!.piles[0].length).toBe(4);
    expect(s.slots[0]!.challenge).toBe(0);
  });

  it('un Ladrón como 4.ª carta que se descarta a sí mismo no proclama desafío', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    steal(s, 'toledo-cutpurse', 0, 0);
    expect(s.slots[0]!.piles[0].length).toBe(3);
    expect(s.slots[0]!.challenge).toBe(-1);
  });

  it('si no quedan territorios para reponer, el hueco queda vacío y no admite cartas', () => {
    const s = blankGame(2, rules({ territoriesToWin: 9 }), ['toledo']);
    s.territoryDeck.length = 0;
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    expect(s.slots[0]).toBeNull();
    expect(canPlay(s, 'royal-interpreter', 0)).toBe(false);
    expect(canPlay(s, 'royal-interpreter', 2)).toBe(true);
  });
});

describe('desafío forzado por un Mensajero rival', () => {
  it('quien queda con 4 cartas es el iniciador y se resuelve antes de su siguiente turno', () => {
    const s = blankGame(2, OFFICIAL, ['toledo', 'granada']);
    place(s, 0, 1, 'silk-guild', 'mirador-lookout', 'albayzin-shadow'); // J1 débil en Toledo
    place(s, 1, 1, 'royal-interpreter');
    place(s, 0, 0, 'toledo-steelmaster', 'damascene-forge');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    const territory = s.slots[0]!.territory;

    play(s, 'toledo-emissary', 0);
    move(s, 'royal-interpreter', 1, 1); // la carta de J1 llega al hueco 0: J1 tiene 4

    const ch = eventsOf(s, 'challenge');
    expect(ch).toMatchObject([{ initiator: 1, slot: 0, by: 'move', actor: 0 }]);
    // Con 2 jugadores se resuelve de inmediato, al empezar el turno de J1.
    expect(eventsOf(s, 'resolve')).toMatchObject([{ initiator: 1, winner: 0 }]);
    expect(s.conquered[0]).toEqual([territory]);
    expect(s.current).toBe(1);
  });

  it('con 3 jugadores los rivales intermedios aún tienen su turno', () => {
    const s = blankGame(3);
    place(s, 0, 2, 'silk-guild', 'mirador-lookout', 'albayzin-shadow');
    place(s, 1, 2, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'toledo-emissary', 0);
    move(s, 'royal-interpreter', 1, 2);
    expect(s.slots[0]!.challenge).toBe(2);
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'cartographer', 1); // J1 juega su turno de respuesta
    expect(eventsOf(s, 'resolve')).toMatchObject([{ initiator: 2 }]); // se resuelve antes del turno de J2
    expect(s.current).toBe(2);
  });

  it('si el jugador en turno también llega a 4, el desafío es suyo', () => {
    const s = blankGame(2);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 1, 'silk-guild', 'mirador-lookout', 'albayzin-shadow');
    place(s, 1, 1, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    move(s, 'royal-interpreter', 1, 1);
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 0, by: 'play' }]);
  });

  it('no ocurre si el territorio ya está en desafío', () => {
    const s = blankGame(3);
    place(s, 0, 1, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 2, 'silk-guild', 'mirador-lookout', 'albayzin-shadow');
    place(s, 1, 2, 'royal-interpreter');
    s.current = 1;
    give(s, 1, 'road-alliance');
    give(s, 2, 'cartographer');
    give(s, 0, 'toledo-emissary');
    play(s, 'road-alliance', 0); // J1 desafía
    play(s, 'cartographer', 2); // J2 (en otro territorio, para no tapar su Royal Interpreter)
    play(s, 'toledo-emissary', 0); // J0 responde con Mensajero
    move(s, 'royal-interpreter', 1, 2);
    expect(eventsOf(s, 'challenge').length).toBe(1);
  });
});

describe('fin de partida', () => {
  it('la partida termina en cuanto un jugador conquista su segundo territorio', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    expect(s.phase).toBe('over');
    expect(s.conquered[0].length).toBe(2);
    expect(outcome(s)).toMatchObject({ winners: [0], draw: false, reason: 'conquest' });
    expect(rewards(s)).toEqual([1, 0]);
    expect(legalActions(s)).toEqual([]);
    expect(() => applyAction(s, { type: 'play', card: s.hands[0][0], slot: 1 })).toThrow();
  });

  it('si el primer desafío que se resuelve da la victoria, el segundo ya no se resuelve', () => {
    const s = blankGame(3, OFFICIAL, ['toledo', 'toledo']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    place(s, 1, 0, 'damascene-forge', 'tagus-lookout', 'toledo-cutpurse');
    place(s, 2, 0, 'royal-interpreter');
    give(s, 0, 'road-alliance');
    give(s, 1, 'toledo-emissary');
    give(s, 2, 'cartographer');
    play(s, 'road-alliance', 0); // J0 desafía el hueco 0
    play(s, 'toledo-emissary', 1); // J1 fuerza otro desafío de J0 en el hueco 1
    move(s, 'royal-interpreter', 2, 0);
    expect(s.slots[1]!.challenge).toBe(0);
    play(s, 'cartographer', 2);
    expect(s.phase).toBe('over');
    expect(s.conquered[0].length).toBe(2);
    expect(eventsOf(s, 'resolve').length).toBe(1);
  });

  it('si se conquistan todos los territorios sin ganador, gana quien tenga más', () => {
    const s = blankGame(2, rules({ territoriesToWin: 9 }), ['toledo']);
    s.territoryDeck.length = 0;
    s.slots[1] = null;
    s.slots[2] = null;
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 0);
    expect(s.phase).toBe('over');
    expect(outcome(s)).toMatchObject({ winners: [0], reason: 'territoriesExhausted' });
  });

  it('el tope de turnos corta la partida por mayoría', () => {
    const s = blankGame(2, rules({ maxTurns: 2 }));
    give(s, 0, 'damascene-forge', 'silk-guild');
    give(s, 1, 'cartographer');
    play(s, 'damascene-forge', 0);
    play(s, 'cartographer', 0);
    expect(s.phase).toBe('over');
    expect(s.reason).toBe('turnLimit');
  });
});

describe('historial', () => {
  it('el nombre del territorio conquistado queda registrado en el historial', () => {
    const s = blankGame(2, OFFICIAL, ['granada']);
    place(s, 0, 0, 'silk-guild', 'silk-guild', 'warden-of-the-alhambra');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    const ev = eventsOf(s, 'conquer')[0];
    expect(TERRITORIES[ev.territory].city).toBe('granada');
    expect(ev.player).toBe(0);
    expect(handKeys(s, 0).length).toBe(1);
  });
});
