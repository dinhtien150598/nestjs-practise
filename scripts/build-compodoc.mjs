/**
 * `pnpm docs:compodoc` — generate API reference docs for every app with
 * @compodoc/compodoc, one output folder per app under `documentation/`.
 *
 * Compodoc is project-scoped (it reads one tsconfig), so a monorepo runs it
 * once per app. Apps exclude spec files already via tsconfig.app.json, so
 * specs stay out of the reference. Output is gitignored — regenerate, never
 * commit.
 *
 * Runs the binaries sequentially: each is a short-lived TS compile, and the
 * log lines interleave badly when parallel.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apps = ['api', 'gateway', 'notification-service', 'worker'];

let failed = false;
for (const app of apps) {
  const tsconfig = join(root, 'apps', app, 'tsconfig.app.json');
  if (!existsSync(tsconfig)) {
    console.error(`✖ ${app}: tsconfig.app.json not found`);
    failed = true;
    continue;
  }

  console.log(`▸ compodoc: ${app}`);
  const result = spawnSync(
    'pnpm',
    [
      'exec',
      'compodoc',
      '-p',
      tsconfig,
      '-d',
      join(root, 'documentation', app),
      '--hideGenerator',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit'],
      shell: process.platform === 'win32',
    },
  );
  if (result.status !== 0) {
    console.error(`✖ ${app}: compodoc failed (exit ${result.status})`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(`✔ documentation/ generated for ${apps.length} apps`);
