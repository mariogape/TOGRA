import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { CARD_TYPES } from '../src/cards/catalog.ts';
import { OFFICIAL } from '../src/rules/config.ts';
import { parseConfig } from '../src/sim/cli.ts';
import { runGame, seatBots } from '../src/sim/record.ts';
import { renderComparison, renderReport } from '../src/sim/report.ts';
import { aggregate, distribution, pValue, proportion } from '../src/sim/stats.ts';

describe('resumen de partida', () => {
  it('es reproducible por semilla', () => {
    const a = runGame(OFFICIAL, 3, ['greedy', 'greedy', 'greedy'], 42);
    const b = runGame(OFFICIAL, 3, ['greedy', 'greedy', 'greedy'], 42);
    expect(a).toEqual(b);
    expect(runGame(OFFICIAL, 3, ['greedy', 'greedy', 'greedy'], 43)).not.toEqual(a);
  });

  it('cuadra con la partida: cartas jugadas, desafíos y territorios', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const r = runGame(OFFICIAL, 4, seatBots(['greedy', 'random'], 4, seed), seed);
      const plays = r.cardPlays.flat().reduce((a, b) => a + b, 0);
      // Cada turno se juega una carta, salvo los pases.
      if (r.reason === 'conquest') expect(plays).toBe(r.turns - r.passes);
      expect(r.conquered.reduce((a, b) => a + b, 0)).toBe(r.challenges.length);
      expect(r.winners.length).toBeGreaterThan(0);
      for (const c of r.challenges) {
        expect(c.winnerCards).toBe(c.winnerTypes.length);
        expect(c.winnerTotal).toBeGreaterThanOrEqual(c.winnerBase);
        expect(c.margin).toBeGreaterThanOrEqual(0);
        expect(c.participants).toBeGreaterThanOrEqual(1);
      }
      if (r.reason === 'conquest') expect(Math.max(...r.conquered)).toBe(2);
      const abilityPlays = r.cardPlays.flat().reduce((n, count, i) => n + (CARD_TYPES[i % CARD_TYPES.length].ability ? count : 0), 0);
      const a = r.abilities;
      // Cada carta con habilidad jugada produce exactamente un efecto o un "sin efecto".
      expect(a.scout.used + a.scout.noEffect + a.lock.used + a.lock.noEffect + a.messenger.used + a.messenger.noEffect + a.thief.used + a.thief.noEffect).toBe(abilityPlays);
    }
  });

  it('rota los bots entre asientos', () => {
    expect(seatBots(['a'], 3, 5)).toEqual(['a', 'a', 'a']);
    expect(seatBots(['a', 'b'], 2, 0)).toEqual(['a', 'b']);
    expect(seatBots(['a', 'b'], 2, 1)).toEqual(['b', 'a']);
    expect(seatBots(['a', 'b', 'c', 'd'], 4, 1)).toEqual(['b', 'c', 'd', 'a']);
  });
});

describe('estadísticas', () => {
  const records = Array.from({ length: 120 }, (_, g) => runGame(OFFICIAL, 3, seatBots(['greedy', 'random', 'rusher'], 3, g), 1000 + g));
  const report = aggregate('oficial', records);

  it('las victorias por posición suman una por partida', () => {
    const total = report.bySeatOrder.reduce((n, p) => n + p.k, 0);
    expect(total).toBeCloseTo(report.games, 6);
    expect(report.bySeatOrder.length).toBe(3);
  });

  it('las victorias por bot suman una por partida y el aleatorio queda último', () => {
    expect(report.byBot.reduce((n, b) => n + b.wins.k, 0)).toBeCloseTo(report.games, 6);
    expect(report.byBot.map((b) => b.wins.n)).toEqual([120, 120, 120]);
    expect(report.byBot[report.byBot.length - 1].bot).toBe('random');
  });

  it('los bonos del ganador suman el 100 % de los desafíos', () => {
    const sum = Object.values(report.winnerBonus).reduce((n, p) => n + p.k, 0);
    expect(sum).toBe(report.initiatorWins.n);
    expect(Math.round(report.challengesPerGame * report.games)).toBe(report.initiatorWins.n);
  });

  it('las cartas jugadas por partida cuadran con la duración', () => {
    const plays = report.cards.reduce((n, c) => n + c.playsPerGame, 0);
    expect(plays).toBeCloseTo(report.turns.mean - report.passesPerGame, 6);
    for (const c of report.cards) {
      expect(c.inWinningPile.rate).toBeGreaterThanOrEqual(0);
      expect(c.inWinningPile.rate).toBeLessThanOrEqual(1);
    }
  });

  it('genera el informe y la comparación en Markdown', () => {
    const md = renderReport(report);
    for (const section of ['Victorias por orden de turno', 'Victorias por bot', 'Desafíos', 'Bonos', 'Habilidades', 'Cartas']) {
      expect(md).toContain(section);
    }
    expect(md).toContain('Mercaderes de la Frontera');
    const other = aggregate('mano-5', records.slice(0, 60));
    const cmp = renderComparison([report, other]);
    expect(cmp).toContain('Victorias del 1.er jugador');
    expect(cmp).toContain('mano-5');
    expect(renderComparison([report])).toBe('');
  });

  it('proporción con intervalo de Wilson, distribución y valor p', () => {
    const p = proportion(50, 100);
    expect(p.rate).toBe(0.5);
    expect(p.low).toBeCloseTo(0.404, 2);
    expect(p.high).toBeCloseTo(0.596, 2);
    expect(proportion(0, 0).rate).toBe(0);
    const d = distribution([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(d.mean).toBe(5.5);
    expect(d.min).toBe(1);
    expect(d.max).toBe(10);
    expect(d.median).toBe(6);
    expect(pValue(proportion(500, 1000), proportion(500, 1000))).toBeCloseTo(1, 5);
    expect(pValue(proportion(600, 1000), proportion(500, 1000))).toBeLessThan(0.001);
  });
});

describe('línea de comandos', () => {
  it('interpreta configuraciones: variantes y ajustes por ruta', () => {
    expect(parseConfig('oficial', false)).toMatchObject({ handSize: 4, teams: false });
    const cfg = parseConfig('mano-5+scoring.bonus.balance:3+cualquier-carta', true);
    expect(cfg.handSize).toBe(5);
    expect(cfg.scoring.bonus.balance).toBe(3);
    expect(cfg.abilities.thief.uncoveredOnly).toBe(false);
    expect(cfg.teams).toBe(true);
    expect(cfg.name).toBe('mano-5+scoring.bonus.balance:3+cualquier-carta');
    expect(() => parseConfig('no-existe', false)).toThrow();
  });

  it('simula en varios hilos y compara configuraciones', () => {
    const out = execFileSync(
      process.execPath,
      ['src/sim/cli.ts', '--players', '2,3', '--games', '40', '--bots', 'greedy', '--configs', 'oficial,mano-5', '--workers', '2', '--seed', '9'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    expect(out).toContain('## Comparación · 2 jugadores · 40 partidas por configuración');
    expect(out).toContain('## Comparación · 3 jugadores · 40 partidas por configuración');
    expect(out).toContain('## oficial · 2 jugadores · 40 partidas');
    expect(out).toContain('## mano-5 · 3 jugadores · 40 partidas');
  });

  it('da el mismo resultado con uno o con varios hilos', () => {
    const run = (workers: string): string =>
      execFileSync(process.execPath, ['src/sim/cli.ts', '--games', '30', '--bots', 'greedy,rusher', '--workers', workers, '--seed', '4'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    expect(run('1')).toBe(run('3'));
  });

  it('informa de los errores de uso', () => {
    expect(() => execFileSync(process.execPath, ['src/sim/cli.ts', '--bots', 'nope'], { stdio: 'pipe' })).toThrow();
    expect(() => execFileSync(process.execPath, ['src/sim/cli.ts', '--players', '7'], { stdio: 'pipe' })).toThrow();
  });
});
