import { ismctsSearch, parseIsmctsOptions } from '../src/ai/index.ts';
import { applyAction, createGame, determinize, legalActions, makeRng, rngInt } from '../src/engine/index.ts';
// Mide iteraciones por segundo de una configuración de ISMCTS en posiciones de media partida.
for (const spec of process.argv.slice(2)) {
  let its = 0, ms = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = createGame({ numPlayers: 3, seed });
    const rng = makeRng(seed);
    for (let i = 0; i < 12 && s.phase !== 'over'; i++) { const a = legalActions(s); applyAction(s, a[rngInt(rng, a.length)]); }
    if (s.phase === 'over' || legalActions(s).length < 2) continue;
    const t0 = performance.now();
    its += ismctsSearch(determinize(s, s.current, rng), s.current, parseIsmctsOptions(spec), rng).iterations;
    ms += performance.now() - t0;
  }
  console.log(`${spec}: ${Math.round(its / (ms / 1000))} iteraciones/s`);
}
