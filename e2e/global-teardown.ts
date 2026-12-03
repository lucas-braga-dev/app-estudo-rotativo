import { rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default async function globalTeardown() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  await rm(path.join(root, '.artifacts'), { recursive: true, force: true });
}
