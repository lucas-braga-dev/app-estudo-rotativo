import { execFileSync } from 'node:child_process';
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const viteBinary = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

function build(version: string, output: string) {
  execFileSync(process.execPath, [viteBinary, 'build', '--outDir', output, '--emptyOutDir'], {
    cwd: root,
    env: { ...process.env, VITE_APP_BUILD: version },
    stdio: 'inherit',
  });
}

export default async function globalSetup() {
  await rm(path.join(root, '.artifacts'), { recursive: true, force: true });
  build('w1-v1', '.artifacts/pwa-v1');
  build('w1-v2', '.artifacts/pwa-v2');
  await rm(path.join(root, 'dist'), { recursive: true, force: true });
  await cp(path.join(root, '.artifacts', 'pwa-v1'), path.join(root, 'dist'), { recursive: true });
}
