/**
 * Medidas en las que se apoya la nota de diversión y herramientas de validación.
 */
import { describe, expect, it } from 'vitest';
import { OFFICIAL, configFromVariants, withRules } from '../src/rules/config.ts';
import { metricsOf } from '../src/sim/fun.ts';
import { runGame } from '../src/sim/record.ts';
import { aggregate } from '../src/sim/stats.ts';
import { ANCHORS, HOLDOUTS, spearman } from '../src/sim/validate.ts';
import { parseConfig } from '../src/sim/cli.ts';

const play = (config = OFFICIAL, games = 40, players = 3) =>
  Array.from({ length: games }, (_, g) => runGame(config, players, new Array<string>(players).fill('greedy'), 500 + g));

describe('medidas de la partida', () => {
  const records = play();
  const report = aggregate('oficial', records, OFFICIAL.cardsPerTerritory);

  it('cuenta las cartas distintas entre las que se elige y las jugadas a dos bandas', () => {
    for (const r of records) {
      expect(r.handChoices).toBeGreaterThan(0);
      expect(r.playsTwoFronts).toBeLessThanOrEqual(r.plays);
      expect(r.hiddenPlays).toBe(0);
    }
    expect(report.handChoices).toBeGreaterThan(2.5);
    expect(report.handChoices).toBeLessThan(6);
    expect(report.twoFrontRate.rate).toBeGreaterThan(0);
    expect(report.twoFrontRate.rate).toBeLessThan(1);
  });

  it('con mano de 1 carta casi no hay cartas entre las que elegir', () => {
    const one = aggregate('mano-1', play(withRules(OFFICIAL, { handSize: 1 })), OFFICIAL.cardsPerTerritory);
    expect(one.handChoices).toBeLessThan(1.6);
    expect(one.twoFrontRate.rate).toBeLessThan(report.twoFrontRate.rate);
  });

  it('el desequilibrio de asientos descuenta el azar y nunca es negativo', () => {
    expect(report.seatImbalance).toBeGreaterThanOrEqual(0);
    expect(report.seatImbalance).toBeLessThanOrEqual(report.seatSpread);
    // Con los que no empiezan muy perjudicados, el desequilibrio se dispara.
    const unfair = aggregate('injusto', play(withRules(OFFICIAL, { startCompensation: -3 }), 80, 2), OFFICIAL.cardsPerTerritory);
    const fair = aggregate('justo', play(OFFICIAL, 80, 2), OFFICIAL.cardsPerTerritory);
    expect(unfair.seatImbalance).toBeGreaterThan(fair.seatImbalance);
    expect(unfair.seatImbalance).toBeGreaterThan(0.1);
  });

  it('quien tenía cartas y no llegó a puntuar cuenta como descolgado', () => {
    const cfg = configFromVariants(['solo-4-puntuan']);
    const strict = aggregate('solo-4', play(cfg), cfg.cardsPerTerritory);
    expect(strict.stragglers.n).toBeGreaterThan(0);
    expect(strict.stragglers.rate).toBeGreaterThan(report.stragglers.rate);
  });

  it('las cartas tapadas se cuentan cuando la variante está activa', () => {
    const cfg = configFromVariants(['carta-tapada']);
    const games = Array.from({ length: 6 }, (_, g) => runGame(cfg, 3, ['ismcts:30', 'ismcts:30', 'ismcts:30'], 900 + g));
    const hidden = aggregate('tapada', games, cfg.cardsPerTerritory);
    expect(hidden.hiddenPerGame).toBeGreaterThan(0);
    expect(metricsOf(hidden).hiddenPlays).toBe(hidden.hiddenPerGame);
    // Jugar tapada no cuenta como otra opción.
    expect(hidden.optionsPerTurn).toBeLessThan(30);
  });
});

describe('validación', () => {
  it('correlación de puestos', () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1);
    expect(spearman([1, 2, 3, 4], [40, 30, 20, 10])).toBeCloseTo(-1);
    expect(spearman([1, 2, 3, 4], [1, 3, 2, 4])).toBeCloseTo(0.8);
    expect(spearman([1, 1, 2], [5, 5, 9])).toBeCloseTo(1); // empates
  });

  it('todas las variantes de control son configuraciones válidas', () => {
    for (const a of [...ANCHORS, ...HOLDOUTS]) expect(() => parseConfig(a.config, false)).not.toThrow();
    const extremes = new Set(ANCHORS.map((a) => a.config));
    for (const h of HOLDOUTS) if (h.between) expect(extremes.has(h.between)).toBe(true);
  });
});
