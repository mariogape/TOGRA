import { describe, expect, it } from 'vitest';
import { CARD_TYPES, TERRITORIES, TYPE_INDEX, cardValue, type City } from '../src/cards/catalog.ts';
import { scoreTypes, standing } from '../src/engine/index.ts';
import { OFFICIAL, withRules } from '../src/rules/config.ts';
import { blankGame, place, rules } from './helpers.ts';

const score = (keys: string[], city: City, cfg = OFFICIAL) =>
  scoreTypes(cfg, keys.map((k) => TYPE_INDEX[k]), city);

describe('catálogo de cartas', () => {
  it('tiene 62 cartas de influencia y 10 territorios (72 en total)', () => {
    const influence = CARD_TYPES.reduce((n, t) => n + t.copies, 0);
    expect(influence).toBe(62);
    expect(TERRITORIES.length).toBe(10);
    expect(influence + TERRITORIES.length).toBe(72);
  });

  it('tiene 5 territorios de cada ciudad', () => {
    expect(TERRITORIES.filter((t) => t.city === 'toledo').length).toBe(5);
    expect(TERRITORIES.filter((t) => t.city === 'granada').length).toBe(5);
  });

  it('reparte los valores como el mazo original: 36 de valor 1, 16 de valor 2, 10 de valor 3', () => {
    const byValue = [0, 0, 0, 0];
    for (const t of CARD_TYPES) byValue[cardValue(t)] += t.copies;
    expect(byValue).toEqual([0, 36, 16, 10]);
  });

  it('tiene 8 copias de cada habilidad y solo en cartas de valor 1', () => {
    for (const ability of ['scout', 'messenger', 'lock', 'thief'] as const) {
      const cards = CARD_TYPES.filter((t) => t.ability === ability);
      expect(cards.reduce((n, t) => n + t.copies, 0)).toBe(8);
      for (const t of cards) expect(cardValue(t)).toBe(1);
    }
  });

  it('es simétrico entre ciudades: 43 puntos naranjas, 43 azules y 12 flexibles', () => {
    const sum = (f: (t: (typeof CARD_TYPES)[number]) => number) => CARD_TYPES.reduce((n, t) => n + f(t) * t.copies, 0);
    expect(sum((t) => t.orange)).toBe(43);
    expect(sum((t) => t.blue)).toBe(43);
    expect(sum((t) => t.flex)).toBe(12);
  });

  it('cada carta tiene entre 1 y 3 puntos', () => {
    for (const t of CARD_TYPES) {
      expect(cardValue(t)).toBeGreaterThanOrEqual(1);
      expect(cardValue(t)).toBeLessThanOrEqual(3);
    }
  });
});

describe('fuerza base', () => {
  it('suma todos los puntos, incluidos los flexibles', () => {
    const s = score(['toledo-steelmaster', 'capitulations', 'road-alliance', 'royal-interpreter'], 'toledo');
    expect(s.orange).toBe(4);
    expect(s.blue).toBe(2);
    expect(s.flex).toBe(3);
    expect(s.base).toBe(9);
  });

  it('va de 4 (cuatro cartas de 1) a 12 (cuatro cartas de 3)', () => {
    expect(score(['tagus-lookout', 'tagus-lookout', 'toledo-cutpurse', 'toledo-emissary'], 'toledo').base).toBe(4);
    expect(
      score(['toledo-steelmaster', 'toledo-steelmaster', 'warden-of-the-alhambra', 'warden-of-the-alhambra'], 'toledo').base,
    ).toBe(12);
  });
});

describe('bono A: equilibrio perfecto (+5)', () => {
  it('se cumple con los mismos puntos naranjas y azules', () => {
    const s = score(['cartographer', 'cartographer', 'damascene-forge', 'silk-guild'], 'toledo');
    expect(s.bonusKind).toBe('balance');
    expect(s.total).toBe(8 + 5);
  });

  it('los flexibles cubren la diferencia entre colores', () => {
    // 3 naranjas, 1 azul, 2 flexibles -> los dos flexibles cuentan como azules: 3 y 3.
    const s = score(['toledo-steelmaster', 'mirador-lookout', 'road-alliance'], 'granada');
    expect(s.bonusKind).toBe('balance');
  });

  it('una carta flexible de 2 puntos puede partirse 1 + 1', () => {
    const s = score(['road-alliance'], 'toledo');
    expect(s.bonusKind).toBe('balance');
    expect(s.total).toBe(7);
  });

  it('no se cumple si el total de puntos es impar', () => {
    const s = score(['cartographer', 'royal-interpreter'], 'toledo');
    expect(s.bonusKind).not.toBe('balance');
  });

  it('no se cumple si los flexibles no alcanzan a igualar', () => {
    // 5 naranjas, 1 azul, 2 flexibles.
    const s = score(['toledo-steelmaster', 'damascene-forge', 'mirador-lookout', 'road-alliance'], 'granada');
    expect(s.bonusKind).not.toBe('balance');
  });

  it('el máximo teórico es 17: 12 de base con equilibrio', () => {
    const s = score(
      ['toledo-steelmaster', 'toledo-steelmaster', 'warden-of-the-alhambra', 'warden-of-the-alhambra'],
      'granada',
    );
    expect(s.total).toBe(17);
  });
});

describe('bono B: todo del color del territorio (+3)', () => {
  it('se cumple con cartas solo del color local', () => {
    const s = score(['toledo-steelmaster', 'damascene-forge', 'tagus-lookout', 'toledo-cutpurse'], 'toledo');
    expect(s.bonusKind).toBe('allLocal');
    expect(s.total).toBe(7 + 3);
  });

  it('los flexibles cuentan como locales', () => {
    const s = score(['warden-of-the-alhambra', 'silk-guild', 'royal-interpreter'], 'granada');
    expect(s.bonusKind).toBe('allLocal');
  });

  it('una carta bicolor lo rompe (por puntos)', () => {
    const s = score(['toledo-steelmaster', 'damascene-forge', 'courts-of-the-tagus'], 'toledo');
    expect(s.bonusKind).toBe('localMajority');
  });

  it('gana a C cuando todas las cartas son flexibles y el total es impar', () => {
    const s = score(['royal-interpreter', 'road-alliance'], 'toledo');
    expect(s.bonusKind).toBe('allLocal');
    expect(s.bonus).toBe(3);
  });
});

describe('bono C: monocolor no local (+2)', () => {
  it('se cumple con cartas solo del color contrario', () => {
    const s = score(['toledo-steelmaster', 'damascene-forge', 'tagus-lookout'], 'granada');
    expect(s.bonusKind).toBe('monoOther');
    expect(s.total).toBe(6 + 2);
  });

  it('con flexibles sigue siendo monocolor, salvo que el equilibrio dé más', () => {
    // 3 naranjas + 1 flexible en Granada: par y |3-0| > 1, no hay equilibrio -> C.
    const s = score(['toledo-steelmaster', 'royal-interpreter'], 'granada');
    expect(s.bonusKind).toBe('monoOther');
  });
});

describe('bono D: mayoría local (+1)', () => {
  it('se cumple con más puntos locales que del otro color', () => {
    const s = score(['courts-of-the-tagus', 'damascene-forge'], 'toledo');
    expect(s.bonusKind).toBe('localMajority');
    expect(s.total).toBe(5 + 1);
  });

  it('los flexibles se suman al color local', () => {
    // Granada: 2 azules + 1 flexible = 3 contra 2 naranjas... total impar, sin equilibrio.
    const s = score(['capitulations', 'tagus-lookout', 'royal-interpreter'], 'granada');
    expect(s.bonusKind).toBe('localMajority');
  });

  it('sin mayoría local y sin otro bono no hay bono', () => {
    const s = score(['courts-of-the-tagus', 'damascene-forge'], 'granada');
    expect(s.bonusKind).toBeNull();
    expect(s.total).toBe(5);
  });
});

describe('solo se aplica el mayor bono', () => {
  it('equilibrio (+5) por encima de mayoría local', () => {
    // 2 naranjas + 1 azul + 1 flexible en Toledo: equilibrio 2-2.
    const s = score(['courts-of-the-tagus', 'royal-interpreter'], 'toledo');
    expect(s.bonusKind).toBe('balance');
    expect(s.bonus).toBe(5);
  });

  it('respeta los valores de bono de la configuración', () => {
    const cfg = withRules(OFFICIAL, { scoring: { bonus: { balance: 1, allLocal: 4 } } });
    const s = score(['road-alliance'], 'toledo', cfg);
    expect(s.bonusKind).toBe('allLocal');
    expect(s.total).toBe(6);
  });

  it('un bono con valor 0 queda desactivado', () => {
    const cfg = withRules(OFFICIAL, { scoring: { bonus: { balance: 0 } } });
    expect(score(['cartographer'], 'toledo', cfg).bonusKind).toBeNull();
  });
});

describe('bonos por cartas (variante)', () => {
  const cfg = rules({ scoring: { colorMode: 'cards' } });

  it('una carta bicolor cuenta por su color dominante', () => {
    const s = score(['courts-of-the-tagus', 'damascene-forge', 'toledo-steelmaster'], 'toledo', cfg);
    expect(s.bonusKind).toBe('allLocal');
  });

  it('Cartographer no es de ningún color: rompe B y C', () => {
    const s = score(['cartographer', 'damascene-forge', 'toledo-steelmaster'], 'toledo', cfg);
    expect(s.bonusKind).toBe('localMajority');
  });

  it('D exige más de la mitad de las cartas', () => {
    const s = score(['damascene-forge', 'toledo-steelmaster', 'silk-guild', 'warden-of-the-alhambra'], 'toledo', cfg);
    // 2 de 4 no es mayoría; por puntos 5 vs 5 con total par -> equilibrio.
    expect(s.bonusKind).toBe('balance');
    const t = score(['damascene-forge', 'toledo-steelmaster', 'silk-guild'], 'toledo', cfg);
    expect(t.bonusKind).toBe('localMajority');
  });
});

describe('ganador y desempates', () => {
  it('gana la mayor fuerza total', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'toledo-steelmaster', 'damascene-forge'); // 5 + 3 = 8
    place(s, 0, 1, 'cartographer'); // 2 + 5 = 7
    const r = standing(s, s.slots[0]!, 0);
    expect(r.winner).toBe(0);
    expect(r.tiebreak).toBeNull();
  });

  it('una sola carta equilibrada puede ganar a una pila mayor', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'mirador-lookout'); // 3 + 1 (mayoría) = 4
    place(s, 0, 1, 'road-alliance'); // 2 + 5 = 7
    expect(standing(s, s.slots[0]!, 0).winner).toBe(1);
  });

  it('1.er desempate: mayor fuerza base', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'cartographer'); // 2 + 5 = 7
    place(s, 0, 1, 'tagus-lookout', 'toledo-cutpurse', 'toledo-emissary', 'alcazar-sentinel'); // 4 + 3 = 7
    const r = standing(s, s.slots[0]!, 0);
    expect(r.winner).toBe(1);
    expect(r.tiebreak).toBe('base');
  });

  it('2.º desempate: más peso del color del territorio contando flexibles', () => {
    const s = blankGame(2, OFFICIAL, ['granada']);
    // J0: Cartographer + Cartographer = 4 + 5 = 9, peso local (azul) 2.
    place(s, 0, 0, 'cartographer', 'cartographer');
    // J1: Road Alliance + Cartographer = 4 + 5 = 9, peso local 1 + 2 flexibles = 3.
    place(s, 0, 1, 'road-alliance', 'cartographer');
    const r = standing(s, s.slots[0]!, 0);
    expect(r.winner).toBe(1);
    expect(r.tiebreak).toBe('local');
  });

  it('3.er desempate: gana quien inició el desafío', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    place(s, 0, 0, 'damascene-forge', 'tagus-lookout');
    place(s, 0, 1, 'damascene-forge', 'toledo-cutpurse');
    expect(standing(s, s.slots[0]!, 0)).toMatchObject({ winner: 0, tiebreak: 'initiator' });
    expect(standing(s, s.slots[0]!, 1)).toMatchObject({ winner: 1, tiebreak: 'initiator' });
  });

  it('si el iniciador no está entre los empatados, gana el más próximo a él en orden de turno', () => {
    const s = blankGame(4, OFFICIAL, ['toledo']);
    place(s, 0, 1, 'tagus-lookout'); // iniciador, pierde
    place(s, 0, 3, 'damascene-forge', 'toledo-cutpurse');
    place(s, 0, 0, 'damascene-forge', 'toledo-emissary');
    // Tras J1 van J2, J3, J0: J3 está antes que J0.
    expect(standing(s, s.slots[0]!, 1)).toMatchObject({ winner: 3, tiebreak: 'order' });
  });

  it('nadie con cartas: no hay ganador', () => {
    const s = blankGame(2, OFFICIAL, ['toledo']);
    expect(standing(s, s.slots[0]!, 0).winner).toBe(-1);
  });

  it('con la regla literal del Word solo puntúan las pilas de 4 cartas', () => {
    const s = blankGame(2, rules({ scoring: { minCardsToScore: 4 } }), ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'toledo-emissary', 'alcazar-sentinel'); // 7
    place(s, 0, 1, 'toledo-steelmaster', 'toledo-steelmaster', 'damascene-forge'); // 11, pero 3 cartas
    const r = standing(s, s.slots[0]!, 0);
    expect(r.winner).toBe(0);
    expect(r.scores.length).toBe(1);
  });
});
