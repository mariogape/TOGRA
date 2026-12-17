/**
 * Imprime el historial de una partida entre bots.
 *   node scripts/showgame.ts [semilla] [jugadores] [bot] [variantes]
 */
import { makeBot, playOut } from '../src/ai/index.ts';
import { createGame, makeRng } from '../src/engine/index.ts';
import { parseConfig } from '../src/sim/cli.ts';
import { exportLog } from '../src/ui/text.ts';

const [seed = '1', players = '2', spec = 'ismcts:1500', config = 'oficial'] = process.argv.slice(2);
const n = Number(players);
const state = createGame({ numPlayers: n, seed: Number(seed), config: parseConfig(config, false), record: true });
const bot = makeBot(spec);
playOut(state, Array.from({ length: n }, () => bot), makeRng(Number(seed) + 99));
console.log(exportLog(state, ['Ana', 'Beto', 'Carla', 'Dani', 'Eva'].slice(0, n)));
