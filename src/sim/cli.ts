/**
 * Simulación masiva entre IAs, sin interfaz gráfica.
 *
 *   npm run sim -- [opciones]
 *
 * Ver --help o el README para las opciones.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { makeBot } from '../ai/index.ts';
import { OFFICIAL, VARIANTS, setPath, validateConfig, variantByKey, withRules, type RuleConfig } from '../rules/config.ts';
import type { GameRecord } from './record.ts';
import { renderComparison, renderReport, renderScorecard } from './report.ts';
import { aggregate, type Report } from './stats.ts';
import { runJob, type Job, type JobResult } from './worker.ts';

const HELP = `
TOGRA · simulación masiva entre IAs

  npm run sim -- [opciones]

Opciones
  --players 2,3,4        Números de jugadores a simular (por defecto 2).
  --games 1000           Partidas por configuración y número de jugadores.
  --bots ismcts:500      Bots separados por comas. Uno solo ocupa todos los asientos; varios se
                         reparten rotando asientos en cada partida.
                         Tipos: random · greedy · rusher · saboteur · builder ·
                                ismcts[:iteraciones[:rollout=mixed+greedy=0.5+turns=0+c=0.7]]
  --configs a,b          Configuraciones de reglas a comparar (la primera es la referencia).
                         Cada una es "oficial" o una suma de variantes y ajustes:
                           mano-5+solo-destapadas
                           scoring.bonus.balance:3
                           oficial,candado-inferioridad,scoring.bonus.balance:3+mano-5
  --teams                Duelo por equipos (número par de jugadores).
  --seed 1               Semilla base; las mismas semillas se usan en todas las configuraciones.
  --workers N            Hilos de simulación (por defecto, núcleos disponibles - 1).
  --out results/nombre   Prefijo de salida: escribe nombre.md y nombre.json.
  --records              Guarda además nombre.records.jsonl con el resumen de cada partida.
  --brief                Solo la ficha comparativa (una fila por configuración), sin el detalle.
  --list                 Lista las variantes de reglas disponibles.
  --help                 Esta ayuda.

Ejemplos
  npm run sim -- --players 2,3,4,5 --games 2000 --bots ismcts:400
  npm run sim -- --players 2 --games 3000 --bots ismcts:400 --configs oficial,mano-5,candado-inferioridad
  npm run sim -- --players 4 --games 1000 --bots ismcts:800,greedy,rusher,saboteur
`;

interface Args {
  players: number[];
  games: number;
  bots: string[];
  configs: string[];
  teams: boolean;
  seed: number;
  workers: number;
  out: string | null;
  records: boolean;
  brief: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    players: [2],
    games: 1000,
    bots: ['ismcts:500'],
    configs: ['oficial'],
    teams: false,
    seed: 1,
    workers: Math.max(1, availableParallelism() - 1),
    out: null,
    records: false,
    brief: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = (): string => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`Falta el valor de ${a}`);
      return v;
    };
    switch (a) {
      case '--players':
        args.players = next().split(',').map(Number);
        break;
      case '--games':
        args.games = Number(next());
        break;
      case '--bots':
        args.bots = next().split(',').map((s) => s.trim()).filter(Boolean);
        break;
      case '--configs':
      case '--config':
        args.configs = next().split(',').map((s) => s.trim()).filter(Boolean);
        break;
      case '--teams':
        args.teams = true;
        break;
      case '--seed':
        args.seed = Number(next());
        break;
      case '--workers':
        args.workers = Math.max(1, Number(next()));
        break;
      case '--out':
        args.out = next();
        break;
      case '--records':
        args.records = true;
        break;
      case '--brief':
        args.brief = true;
        break;
      case '--list':
        console.log('Variantes de reglas:\n');
        for (const v of VARIANTS) console.log(`  ${v.key.padEnd(24)} ${v.description}`);
        process.exit(0);
        break;
      case '--help':
      case '-h':
        console.log(HELP);
        process.exit(0);
        break;
      default:
        throw new Error(`Opción desconocida: ${a}\n${HELP}`);
    }
  }
  if (!Number.isInteger(args.games) || args.games < 1) throw new Error('--games debe ser un entero positivo.');
  if (args.players.some((n) => !Number.isInteger(n) || n < 2 || n > 5)) throw new Error('--players admite valores de 2 a 5.');
  for (const b of args.bots) makeBot(b); // valida las especificaciones
  return args;
}

/** "oficial", "mano-5+solo-destapadas", "scoring.bonus.balance:3+mano-5"... */
export function parseConfig(spec: string, teams: boolean): RuleConfig {
  let cfg = withRules(OFFICIAL);
  for (const item of spec.split('+').map((s) => s.trim()).filter(Boolean)) {
    if (item === 'oficial') continue;
    const colon = item.indexOf(':');
    if (colon > 0) setPath(cfg, item.slice(0, colon), item.slice(colon + 1));
    else cfg = withRules(cfg, variantByKey(item).patch);
  }
  if (teams) cfg.teams = true;
  cfg.name = spec;
  return cfg;
}

export async function runAll(jobs: Job[], workers: number, onProgress: (done: number) => void): Promise<Map<number, GameRecord[]>> {
  const results = new Map<number, GameRecord[]>();
  if (workers <= 1) {
    let done = 0;
    for (const job of jobs) {
      results.set(job.id, runJob(job));
      onProgress((done += job.games.length));
    }
    return results;
  }
  await new Promise<void>((resolve, reject) => {
    let nextJob = 0;
    let active = 0;
    let done = 0;
    const pool: Worker[] = [];
    const finish = (err?: Error): void => {
      for (const w of pool) void w.terminate();
      if (err) reject(err);
      else resolve();
    };
    const feed = (w: Worker): void => {
      if (nextJob >= jobs.length) {
        if (active === 0) finish();
        return;
      }
      active++;
      w.postMessage(jobs[nextJob++]);
    };
    for (let i = 0; i < Math.min(workers, jobs.length); i++) {
      const w = new Worker(new URL('./worker.ts', import.meta.url));
      pool.push(w);
      w.on('message', (res: JobResult) => {
        active--;
        if (res.error) return finish(new Error(res.error));
        results.set(res.id, res.records);
        done += res.records.length;
        onProgress(done);
        feed(w);
      });
      w.on('error', (err) => finish(err));
      feed(w);
    }
  });
  return results;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const configs = args.configs.map((spec) => parseConfig(spec, args.teams));
  for (const cfg of configs) {
    for (const n of args.players) {
      const errs = validateConfig(cfg, n);
      if (errs.length) throw new Error(`Configuración "${cfg.name}" con ${n} jugadores: ${errs.join(' ')}`);
    }
  }

  // Lotes pequeños para repartir bien la carga entre hilos.
  const batch = Math.max(1, Math.min(25, Math.ceil(args.games / (args.workers * 4))));
  const jobs: Job[] = [];
  const groups: { config: RuleConfig; numPlayers: number; jobIds: number[] }[] = [];
  for (const numPlayers of args.players) {
    for (const config of configs) {
      const group = { config, numPlayers, jobIds: [] as number[] };
      for (let start = 0; start < args.games; start += batch) {
        const games: number[] = [];
        for (let g = start; g < Math.min(args.games, start + batch); g++) games.push(g);
        const id = jobs.length;
        jobs.push({ id, config, numPlayers, bots: args.bots, games, seedBase: args.seed * 1_000_003 });
        group.jobIds.push(id);
      }
      groups.push(group);
    }
  }

  const total = jobs.reduce((n, j) => n + j.games.length, 0);
  const t0 = performance.now();
  process.stderr.write(`Simulando ${total} partidas con ${Math.min(args.workers, jobs.length)} hilos…\n`);
  let lastShown = 0;
  const results = await runAll(jobs, args.workers, (done) => {
    const now = performance.now();
    if (now - lastShown < 1000 && done < total) return;
    lastShown = now;
    const secs = (now - t0) / 1000;
    const eta = done ? (secs / done) * (total - done) : 0;
    process.stderr.write(`\r  ${done}/${total} partidas · ${secs.toFixed(0)} s · faltan ~${eta.toFixed(0)} s   `);
  });
  process.stderr.write(`\nHecho en ${((performance.now() - t0) / 1000).toFixed(1)} s.\n\n`);

  const reports: Report[] = [];
  const allRecords: { config: string; record: GameRecord }[] = [];
  const sections: string[] = ['# TOGRA · informe de simulación', `Semilla ${args.seed} · bots: ${args.bots.join(', ')}${args.teams ? ' · por equipos' : ''}`];
  for (const numPlayers of args.players) {
    const group = groups.filter((g) => g.numPlayers === numPlayers);
    const groupReports = group.map((g) => {
      const records = g.jobIds.flatMap((id) => results.get(id) ?? []);
      if (args.records) for (const record of records) allRecords.push({ config: g.config.name, record });
      return aggregate(g.config.name, records, g.config.cardsPerTerritory);
    });
    reports.push(...groupReports);
    sections.push(renderScorecard(groupReports));
    if (args.brief) continue;
    if (groupReports.length > 1) sections.push(renderComparison(groupReports));
    for (const r of groupReports) sections.push(renderReport(r));
  }
  const markdown = sections.join('\n\n') + '\n';
  console.log(markdown);

  if (args.out) {
    mkdirSync(dirname(args.out) || '.', { recursive: true });
    writeFileSync(`${args.out}.md`, markdown);
    writeFileSync(`${args.out}.json`, JSON.stringify({ args, reports }, null, 2));
    if (args.records) writeFileSync(`${args.out}.records.jsonl`, allRecords.map((r) => JSON.stringify(r)).join('\n') + '\n');
    process.stderr.write(`Guardado en ${args.out}.md y ${args.out}.json\n`);
  }
}

// Solo se ejecuta al lanzarlo como programa, no al importarlo (tests).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(String((err as Error)?.message ?? err));
    process.exit(1);
  });
}
