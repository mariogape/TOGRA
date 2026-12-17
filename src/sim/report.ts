/**
 * Informe en Markdown de las estadísticas de simulación y comparación entre configuraciones.
 */
import { ABILITY_LABEL } from '../cards/catalog.ts';
import { BONUS_LABEL, BONUS_LETTER, type BonusKind } from '../engine/index.ts';
import { pValue, type Distribution, type Proportion, type Report } from './stats.ts';

const pct = (x: number, digits = 1): string => `${(x * 100).toFixed(digits)} %`;
const num = (x: number, digits = 1): string => x.toFixed(digits);
const ci = (p: Proportion): string => (p.n ? `${pct(p.rate)} (${(p.low * 100).toFixed(1)}–${(p.high * 100).toFixed(1)})` : '—');
const dist = (d: Distribution): string =>
  `media ${num(d.mean)} · mediana ${num(d.median, 0)} · p10 ${num(d.p10, 0)} · p90 ${num(d.p90, 0)} · mín ${num(d.min, 0)} · máx ${num(d.max, 0)}`;

/** Estimación de duración real: medio minuto por turno. */
export const MINUTES_PER_TURN = 0.5;

function table(headers: string[], rows: string[][]): string {
  const lines = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`];
  for (const r of rows) lines.push(`| ${r.join(' | ')} |`);
  return lines.join('\n');
}

const REASON: Record<string, string> = {
  conquest: 'conquista',
  points: 'puntos',
  stalemate: 'bloqueo total',
  territoriesExhausted: 'territorios agotados',
  turnLimit: 'tope de turnos',
};

const TIEBREAK: Record<string, string> = {
  base: 'fuerza base',
  local: 'peso del color local',
  initiator: 'iniciador',
  order: 'orden de turno',
};

const ORDINAL = ['1.º', '2.º', '3.º', '4.º', '5.º'];

function bonusName(k: string): string {
  return k === 'none' ? 'Sin bono' : `${BONUS_LETTER[k as BonusKind]}) ${BONUS_LABEL[k as BonusKind]}`;
}

export function renderReport(r: Report): string {
  const out: string[] = [];
  const expected = 1 / r.numPlayers;
  out.push(`## ${r.label} · ${r.numPlayers} jugadores · ${r.games} partidas`);
  out.push(`Bots: ${r.bots.join(', ')}`);

  out.push('\n### Victorias por orden de turno');
  out.push(
    table(
      ['Posición', 'Victorias (IC 95 %)', 'Frente a lo esperado'],
      r.bySeatOrder.map((p, i) => {
        const diff = (p.rate - expected) * 100;
        const sig = p.low > expected || p.high < expected ? ' **significativo**' : '';
        return [ORDINAL[i], ci(p), `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp${sig}`];
      }),
    ),
  );
  if (r.byBot.length > 1) {
    out.push('\n### Victorias por bot');
    out.push(table(['Bot', 'Victorias (IC 95 %)', 'Asientos'], r.byBot.map((b) => [b.bot, ci(b.wins), String(b.wins.n)])));
  }

  out.push('\n### Partida');
  const reasons = Object.entries(r.reasons)
    .map(([k, v]) => `${REASON[k] ?? k} ${pct(v / r.games)}`)
    .join(' · ');
  out.push(`- Final: ${reasons}`);
  out.push(`- Empates: ${ci(r.draws)}`);
  out.push(`- Turnos: ${dist(r.turns)} (unos ${num(r.turns.mean * MINUTES_PER_TURN, 0)} minutos a medio minuto por turno)`);
  out.push(`- Rondas: ${dist(r.rounds)}`);
  out.push(`- Opciones al empezar el turno (carta y territorio): ${num(r.optionsPerTurn)}`);
  out.push(`- Quien conquista el primer territorio acaba ganando: ${ci(r.firstConquerorWins)}`);
  out.push(`- Mano máxima alcanzada: media ${num(r.maxHand.mean)} · máx ${num(r.maxHand.max, 0)}`);
  out.push(`- Partidas que rebarajan los descartes: ${ci(r.reshuffleGames)}`);
  out.push(`- Turnos pasados sin poder jugar: ${num(r.passesPerGame, 2)} por partida`);
  out.push(`- Cartas que quedan en mesa al terminar: ${num(r.strandedPerGame)}`);
  if (r.meanPoints > 0) out.push(`- Puntos al terminar: ganador ${num(r.winnerPoints)} · media ${num(r.meanPoints)}`);

  out.push('\n### Lucha por los territorios');
  out.push(`- Desafíos resueltos por partida: ${num(r.challengesPerGame, 2)} (sin ganador: ${num(r.failedPerGame, 2)})`);
  out.push(`- Jugadores con cartas en el territorio al resolverse: ${num(r.participants.mean, 2)}`);
  out.push(`- Disputados (2 o más jugadores con cartas): ${ci(r.contested)}`);
  out.push(`- Reñidos (disputados y decididos por 2 puntos o menos): ${ci(r.close)}`);
  out.push(`- Paseos (sin rival o por 6 puntos o más): ${ci(r.blowouts)}`);
  out.push(`- Cambios de líder por territorio: ${num(r.leadChanges.mean, 2)}`);
  out.push(`- Gana quien puso la primera carta en el territorio: ${ci(r.firstPlacerWins)}`);
  out.push(`- Gana el iniciador del desafío: ${ci(r.initiatorWins)}`);
  out.push(`- Vuelcos (gana otro distinto del que iba ganando al proclamarse): ${ci(r.upsets)}`);
  out.push(`- Forzados por un Mensajero rival: ${ci(r.forced)}`);
  out.push(`- Ganados con menos cartas que el tope: ${ci(r.wonShort)}`);
  out.push(`- Cartas perdidas (en pilas que no ganaron su territorio): ${ci(r.wastedCards)}`);
  out.push(`- Vida de un territorio, de su primera carta a su resolución: ${num(r.territoryLife.mean)} turnos`);
  const cards = Object.entries(r.winnerCards)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([k, v]) => `${k} cartas ${pct(v / (r.initiatorWins.n || 1))}`)
    .join(' · ');
  out.push(`- Cartas en la pila ganadora: ${cards}`);
  out.push(`- Fuerza total del ganador: ${dist(r.winnerTotal)}`);
  out.push(`- Margen sobre el segundo: ${dist(r.margin)}`);
  const tb = Object.entries(r.tiebreaks)
    .map(([k, v]) => `${TIEBREAK[k] ?? k} ${pct(v / (r.initiatorWins.n || 1))}`)
    .join(' · ');
  out.push(`- Desempates: ${tb || 'ninguno'}`);
  const cityTotal = r.byCity.toledo + r.byCity.granada || 1;
  out.push(`- Territorios conquistados: Toledo ${pct(r.byCity.toledo / cityTotal)} · Granada ${pct(r.byCity.granada / cityTotal)}`);

  out.push('\n### Bonos');
  out.push(
    table(
      ['Bono', 'En la pila ganadora', 'En todas las pilas'],
      Object.keys(r.winnerBonus).map((k) => [bonusName(k), ci(r.winnerBonus[k]), ci(r.anyBonus[k])]),
    ),
  );

  out.push('\n### Habilidades');
  out.push(
    table(
      ['Habilidad', 'Usos con efecto / partida', 'Sin efecto', 'Sobre rival', 'Sobre carta propia', 'Sobre sí mismo', 'En territorio en desafío'],
      r.abilities.map((a) => {
        const targeted = a.ability === 'thief' || a.ability === 'messenger' || a.ability === 'flip' || a.ability === 'exile';
        return [
          ABILITY_LABEL[a.ability],
          num(a.perGame, 2),
          ci(a.noEffect),
          targeted ? ci(a.onRival) : '—',
          targeted ? ci(a.onOwn) : '—',
          a.ability === 'thief' ? ci(a.onSelf) : '—',
          a.ability === 'scout' || a.ability === 'herald' ? '—' : ci(a.inChallenge),
        ];
      }),
    ),
  );

  out.push('\n### Cartas');
  out.push(
    'Ventaja del ganador: jugadas de esa carta por quien gana frente a la media (1,00 = neutro). ' +
      'En pila ganadora: de las copias presentes al resolverse un desafío, cuántas estaban en la pila que ganó.',
  );
  out.push(
    table(
      ['Carta', 'Jugadas / partida', 'Ventaja del ganador', 'En pila ganadora'],
      r.cards
        .slice()
        .sort((a, b) => b.winnerLift - a.winnerLift)
        .map((c) => [c.name, num(c.playsPerGame, 2), num(c.winnerLift, 2), ci(c.inWinningPile)]),
    ),
  );
  return out.join('\n');
}

interface Metric {
  label: string;
  /** Proporción (permite test de significación) o valor numérico. */
  value: (r: Report) => Proportion | number;
}

const ability = (r: Report, key: string): number => r.abilities.find((a) => a.ability === key)?.perGame ?? 0;

const METRICS: Metric[] = [
  { label: 'Victorias del 1.er jugador', value: (r) => r.bySeatOrder[0] },
  { label: 'Victorias del último jugador', value: (r) => r.bySeatOrder[r.bySeatOrder.length - 1] },
  { label: 'Diferencia entre asientos (pp)', value: (r) => r.seatSpread * 100 },
  { label: 'Empates', value: (r) => r.draws },
  { label: 'Turnos (media)', value: (r) => r.turns.mean },
  { label: 'Turnos (p90)', value: (r) => r.turns.p90 },
  { label: 'Opciones por turno', value: (r) => r.optionsPerTurn },
  { label: 'Primer conquistador gana', value: (r) => r.firstConquerorWins },
  { label: 'Desafíos por partida', value: (r) => r.challengesPerGame },
  { label: 'Jugadores por territorio resuelto', value: (r) => r.participants.mean },
  { label: 'Desafíos disputados', value: (r) => r.contested },
  { label: 'Desafíos reñidos (≤ 2 puntos)', value: (r) => r.close },
  { label: 'Paseos (sin rival o ≥ 6)', value: (r) => r.blowouts },
  { label: 'Cambios de líder por territorio', value: (r) => r.leadChanges.mean },
  { label: 'Gana el primero en colocar', value: (r) => r.firstPlacerWins },
  { label: 'Gana el iniciador', value: (r) => r.initiatorWins },
  { label: 'Vuelcos', value: (r) => r.upsets },
  { label: 'Desafíos forzados', value: (r) => r.forced },
  { label: 'Ganados con menos cartas', value: (r) => r.wonShort },
  { label: 'Cartas perdidas', value: (r) => r.wastedCards },
  { label: 'Ganador con bono A (equilibrio)', value: (r) => r.winnerBonus.balance },
  { label: 'Ganador con bono B (todo local)', value: (r) => r.winnerBonus.allLocal },
  { label: 'Ganador sin bono', value: (r) => r.winnerBonus.none },
  { label: 'Fuerza del ganador (media)', value: (r) => r.winnerTotal.mean },
  { label: 'Margen del ganador (media)', value: (r) => r.margin.mean },
  { label: 'Ladrón: usos por partida', value: (r) => ability(r, 'thief') },
  { label: 'Mensajero: usos por partida', value: (r) => ability(r, 'messenger') },
  { label: 'Candado: usos por partida', value: (r) => ability(r, 'lock') },
  { label: 'Partidas que rebarajan', value: (r) => r.reshuffleGames },
  { label: 'Fin por territorios agotados', value: (r) => (r.reasons.territoriesExhausted ?? 0) / r.games },
];

/** Tabla comparativa: la primera configuración es la referencia. `*` marca diferencias con p < 0,05. */
export function renderComparison(reports: readonly Report[]): string {
  if (reports.length < 2) return '';
  const base = reports[0];
  const rows = METRICS.map((m) => {
    const b = m.value(base);
    const cells = reports.map((r, i) => {
      const v = m.value(r);
      if (typeof v === 'number') {
        const diff = i > 0 ? ` (${v - (b as number) >= 0 ? '+' : ''}${num(v - (b as number), 2)})` : '';
        return `${num(v, 2)}${diff}`;
      }
      if (i === 0) return pct(v.rate);
      const p = pValue(v, b as Proportion);
      const diff = (v.rate - (b as Proportion).rate) * 100;
      return `${pct(v.rate)} (${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp${p < 0.05 ? ' \\*' : ''})`;
    });
    return [m.label, ...cells];
  });
  return [
    `## Comparación · ${base.numPlayers} jugadores · ${base.games} partidas por configuración`,
    'La primera columna es la referencia. `*` = diferencia significativa (p < 0,05).',
    table(['Métrica', ...reports.map((r) => r.label)], rows),
  ].join('\n');
}

/**
 * Ficha compacta: una fila por configuración con las métricas de diseño.
 * Pensada para comparar muchas configuraciones de un vistazo.
 */
export function renderScorecard(reports: readonly Report[]): string {
  if (!reports.length) return '';
  const p0 = (x: number): string => (x * 100).toFixed(0);
  const head = [
    'Configuración',
    'Turnos',
    'Min',
    '1.º −últ. (pp)',
    'Asientos (pp)',
    '1.er conq. gana',
    'Jug./terr.',
    'Disput.',
    'Reñidos',
    'Paseos',
    'Cambios líder',
    '1.º coloca gana',
    'Inic. gana',
    'Vuelcos',
    'Cartas perdidas',
    'Bono A',
    'Opciones',
    'Empates',
  ];
  const rows = reports.map((r) => {
    const last = r.bySeatOrder[r.bySeatOrder.length - 1].rate;
    return [
      r.label,
      num(r.turns.mean),
      num(r.turns.mean * MINUTES_PER_TURN, 0),
      ((r.bySeatOrder[0].rate - last) * 100).toFixed(1),
      (r.seatSpread * 100).toFixed(1),
      p0(r.firstConquerorWins.rate),
      num(r.participants.mean, 2),
      p0(r.contested.rate),
      p0(r.close.rate),
      p0(r.blowouts.rate),
      num(r.leadChanges.mean, 2),
      p0(r.firstPlacerWins.rate),
      p0(r.initiatorWins.rate),
      p0(r.upsets.rate),
      p0(r.wastedCards.rate),
      p0(r.winnerBonus.balance.rate),
      num(r.optionsPerTurn),
      p0(r.draws.rate),
    ];
  });
  return [`## Ficha · ${reports[0].numPlayers} jugadores · ${reports[0].games} partidas por configuración`, table(head, rows)].join('\n');
}
