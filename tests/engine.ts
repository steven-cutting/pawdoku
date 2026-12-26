import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve, sep } from 'node:path';

import { loadEngine } from '../src/lib/game/engine';

/**
 * The files `@steven-cutting/pawdoku-wasm` ships, resolved the way a consumer
 * resolves them, and the engine itself made ready for a test.
 *
 * It is `tests/platform.ts` over again for the second package this game takes
 * its rules from, and for the same reasons: through the package's own `exports`
 * subpaths, through `createRequire` anchored at the project root, and refusing
 * anything that resolves outside `node_modules`, so a copy inside this
 * repository can never stand in for the package this game installs.
 */
const PACKAGE = '@steven-cutting/pawdoku-wasm';

const resolver = createRequire(resolve(process.cwd(), 'package.json'));

/** Where the package ships `subpath`, refusing anything outside `node_modules`. */
export function enginePath(subpath: string): string {
  const path = resolver.resolve(`${PACKAGE}/${subpath}`);

  if (!path.split(sep).includes('node_modules')) {
    throw new Error(`${PACKAGE}/${subpath} resolved outside node_modules: ${path}`);
  }

  return path;
}

/** What the package ships at `subpath`, as text. */
export function engineFile(subpath: string): string {
  return readFileSync(enginePath(subpath), 'utf8');
}

const WASM = 'pawdoku_wasm_bg.wasm';

/**
 * The version of the package installed. Its manifest is not among its
 * `exports`, so it is read from beside a file that is.
 */
export function engineVersion(): string {
  const manifest = resolve(dirname(enginePath(WASM)), 'package.json');

  return (JSON.parse(readFileSync(manifest, 'utf8')) as { version: string }).version;
}

/**
 * Makes the engine ready, for a `beforeAll`.
 *
 * A browser fetches the WebAssembly from beside the page; jsdom has nothing to
 * fetch it from. So a test reads the same file off the disk and hands the
 * bytes to the loader the page uses. It is the real engine either way, and no
 * test fakes it: the game's rules are its rules.
 */
export async function readyEngine(): Promise<void> {
  await loadEngine(readFileSync(enginePath(WASM)));
}

/**
 * A run of clauses this game restates from one engine module, word for word.
 *
 * `theirs` is the surface or contract stating them in the engine's `module`,
 * and `ours` the one restating them in this game's `file`.
 * `tests/engineRestated.ts` holds the game's table.
 */
export interface EngineRestatement {
  module: string;
  theirs: string;
  file: string;
  ours: string;
  clauses: readonly string[];
}
