/**
 * Publica el juego en GitHub Pages: lo compila y sube el resultado a la rama gh-pages, que es la que sirve la web.
 *
 *   npm run publicar               compila y sube
 *   npm run publicar -- --prueba   compila y prepara el commit, sin subirlo
 *
 * No toca la rama en la que estás ni tus archivos: el commit se arma con un índice aparte.
 */
import { execFileSync, execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BRANCH = 'gh-pages';
const dry = process.argv.includes('--prueba');
const git = (args: string[], env: NodeJS.ProcessEnv = {}): string =>
  execFileSync('git', args, { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] }).trim();

if (git(['status', '--porcelain'])) {
  console.error('Hay cambios sin guardar en un commit. Se publica lo que está en el historial, así que guárdalos antes.');
  process.exit(1);
}

execSync('npm run build', { stdio: 'inherit' });
// Sin esto, GitHub pasa los archivos por Jekyll.
writeFileSync('dist/.nojekyll', '');

const temp = mkdtempSync(join(tmpdir(), 'togra-'));
try {
  const index = { GIT_INDEX_FILE: join(temp, 'index') };
  git(['--work-tree=dist', '-c', 'core.autocrlf=false', 'add', '--all', '--force', '.'], index);
  const tree = git(['write-tree'], index);
  const last = git(['ls-remote', 'origin', `refs/heads/${BRANCH}`]).split('\t')[0];
  if (last) git(['fetch', '--quiet', 'origin', BRANCH]);
  if (last && git(['rev-parse', `${last}^{tree}`]) === tree) {
    console.log('La web publicada ya está al día.');
  } else {
    // Con la misma firma que el último commit.
    const [name, email] = git(['log', '-1', '--format=%an%n%ae']).split('\n');
    const who = { GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: email };
    const commit = git(['commit-tree', tree, ...(last ? ['-p', last] : []), '-m', `Web de ${git(['rev-parse', '--short', 'HEAD'])}`], who);
    if (dry) console.log(`Preparado sin subir: ${commit}`);
    else {
      git(['push', 'origin', `${commit}:refs/heads/${BRANCH}`]);
      console.log('Publicado. La web tarda un par de minutos en actualizarse.');
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
