import { describe, expect, it } from 'vitest';
import { WEIGHTS, band, funScore, overallOf, ruleCost, scoreDiff, skillEdge, subScores, utility, type ConfigData, type Metrics, type Pillar } from '../src/sim/fun.ts';

/** Una partida "normal": valores parecidos a los del reglamento oficial con 3 jugadores. */
function metrics(over: Partial<Metrics> = {}): Metrics {
  return {
    games: 300,
    turns: 40,
    draws: 0,
    exhausted: 0,
    seatSpread: 0.04,
    seatImbalance: 0.02,
    firstMinusLast: 0.02,
    firstConquerorWins: 0.55,
    participants: 2.4,
    contested: 0.7,
    close: 0.4,
    blowouts: 0.35,
    leadChanges: 2.2,
    firstPlacerWins: 0.55,
    initiatorWins: 0.6,
    upsets: 0.3,
    wasted: 0.3,
    bonusA: 0.3,
    options: 9,
    responseRate: 0.45,
    chaseRate: 0.35,
    openingRate: 0.2,
    runnerUpShare: 0.7,
    stragglers: 0.28,
    fronts: 1.2,
    handChoices: 3.4,
    twoFrontRate: 0.2,
    predictability: 0.7,
    switchRate: 0.45,
    gameLeadChanges: 3.5,
    winnerBehind: 0.5,
    decidedEarly: 0.5,
    interactionRate: 0.22,
    withdrawals: 0,
    hiddenPlays: 0,
    challenges: 5,
    ...over,
  };
}

function data(config: string, over: Partial<Metrics> = {}, skillWins = 180): ConfigData {
  const m = metrics(over);
  return {
    config,
    tag: 'test',
    bot: 'ismcts:300',
    weak: 'greedy',
    players: { 3: m },
    folds: { 3: [m, m, m] },
    skill: { 3: { wins: skillWins, games: 300 } },
    cards: {},
    abilities: {},
  };
}

describe('utilidades', () => {
  it('utility lleva el cero a 0 y el ideal a 10, en los dos sentidos', () => {
    expect(utility(50, 50, 95)).toBe(0);
    expect(utility(95, 50, 95)).toBe(10);
    expect(utility(72.5, 50, 95)).toBeCloseTo(5);
    expect(utility(55, 55, 10)).toBe(0); // menos es mejor
    expect(utility(10, 55, 10)).toBe(10);
    expect(utility(200, 50, 95)).toBe(10); // se recorta
    expect(utility(-5, 50, 95)).toBe(0);
  });

  it('band da 10 dentro del tramo ideal y baja a los dos lados', () => {
    expect(band(8, 2, 6, 13, 30)).toBe(10);
    expect(band(6, 2, 6, 13, 30)).toBe(10);
    expect(band(4, 2, 6, 13, 30)).toBeCloseTo(5);
    expect(band(1, 2, 6, 13, 30)).toBe(0);
    expect(band(21.5, 2, 6, 13, 30)).toBeCloseTo(5);
    expect(band(40, 2, 6, 13, 30)).toBe(0);
  });

  it('los pesos de los pilares suman 1', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it('el coste en reglas se suma por variante y vale 0 para lo desconocido', () => {
    expect(ruleCost('oficial')).toBe(0);
    expect(ruleCost('tres-territorios+dos-bonos')).toBeCloseTo(-1.5);
    expect(ruleCost('victoria-canje+handSize:5')).toBe(3);
  });

  it('skillEdge mide la ventaja sobre el azar como fracción del máximo', () => {
    expect(skillEdge({ 2: { wins: 150, games: 300 } })).toBeCloseTo(0);
    expect(skillEdge({ 2: { wins: 300, games: 300 } })).toBeCloseTo(1);
    expect(skillEdge({ 4: { wins: 75, games: 300 } })).toBeCloseTo(0);
    expect(skillEdge({ 2: { wins: 225, games: 300 }, 4: { wins: 75, games: 300 } })).toBeCloseTo(0.25);
    expect(skillEdge({})).toBeNull();
  });
});

describe('nota de diversión', () => {
  const base = funScore(data('oficial'));
  const pillar = (over: Partial<Metrics>, p: Pillar, skillWins?: number): number => funScore(data('oficial', over, skillWins)).pillars[p];

  it('queda entre 0 y 10 y es la media ponderada de los pilares', () => {
    expect(base.overall).toBeGreaterThan(0);
    expect(base.overall).toBeLessThan(10);
    expect(base.overall).toBeCloseTo(overallOf(base.pillars));
    expect(base.penalty).toBe(0);
    expect(base.se).toBeCloseTo(base.skillSe); // bloques idénticos: solo queda la duda de «jugar bien»
    expect(base.skillSe).toBeGreaterThanOrEqual(0);
  });

  it('más lucha sube el pilar de lucha y no toca los demás', () => {
    const better = funScore(data('oficial', { contested: 0.9, close: 0.6, blowouts: 0.15, leadChanges: 3.5 }));
    expect(better.pillars.lucha).toBeGreaterThan(base.pillars.lucha + 2);
    expect(better.pillars.justicia).toBeCloseTo(base.pillars.justicia);
    expect(better.overall).toBeGreaterThan(base.overall);
  });

  it('cada defecto castiga a su pilar', () => {
    expect(pillar({ responseRate: 0.1, upsets: 0.05, stragglers: 0.6 }, 'final')).toBeLessThan(base.pillars.final - 2);
    expect(pillar({ seatImbalance: 0.09, firstPlacerWins: 0.8 }, 'justicia')).toBeLessThan(base.pillars.justicia - 2);
    expect(pillar({ twoFrontRate: 0.02, handChoices: 1, interactionRate: 0.05, predictability: 0.9 }, 'estrategia')).toBeLessThan(base.pillars.estrategia - 2);
    expect(pillar({ turns: 120 }, 'sencillez')).toBeLessThan(base.pillars.sencillez - 2);
    expect(pillar({ gameLeadChanges: 1, winnerBehind: 0.05, decidedEarly: 1 }, 'tension')).toBeLessThan(base.pillars.tension - 2);
  });

  it('la estrategia se castiga tanto si todo es azar como si gana siempre el mismo', () => {
    const luck = pillar({}, 'estrategia', 100); // 1 de cada 3: azar puro
    const solved = pillar({}, 'estrategia', 300);
    expect(luck).toBeLessThan(base.pillars.estrategia);
    expect(solved).toBeLessThan(base.pillars.estrategia);
  });

  it('las reglas añadidas restan en sencillez', () => {
    const plain = funScore(data('oficial'));
    const heavy = funScore(data('retirada-canje-fuerza'));
    const lighter = funScore(data('dos-bonos'));
    expect(heavy.pillars.sencillez).toBeLessThan(plain.pillars.sencillez);
    expect(lighter.pillars.sencillez).toBeGreaterThan(plain.pillars.sencillez);
  });

  it('avisa de los problemas graves', () => {
    expect(base.alerts).toEqual([]);
    expect(funScore(data('oficial', { exhausted: 0.1 })).alerts).toContain('partidas sin ganador');
    expect(funScore(data('oficial', { turns: 90 })).alerts).toContain('partidas largas');
    expect(funScore(data('oficial', { seatImbalance: 0.15 })).alerts).toContain('asientos desiguales');
    expect(funScore(data('oficial', { handChoices: 1 })).alerts).toContain('sin cartas entre las que elegir');
    expect(funScore(data('oficial', {}, 105)).alerts).toContain('casi todo azar');
  });

  it('los defectos graves restan de la nota y no se compensan con otros pilares', () => {
    const fights = { contested: 0.95, close: 0.65, blowouts: 0.1, leadChanges: 4 };
    const good = funScore(data('oficial', fights));
    const broken = funScore(data('oficial', { ...fights, exhausted: 0.4 }));
    expect(broken.penalty).toBeCloseTo(3);
    expect(broken.overall).toBeLessThan(base.overall); // ni con la mejor lucha posible
    expect(broken.overall).toBeCloseTo(broken.base - broken.penalty);
    expect(good.penalty).toBe(0);
    // Peor caso entre números de jugadores: basta con que falle con uno.
    const mixed = data('oficial');
    mixed.players[4] = metrics({ seatImbalance: 0.14 });
    mixed.folds[4] = [mixed.players[4]];
    expect(funScore(mixed).defects.map((d) => d.key)).toContain('seats');
  });

  it('el error típico sale de la dispersión entre bloques', () => {
    const d = data('oficial');
    d.folds[3] = [metrics({ contested: 0.6 }), metrics({ contested: 0.7 }), metrics({ contested: 0.8 })];
    const s = funScore(d);
    expect(s.se).toBeGreaterThan(s.skillSe);
    expect(s.se).toBeLessThan(0.5);
  });

  it('con las mismas partidas, la diferencia entre dos configuraciones es más precisa que cada nota', () => {
    // Dos configuraciones cuyos bloques suben y bajan a la vez (mismas semillas): B es siempre algo mejor.
    const noise = [0.6, 0.7, 0.8, 0.65, 0.75];
    const a = data('oficial');
    const b = data('tres-territorios');
    a.jack = { 3: noise.map((c) => metrics({ contested: c })) };
    b.jack = { 3: noise.map((c) => metrics({ contested: c + 0.1 })) };
    b.players[3] = metrics({ contested: 0.8 });
    const sa = funScore(a);
    const sb = funScore(b);
    const d = scoreDiff(sb, sa);
    expect(sa.leaveOut).toHaveLength(5);
    expect(sa.se).toBeGreaterThan(0);
    expect(d.diff).toBeGreaterThan(0);
    // El azar de las partidas se cancela: solo queda la duda de «jugar bien» de cada una.
    expect(d.se).toBeCloseTo(Math.hypot(sa.skillSe, sb.skillSe), 1);
    expect(d.se).toBeLessThan(Math.hypot(sa.se, sb.se));
    // Sin bloques emparejados se usa la suma de errores.
    const plain = funScore(data('oficial'));
    expect(scoreDiff(plain, sa).se).toBeCloseTo(Math.hypot(plain.se, sa.se));
  });

  it('todas las utilidades están entre 0 y 10', () => {
    for (const s of subScores(metrics(), 3, 0.3, 0)) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(10);
    }
  });
});
