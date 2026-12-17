/**
 * Validación de la nota de diversión. Cuatro comprobaciones, cada una con su orden:
 *
 *   node src/sim/validate.ts anclas      [--tag anclas]
 *       ¿la nota castiga, en el pilar que toca, a las variantes que sabemos que son peores?
 *   node src/sim/validate.ts reserva     [--tag anclas]
 *       ¿acierta la nota con variantes de control que no se usaron para ajustarla?
 *   node src/sim/validate.ts fiabilidad  --a anclas --b anclas-b
 *       ¿sale la misma nota al repetir la medición con otras partidas?
 *   node src/sim/validate.ts niveles     --tags anclas,nivel-voraz,nivel-1200
 *       ¿se mantiene el orden de las variantes al cambiar el nivel de la IA?
 *   node src/sim/validate.ts pesos       [--tag base] [--trials 2000]
 *       ¿cambia el orden si los pesos de los pilares fueran otros?
 *
 * Todas leen lo que guardó `evaluate.ts run` y escriben una tabla en markdown.
 */
import { pathToFileURL } from 'node:url';
import { loadAll } from './evaluate.ts';
import { PILLAR_LABEL, WEIGHTS, funScore, overallOf, scoreDiff, type ConfigData, type FunScore, type Pillar } from './fun.ts';

const PILLARS = Object.keys(WEIGHTS) as Pillar[];
const f1 = (x: number): string => x.toFixed(1).replace('.', ',');
const f2 = (x: number): string => x.toFixed(2).replace('.', ',');
const signed = (x: number): string => `${x >= 0 ? '+' : '−'}${f1(Math.abs(x))}`;

/**
 * Variantes de control: qué rompen y en qué pilares tiene que notarse.
 * `drop` es la caída mínima exigida (en puntos sobre 10) en al menos uno de esos pilares.
 */
export interface Anchor {
  config: string;
  label: string;
  breaks: string;
  pillars: Pillar[];
  drop: number;
  /** Defectos graves que también cuentan como detección (claves de `defectsOf`). */
  defects?: string[];
}

export const ANCHORS: Anchor[] = [
  { config: 'challenge.responseRounds:0', label: 'Sin turno de respuesta', breaks: 'Quien llega a 4 cartas se lleva el territorio: no hay réplica', pillars: ['final'], drop: 1 },
  { config: 'solo-4-puntuan', label: 'Solo puntúan 4 cartas', breaks: 'Quien va por detrás no puede ganar: deja de pelear', pillars: ['lucha', 'final'], drop: 1 },
  {
    config:
      'deck.copies.toledo-cutpurse:0+deck.copies.albayzin-shadow:0+deck.copies.toledo-emissary:0+deck.copies.sacromonte-guide:0+deck.copies.alcazar-sentinel:0+deck.copies.alhambra-gatekeeper:0',
    label: 'Sin cartas de interacción',
    breaks: 'Sin Ladrón, Mensajero ni Candado: cada uno juega su solitario',
    pillars: ['estrategia'],
    drop: 1,
  },
  { config: 'handSize:1', label: 'Mano de 1 carta', breaks: 'No hay decisiones: juegas la carta que te toca', pillars: ['estrategia'], drop: 1, defects: ['choices'] },
  { config: 'startCompensation:-2', label: 'Salida con desventaja', breaks: 'Los que no empiezan salen con 2 cartas menos', pillars: ['justicia'], drop: 0.7, defects: ['seats'] },
  { config: 'territoriesToWin:1', label: 'Gana el primer territorio', breaks: 'Una sola conquista decide la partida', pillars: ['justicia', 'tension'], drop: 1 },
  { config: 'territoriesToWin:4', label: 'Ganar con 4 territorios', breaks: 'Partida larguísima y a veces sin ganador', pillars: ['sencillez', 'justicia'], drop: 1, defects: ['completion', 'duration'] },
  {
    config: 'territoriesOnTable.2:6+territoriesOnTable.3:6+territoriesOnTable.4:6',
    label: 'Seis territorios en mesa',
    breaks: 'Sobra sitio: nadie necesita pelear',
    pillars: ['lucha'],
    drop: 1,
  },
  {
    config: 'scoring.bonus.balance:0+scoring.bonus.allLocal:0+scoring.bonus.monoOther:0+scoring.bonus.localMajority:0',
    label: 'Sin bonos',
    breaks: 'Solo cuenta la fuerza: no hay combos que den la vuelta a un territorio',
    pillars: ['lucha', 'final', 'estrategia'],
    drop: 0.5,
  },
];

/** `dropSkill` deja fuera la medida de habilidad, para comparar mediciones que no la tienen. */
/**
 * Variantes de control de reserva: no se usaron para ajustar la nota. Cada una debe quedar por debajo
 * del reglamento; las que son una dosis intermedia de otra (`between`), entre esa y el reglamento.
 */
export interface Holdout {
  config: string;
  label: string;
  /** Variante de control más extrema de la que esta es una dosis intermedia. */
  between?: string;
}

export const HOLDOUTS: Holdout[] = [
  { config: 'maxPlayersPerTerritory:1', label: 'Un solo jugador por territorio' },
  { config: 'maxTurns:24', label: 'Partida cortada a los 24 turnos' },
  { config: 'startCompensation:3', label: 'Los que no empiezan, con 3 cartas más' },
  { config: 'handSize:2', label: 'Mano de 2 cartas', between: 'handSize:1' },
  { config: 'startCompensation:-1', label: 'Salida con 1 carta menos', between: 'startCompensation:-2' },
  { config: 'deck.copies.toledo-cutpurse:2+deck.copies.albayzin-shadow:2+deck.copies.toledo-emissary:2+deck.copies.sacromonte-guide:2+deck.copies.alcazar-sentinel:2+deck.copies.alhambra-gatekeeper:2', label: 'Mitad de cartas de interacción', between: 'deck.copies.toledo-cutpurse:0+deck.copies.albayzin-shadow:0+deck.copies.toledo-emissary:0+deck.copies.sacromonte-guide:0+deck.copies.alcazar-sentinel:0+deck.copies.alhambra-gatekeeper:0' },
  {
    config: 'scoring.bonus.balance:2+scoring.bonus.allLocal:1+scoring.bonus.monoOther:1+scoring.bonus.localMajority:0',
    label: 'Bonos a menos de la mitad',
    between: 'scoring.bonus.balance:0+scoring.bonus.allLocal:0+scoring.bonus.monoOther:0+scoring.bonus.localMajority:0',
  },
  { config: 'territoriesToWin:3+territoriesOnTable.2:6+territoriesOnTable.3:6+territoriesOnTable.4:6', label: 'Seis territorios y ganar con 3' },
];

export function renderHoldouts(tag: string): string {
  const all = byConfig(tag);
  const base = all.get('oficial');
  if (!base) return `No hay medición de "oficial" con la etiqueta ${tag}.\n`;
  const out = [
    `Reglamento oficial: nota ${f1(base.score.overall)}.`,
    '',
    '| Variante de reserva | Nota | Dif. | ± | Penalización | ¿Por debajo del reglamento? | ¿Entre su versión extrema y el reglamento? |',
    '|---|---|---|---|---|---|---|',
  ];
  let ok = 0;
  let total = 0;
  for (const h of HOLDOUTS) {
    const row = all.get(h.config);
    if (!row) continue;
    total++;
    const d = scoreDiff(row.score, base.score);
    const below = d.diff < -2 * d.se;
    let ordered = '—';
    let orderOk = true;
    if (h.between) {
      const extreme = all.get(h.between);
      if (extreme) {
        orderOk = extreme.score.overall < row.score.overall && row.score.overall < base.score.overall;
        ordered = `${orderOk ? 'Sí' : '**No**'} (${f1(extreme.score.overall)} < ${f1(row.score.overall)} < ${f1(base.score.overall)})`;
      }
    }
    if (below && orderOk) ok++;
    out.push(
      `| ${h.label} | **${f1(row.score.overall)}** | ${signed(d.diff)} | ${f1(d.se)} | ${
        row.score.penalty > 0 ? `−${f1(row.score.penalty)} (${row.score.defects.map((x) => x.label).join(', ')})` : '—'
      } | ${below ? 'Sí' : d.diff < 0 ? 'Sí, sin llegar a ser concluyente' : '**No**'} | ${ordered} |`,
    );
  }
  out.push('', `Predicciones cumplidas: ${ok} de ${total}.`);
  return out.join('\n') + '\n';
}

function byConfig(tag: string, dropSkill = false): Map<string, { data: ConfigData; score: FunScore }> {
  const map = new Map<string, { data: ConfigData; score: FunScore }>();
  for (const raw of loadAll(tag)) {
    const data = dropSkill ? { ...raw, skill: {} } : raw;
    map.set(data.config, { data, score: funScore(data) });
  }
  return map;
}

export function renderAnchors(tag: string): string {
  const all = byConfig(tag);
  const base = all.get('oficial');
  if (!base) return `No hay medición de "oficial" con la etiqueta ${tag}.\n`;
  const out = [
    `Reglamento oficial: nota ${f1(base.score.overall)} ± ${f1(base.score.se)}.`,
    '',
    `| Variante de control | Qué rompe | Nota | Dif. | ± | ${PILLARS.map((p) => PILLAR_LABEL[p]).join(' | ')} | Penalización | Dónde debe notarse | ¿Detectada? |`,
    `|---|---|---|---|---|${PILLARS.map(() => '---').join('|')}|---|---|---|`,
  ];
  let ok = 0;
  let total = 0;
  for (const a of ANCHORS) {
    const row = all.get(a.config);
    if (!row) continue;
    total++;
    const diffs = PILLARS.map((p) => row.score.pillars[p] - base.score.pillars[p]);
    const worst = Math.min(...a.pillars.map((p) => row.score.pillars[p] - base.score.pillars[p]));
    const d = scoreDiff(row.score, base.score);
    const overallDown = d.diff < -2 * d.se;
    const flagged = row.score.defects.filter((x) => a.defects?.includes(x.key));
    const where = worst <= -a.drop || flagged.length > 0;
    const detected = where && overallDown;
    if (detected) ok++;
    const expected = [...a.pillars.map((p) => PILLAR_LABEL[p]), ...(a.defects?.length ? ['penalización'] : [])].join(', ');
    out.push(
      `| ${a.label} | ${a.breaks} | **${f1(row.score.overall)}** | ${signed(d.diff)} | ${f1(d.se)} | ${diffs.map(signed).join(' | ')} | ${
        row.score.penalty > 0 ? `−${f1(row.score.penalty)} (${row.score.defects.map((x) => x.label).join(', ')})` : '—'
      } | ${expected} | ${detected ? 'Sí' : where ? 'Donde toca sí, nota no' : overallDown ? 'Nota sí, donde toca no' : '**No**'} |`,
    );
  }
  out.push('', `Detectadas ${ok} de ${total}. Las columnas de pilares son la diferencia con el reglamento oficial; «±» es el error típico de la diferencia de nota (emparejada: mismas partidas).`);
  return out.join('\n') + '\n';
}

function pearson(x: number[], y: number[]): number {
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

function ranks(values: number[]): number[] {
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const out = new Array<number>(values.length);
  for (let k = 0; k < order.length; ) {
    let j = k;
    while (j + 1 < order.length && order[j + 1].v === order[k].v) j++;
    for (let t = k; t <= j; t++) out[order[t].i] = (k + j) / 2;
    k = j + 1;
  }
  return out;
}

export function spearman(x: number[], y: number[]): number {
  return pearson(ranks(x), ranks(y));
}

/** Compara la nota de las mismas configuraciones medidas dos veces (otras partidas, u otra IA). */
export function renderPairs(tags: string[], names: string[] = tags, dropSkill = false): string {
  const sets = tags.map((tag) => byConfig(tag, dropSkill));
  const common = [...sets[0].keys()].filter((c) => sets.every((s) => s.has(c)));
  if (common.length < 3) return `Hay menos de 3 configuraciones comunes entre ${tags.join(', ')}.\n`;
  common.sort((a, b) => sets[0].get(b)!.score.overall - sets[0].get(a)!.score.overall);
  const out = [`| Configuración | ${names.map((n) => `Nota (${n})`).join(' | ')} | ${names.map((n) => `Puesto (${n})`).join(' | ')} |`, `|---|${names.map(() => '---').join('|')}|${names.map(() => '---').join('|')}|`];
  const scores = sets.map((s) => common.map((c) => s.get(c)!.score.overall));
  const place = scores.map((list) => {
    const r = ranks(list.map((v) => -v));
    return r.map((x) => x + 1);
  });
  common.forEach((c, i) => {
    out.push(`| ${c.length > 60 ? c.slice(0, 57) + '…' : c} | ${scores.map((s) => f1(s[i])).join(' | ')} | ${place.map((p) => p[i].toFixed(0)).join(' | ')} |`);
  });
  out.push('');
  for (let k = 1; k < tags.length; k++) {
    const diffs = scores[0].map((v, i) => Math.abs(v - scores[k][i]));
    out.push(
      `- **${names[0]} frente a ${names[k]}** (${common.length} configuraciones): correlación de notas ${f2(pearson(scores[0], scores[k]))}, ` +
        `correlación de puestos (Spearman) ${f2(spearman(scores[0], scores[k]))}, diferencia media de nota ${f2(diffs.reduce((a, b) => a + b, 0) / diffs.length)}, máxima ${f2(Math.max(...diffs))}.`,
    );
    const perPillar = PILLARS.map((p) => {
      const a = common.map((c) => sets[0].get(c)!.score.pillars[p]);
      const b = common.map((c) => sets[k].get(c)!.score.pillars[p]);
      return `${PILLAR_LABEL[p]} ${f2(pearson(a, b))}`;
    });
    out.push(`  Por pilares: ${perPillar.join(' · ')}.`);
  }
  return out.join('\n') + '\n';
}

/** Generador con semilla (mulberry32) para que el análisis sea repetible. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sensibilidad a los pesos: se sortean pesos alrededor de los elegidos (cada uno entre la mitad
 * y el doble) y se mira cuánto cambia el orden de las configuraciones.
 */
export function renderWeights(tag: string, trials: number, top = 10): string {
  const rows = [...byConfig(tag).values()].sort((a, b) => b.score.overall - a.score.overall);
  if (rows.length < 3) return `Hay menos de 3 configuraciones con la etiqueta ${tag}.\n`;
  const random = rng(12345);
  const n = rows.length;
  const base = rows.map((r) => r.score.overall);
  const firstCount = new Array<number>(n).fill(0);
  const topCount = new Array<number>(n).fill(0);
  const aboveOfficial = new Array<number>(n).fill(0);
  const official = rows.findIndex((r) => r.data.config === 'oficial');
  const k = Math.min(top, Math.max(1, Math.floor(n / 4)));
  let rho = 0;
  let minRho = 1;
  for (let t = 0; t < trials; t++) {
    const w = {} as Record<Pillar, number>;
    for (const p of PILLARS) w[p] = WEIGHTS[p] * 2 ** (2 * random() - 1);
    const scores = rows.map((r) => Math.max(0, overallOf(r.score.pillars, w) - r.score.penalty));
    const order = scores.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    firstCount[order[0].i]++;
    for (let j = 0; j < k; j++) topCount[order[j].i]++;
    if (official >= 0) scores.forEach((v, i) => v > scores[official] && aboveOfficial[i]++);
    const r = spearman(base, scores);
    rho += r;
    minRho = Math.min(minRho, r);
  }
  const pct = (x: number): string => `${((100 * x) / trials).toFixed(0)} %`;
  const out = [
    `${trials} sorteos de pesos (cada pilar entre la mitad y el doble del suyo). Correlación de puestos con el orden de referencia: media ${f2(rho / trials)}, mínima ${f2(minRho)}.`,
    '',
    `| # | Configuración | Nota | Queda primera | Entre las ${k} mejores | Por encima del reglamento |`,
    '|---|---|---|---|---|---|',
  ];
  rows.slice(0, Math.max(k * 2, 12)).forEach((r, i) => {
    out.push(`| ${i + 1} | ${r.data.config} | ${f1(r.score.overall)} | ${pct(firstCount[i])} | ${pct(topCount[i])} | ${official < 0 || i === official ? '—' : pct(aboveOfficial[i])} |`);
  });
  // Qué pasa si se quita un pilar entero.
  out.push('', '| Sin el pilar… | Correlación de puestos | Las 5 mejores |', '|---|---|---|');
  for (const p of PILLARS) {
    const w = { ...WEIGHTS, [p]: 0 };
    const scores = rows.map((r) => Math.max(0, overallOf(r.score.pillars, w) - r.score.penalty));
    const best = scores
      .map((v, i) => ({ v, i }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 5)
      .map((x) => rows[x.i].data.config);
    out.push(`| ${PILLAR_LABEL[p]} | ${f2(spearman(base, scores))} | ${best.join(' · ')} |`);
  }
  return out.join('\n') + '\n';
}

function main(): void {
  const argv = process.argv.slice(2);
  const opt = (name: string, fallback: string): string => {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
  };
  switch (argv[0]) {
    case 'anclas':
      console.log(renderAnchors(opt('--tag', 'anclas')));
      break;
    case 'reserva':
      console.log(renderHoldouts(opt('--tag', 'anclas')));
      break;
    case 'fiabilidad':
      console.log(renderPairs([opt('--a', 'anclas'), opt('--b', 'anclas-b')], ['primera medición', 'segunda medición']));
      break;
    case 'niveles': {
      const tags = opt('--tags', 'anclas').split(',');
      console.log(renderPairs(tags, opt('--names', tags.join(',')).split(','), true));
      break;
    }
    case 'pesos':
      console.log(renderWeights(opt('--tag', 'base'), Number(opt('--trials', '2000'))));
      break;
    default:
      console.error('Uso: node src/sim/validate.ts anclas|reserva|fiabilidad|niveles|pesos [opciones]');
      process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
