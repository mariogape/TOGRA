/**
 * Evaluador de variantes: mide cada configuración de reglas y le pone la nota de diversión.
 *
 *   node src/sim/evaluate.ts run --configs oficial,tres-territorios [opciones]
 *   node src/sim/evaluate.ts matrix [--tag base] [--file lista.txt] [--title "Título"] [--out docs/matriz.md]
 *   node src/sim/evaluate.ts detail [--tag base] [--configs oficial,mano-5]
 *   node src/sim/evaluate.ts cards  [--tag base] [--configs oficial]
 *
 * `run` juega, por cada configuración:
 *   - partidas de la IA contra sí misma con cada número de jugadores (lucha, justicia, tensión…);
 *   - partidas de la IA contra un bot que no anticipa (cuánto pesa la estrategia).
 * y guarda las mediciones en docs/evaluacion/datos/<tag>/. Lo ya medido no se repite.
 *
 * `matrix` lee todo lo guardado y escribe la matriz ordenada por nota.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ABILITY_LABEL, CARD_TYPES, type Ability } from '../cards/catalog.ts';
import { VARIANTS } from '../rules/config.ts';
import { parseConfig, runAll } from './cli.ts';
import { PILLAR_LABEL, PROFILES, PROFILE_BASE, WEIGHTS, funScore, metricsOf, scoreDiff, skillEdge, type ConfigData, type FunScore, type Metrics, type Pillar, type Profile } from './fun.ts';
import type { GameRecord } from './record.ts';
import { aggregate } from './stats.ts';
import type { Job } from './worker.ts';

const DATA_DIR = 'docs/evaluacion/datos';
const FOLDS = 5;

interface Args {
  command: 'run' | 'matrix' | 'detail' | 'cards';
  configs: string[];
  players: number[];
  games: number;
  skill: number;
  bot: string;
  weak: string;
  tag: string;
  workers: number;
  force: boolean;
  seed: number;
  out: string | null;
  title: string | null;
  /** Nombres legibles de las configuraciones: el comentario que las acompaña en el archivo de lista. */
  labels: Map<string, string>;
  /** Pesos y costes en reglas con los que se calcula la nota. */
  profile: Profile;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    command: argv[0] === 'matrix' ? 'matrix' : argv[0] === 'detail' ? 'detail' : argv[0] === 'cards' ? 'cards' : 'run',
    configs: [],
    players: [2, 3, 4],
    games: 500,
    skill: 400,
    bot: 'ismcts:300',
    weak: 'greedy',
    tag: 'base',
    workers: Math.max(1, availableParallelism() - 2),
    force: false,
    seed: 9000,
    out: null,
    title: null,
    labels: new Map(),
    profile: PROFILE_BASE,
  };
  for (let i = ['run', 'matrix', 'detail', 'cards'].includes(argv[0]) ? 1 : 0; i < argv.length; i++) {
    const a = argv[i];
    const next = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Falta el valor de ${a}`);
      return v;
    };
    switch (a) {
      case '--configs':
        args.configs.push(...next().split(',').map((s) => s.trim()).filter(Boolean));
        break;
      case '--file':
        for (const line of readFileSync(next(), 'utf8').split(/\r?\n/)) {
          const spec = line.replace(/#.*/, '').trim();
          if (!spec) continue;
          args.configs.push(spec);
          const note = /#\s*(.+)$/.exec(line)?.[1].trim();
          if (note) args.labels.set(spec, note);
        }
        break;
      case '--players':
        args.players = next().split(',').map(Number);
        break;
      case '--games':
        args.games = Number(next());
        break;
      case '--skill':
        args.skill = Number(next());
        break;
      case '--bot':
        args.bot = next();
        break;
      case '--weak':
        args.weak = next();
        break;
      case '--tag':
        args.tag = next();
        break;
      case '--workers':
        args.workers = Math.max(1, Number(next()));
        break;
      case '--seed':
        args.seed = Number(next());
        break;
      case '--out':
        args.out = next();
        break;
      case '--title':
        args.title = next();
        break;
      case '--perfil': {
        const key = next();
        if (!PROFILES[key]) throw new Error(`Perfil desconocido: ${key}. Usa ${Object.keys(PROFILES).join(' o ')}.`);
        args.profile = PROFILES[key];
        break;
      }
      case '--force':
        args.force = true;
        break;
      default:
        throw new Error(`Opción desconocida: ${a}`);
    }
  }
  return args;
}

/**
 * Nombre de archivo de una configuración. Las combinaciones largas se acortan con un código, porque
 * Windows no admite rutas de más de 260 caracteres (el nombre completo va dentro del archivo).
 */
function slug(spec: string): string {
  const name = spec.replace(/[^a-zA-Z0-9.+:-]/g, '_').replace(/:/g, '=');
  if (name.length <= 100) return name;
  return `${name.slice(0, 80)}~${createHash('sha1').update(spec).digest('hex').slice(0, 10)}`;
}

function dataPath(tag: string, spec: string): string {
  return join(DATA_DIR, tag, `${slug(spec)}.json`);
}

function chunks(total: number, size: number): number[][] {
  const out: number[][] = [];
  for (let start = 0; start < total; start += size) {
    const games: number[] = [];
    for (let g = start; g < Math.min(total, start + size); g++) games.push(g);
    out.push(games);
  }
  return out;
}

/** Configuraciones que se miden juntas; al terminar cada grupo se guardan sus resultados. */
const GROUP = 6;

async function run(args: Args): Promise<void> {
  const pending = args.configs.filter((spec, i) => args.configs.indexOf(spec) === i && (args.force || !existsSync(dataPath(args.tag, spec))));
  const skipped = args.configs.length - pending.length;
  if (skipped) process.stderr.write(`${skipped} configuraciones ya medidas (usa --force para repetirlas).\n`);
  for (let start = 0; start < pending.length; start += GROUP) {
    process.stderr.write(`Grupo ${start / GROUP + 1} de ${Math.ceil(pending.length / GROUP)}\n`);
    await runGroup(args, pending.slice(start, start + GROUP));
  }
}

async function runGroup(args: Args, todo: string[]): Promise<void> {

  // La estrategia se mide con 2 jugadores y con el mayor número de jugadores pedido.
  const skillPlayers = [...new Set([Math.min(...args.players), Math.max(...args.players)])];
  const jobs: Job[] = [];
  const meta: { ci: number; kind: 'self' | 'skill'; n: number }[] = [];
  todo.forEach((spec, ci) => {
    const config = parseConfig(spec, false);
    for (const n of args.players) {
      for (const games of chunks(args.games, 20)) {
        meta.push({ ci, kind: 'self', n });
        jobs.push({ id: jobs.length, config, numPlayers: n, bots: [args.bot], games, seedBase: args.seed * 1_000_003 + n * 7919 });
      }
    }
    if (args.skill > 0) {
      for (const n of skillPlayers) {
        const bots = [args.bot, ...new Array<string>(n - 1).fill(args.weak)];
        for (const games of chunks(args.skill, 20)) {
          meta.push({ ci, kind: 'skill', n });
          jobs.push({ id: jobs.length, config, numPlayers: n, bots, games, seedBase: args.seed * 1_000_003 + 500_000 + n * 7919 });
        }
      }
    }
  });

  const total = jobs.reduce((k, j) => k + j.games.length, 0);
  const t0 = performance.now();
  process.stderr.write(`Evaluando ${todo.length} configuraciones: ${total} partidas con ${Math.min(args.workers, jobs.length)} hilos…\n`);
  let last = 0;
  const results = await runAll(jobs, args.workers, (done) => {
    const now = performance.now();
    if (now - last < 5000 && done < total) return;
    last = now;
    const secs = (now - t0) / 1000;
    process.stderr.write(`  ${done}/${total} · ${(secs / 60).toFixed(1)} min · faltan ~${(((secs / Math.max(1, done)) * (total - done)) / 60).toFixed(1)} min\n`);
  });

  todo.forEach((spec, ci) => {
    const config = parseConfig(spec, false);
    const self = new Map<number, GameRecord[]>();
    const skill = new Map<number, GameRecord[]>();
    jobs.forEach((_job, id) => {
      if (meta[id].ci !== ci) return;
      const target = meta[id].kind === 'self' ? self : skill;
      const list = target.get(meta[id].n) ?? [];
      list.push(...(results.get(id) ?? []));
      target.set(meta[id].n, list);
    });

    const data: ConfigData = { config: spec, tag: args.tag, bot: args.bot, weak: args.weak, players: {}, folds: {}, jack: {}, skill: {}, cards: {}, abilities: {} };
    const cardSum = new Map<string, { plays: number; lift: number; win: number; k: number }>();
    const abilitySum = new Map<string, { perGame: number; noEffect: number; k: number }>();
    for (const [n, records] of self) {
      const report = aggregate(spec, records, config.cardsPerTerritory);
      data.players[n] = metricsOf(report);
      data.folds[n] = [];
      data.jack![n] = [];
      for (let f = 0; f < FOLDS; f++) {
        const part = records.filter((_, i) => i % FOLDS === f);
        const rest = records.filter((_, i) => i % FOLDS !== f);
        if (part.length) data.folds[n].push(metricsOf(aggregate(spec, part, config.cardsPerTerritory)));
        if (part.length && rest.length) data.jack![n].push(metricsOf(aggregate(spec, rest, config.cardsPerTerritory)));
      }
      for (const c of report.cards) {
        const s = cardSum.get(c.key) ?? { plays: 0, lift: 0, win: 0, k: 0 };
        s.plays += c.playsPerGame;
        s.lift += c.winnerLift;
        s.win += c.inWinningPile.rate;
        s.k++;
        cardSum.set(c.key, s);
      }
      for (const a of report.abilities) {
        const s = abilitySum.get(a.ability) ?? { perGame: 0, noEffect: 0, k: 0 };
        s.perGame += a.perGame;
        s.noEffect += a.noEffect.rate;
        s.k++;
        abilitySum.set(a.ability, s);
      }
    }
    for (const [key, s] of cardSum) data.cards[key] = { plays: s.plays / s.k, lift: s.lift / s.k, inWinningPile: s.win / s.k };
    for (const [key, s] of abilitySum) data.abilities[key] = { perGame: s.perGame / s.k, noEffect: s.noEffect / s.k };
    for (const [n, records] of skill) {
      const strong = aggregate(spec, records, config.cardsPerTerritory).byBot.find((b) => b.bot === args.bot);
      data.skill[n] = { wins: strong?.wins.k ?? 0, games: strong?.wins.n ?? 0 };
    }

    const path = dataPath(args.tag, spec);
    try {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(data));
    } catch (err) {
      // Que un archivo no se pueda escribir no debe tirar las mediciones de las demás configuraciones.
      process.stderr.write(`No se pudo guardar ${spec}: ${String((err as Error).message)}\n`);
    }
  });
  process.stderr.write(`Hecho en ${((performance.now() - t0) / 60000).toFixed(1)} min.\n`);
}

export function loadAll(tag: string): ConfigData[] {
  const dir = join(DATA_DIR, tag);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as ConfigData);
}

const f1 = (x: number): string => x.toFixed(1).replace('.', ',');
const f2 = (x: number): string => x.toFixed(2).replace('.', ',');
const f0 = (x: number): string => x.toFixed(0);

function mean(data: ConfigData, pick: (m: Metrics) => number): number {
  const values = Object.values(data.players).map(pick);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Nombre legible de una configuración: el de la lista, o los nombres de sus variantes. */
export function labelOf(spec: string, labels?: Map<string, string>): string {
  const given = labels?.get(spec);
  if (given) return given;
  if (spec === 'oficial') return 'Reglamento oficial';
  return spec
    .split('+')
    .map((item) => VARIANTS.find((v) => v.key === item)?.label ?? item)
    .join(' + ');
}

export function renderMatrix(all: ConfigData[], title: string, labels?: Map<string, string>, profile: Profile = PROFILE_BASE): string {
  const rows = all.map((data) => ({ data, score: funScore(data, profile.weights, profile.costs) })).sort((a, b) => b.score.overall - a.score.overall);
  const base = rows.find((r) => r.data.config === 'oficial')?.score;
  const pillars = Object.keys(WEIGHTS) as Pillar[];
  const out: string[] = [`## ${title}`, ''];

  out.push(`| # | Configuración | **Nota** | ± | Frente al reglamento | ${pillars.map((p) => PILLAR_LABEL[p]).join(' | ')} | Penalización | Defectos y avisos |`);
  out.push(`|---|---|---|---|---|${pillars.map(() => '---').join('|')}|---|---|`);
  rows.forEach((r, i) => {
    // Diferencia emparejada con el reglamento (mismas partidas); ✔ si supera dos errores típicos.
    let diff = '—';
    if (base && r.score !== base) {
      const d = scoreDiff(r.score, base);
      diff = `${d.diff >= 0 ? '+' : '−'}${f1(Math.abs(d.diff))}${Math.abs(d.diff) > 2 * d.se ? ' ✔' : ''}`;
    }
    out.push(
      `| ${i + 1} | ${labelOf(r.data.config, labels)} | **${f1(r.score.overall)}** | ${f1(r.score.se)} | ${diff} | ${pillars.map((p) => f1(r.score.pillars[p])).join(' | ')} | ${r.score.penalty > 0 ? `−${f1(r.score.penalty)}` : '—'} | ${r.score.alerts.join(', ') || '—'} |`,
    );
  });

  out.push('', '### Medidas principales (media entre números de jugadores)', '');
  out.push(
    '| Configuración | Disputados | Reñidos | Paseos | Cambios de líder | Responde al desafío | Juega por detrás | Descolgados | 1.º coloca (pp) | Iniciador (pp) | Asientos (pp) | Jugar bien | A dos bandas | Cartas a elegir | Ganador por detrás | Turnos | Opciones |',
  );
  out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    const d = r.data;
    const edge = skillEdge(d.skill);
    const fairGap = (pick: (m: Metrics) => number): number => mean(d, (m) => pick(m) * 100 - 100 / Math.max(1, m.participants));
    out.push(
      `| ${labelOf(d.config, labels)} | ${f0(mean(d, (m) => m.contested) * 100)} % | ${f0(mean(d, (m) => m.close) * 100)} % | ${f0(mean(d, (m) => m.blowouts) * 100)} % | ` +
        `${f2(mean(d, (m) => m.leadChanges))} | ${f0(mean(d, (m) => m.responseRate) * 100)} % | ${f0(mean(d, (m) => m.chaseRate) * 100)} % | ` +
        `${f0(mean(d, (m) => m.stragglers) * 100)} % | ${f0(fairGap((m) => m.firstPlacerWins))} | ${f0(fairGap((m) => m.initiatorWins))} | ` +
        `${f1(mean(d, (m) => m.seatImbalance) * 100)} | ${edge === null ? '—' : f0(edge * 100)} | ${f0(mean(d, (m) => m.twoFrontRate) * 100)} % | ${f1(mean(d, (m) => m.handChoices))} | ` +
        `${f0(mean(d, (m) => m.winnerBehind) * 100)} % | ${f0(mean(d, (m) => m.turns))} | ${f1(mean(d, (m) => m.options))} |`,
    );
  }
  return out.join('\n') + '\n';
}

/** Desglose de una configuración: cada medida con su utilidad. */
export function renderBreakdown(data: ConfigData, score: FunScore): string {
  const out = [`### ${data.config}: nota ${f1(score.overall)} ± ${f1(score.se)}`, '', '| Pilar | Medida | Valor | Utilidad |', '|---|---|---|---|'];
  for (const s of score.subs) out.push(`| ${PILLAR_LABEL[s.pillar]} | ${s.label} | ${f1(s.value)} | ${f1(s.score)} |`);
  return out.join('\n') + '\n';
}

/**
 * Equilibrio de cartas de una configuración.
 * - Ventaja del ganador: cuántas veces más juega esa carta quien gana la partida que un jugador medio
 *   (1 = igual; por encima, la carta se asocia a ganar).
 * - En pila ganadora: de las veces que la carta llega a una resolución, cuántas está en la pila que gana.
 */
export function renderCards(data: ConfigData): string {
  const out = [`### Cartas con «${data.config}»`, '', '| Carta | Puntos | Habilidad | Jugadas por partida | Ventaja del ganador | En pila ganadora |', '|---|---|---|---|---|---|'];
  const rows = Object.entries(data.cards).sort((a, b) => b[1].inWinningPile - a[1].inWinningPile);
  for (const [key, c] of rows) {
    const type = CARD_TYPES.find((t) => t.key === key);
    if (!type) continue;
    const pts = [type.orange ? `${type.orange} naranja` : '', type.blue ? `${type.blue} azul` : '', type.flex ? `${type.flex} flexible` : ''].filter(Boolean).join(' + ');
    out.push(
      `| ${type.name} | ${pts} | ${type.ability ? ABILITY_LABEL[type.ability] : '—'} | ${f2(c.plays)} | ${f2(c.lift)} | ${f0(c.inWinningPile * 100)} % |`,
    );
  }
  out.push('', '| Habilidad | Usos con efecto por partida | Veces sin efecto |', '|---|---|---|');
  for (const [ability, a] of Object.entries(data.abilities)) {
    out.push(`| ${ABILITY_LABEL[ability as Ability] ?? ability} | ${f2(a.perGame)} | ${f0(a.noEffect * 100)} % |`);
  }
  return out.join('\n') + '\n';
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.command === 'run') await run(args);
  const all = loadAll(args.tag);
  if (!all.length) {
    process.stderr.write(`No hay mediciones con la etiqueta "${args.tag}".\n`);
    return;
  }
  if (args.command === 'cards') {
    const wanted = args.configs.length ? args.configs : ['oficial'];
    for (const d of all.filter((x) => wanted.includes(x.config))) console.log(renderCards(d));
    return;
  }
  if (args.command === 'detail') {
    for (const d of all.filter((x) => !args.configs.length || args.configs.includes(x.config))) {
      console.log(renderBreakdown(d, funScore(d, args.profile.weights, args.profile.costs)));
      const keys = ['turns', 'fronts', 'twoFrontRate', 'handChoices', 'seatImbalance', 'options', 'winnerBehind', 'decidedEarly', 'gameLeadChanges', 'firstConquerorWins', 'responseRate', 'chaseRate', 'openingRate', 'predictability', 'switchRate', 'interactionRate', 'runnerUpShare', 'stragglers'] as const;
      console.log(`| Jugadores | ${keys.join(' | ')} |
|---|${keys.map(() => '---').join('|')}|`);
      for (const [n, m] of Object.entries(d.players)) console.log(`| ${n} | ${keys.map((k) => m[k].toFixed(2)).join(' | ')} |`);
      console.log(`Habilidad: ${JSON.stringify(d.skill)}
`);
    }
    return;
  }
  const selected = args.configs.length ? all.filter((d) => args.configs.includes(d.config) || d.config === 'oficial') : all;
  const md = renderMatrix(selected, args.title ?? `Matriz (${args.tag})`, args.labels, args.profile);
  if (args.out) {
    mkdirSync(dirname(args.out) || '.', { recursive: true });
    writeFileSync(args.out, md);
    process.stderr.write(`Guardado en ${args.out}\n`);
  }
  console.log(md);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(String((err as Error)?.stack ?? err));
    process.exit(1);
  });
}
