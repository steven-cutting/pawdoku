import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { clauses, figures } from './allium';
import { engineFile, enginePath, engineVersion } from './engine';
import { ENGINE_RESTATED } from './engineRestated';
import { BOX_SIDE } from '../src/lib/config';
import { TIERS } from '../src/lib/game/tiers';

/*
 * What this game restates from the engine's specifications, held equal to the
 * text the engine's package ships.
 *
 * It is `platformSpecs.test.ts` for the second package this game takes rules
 * from, and nothing else compares the two: Allium has no cross-repository
 * import, so `just check-specs` here reads `pawdoku.allium` alone and
 * libpawdoku's gate reads the engine's modules, and both stay green while a
 * restated clause drifts. It is over-sensitive on purpose. A reworded comma
 * fails it, and that failure is the moment somebody says whether the engine's
 * meaning moved.
 *
 * Three things are held. Each clause `tests/engineRestated.ts` lists, word for
 * word. The two things this game states that are the engine's to decide, the
 * side of a box and the names of the tiers. And the version, so that a stale
 * `node_modules` reports itself instead of proving the wrong thing.
 */

const GAME_MODULE = 'pawdoku.allium';

function gameModule(name: string): string {
  return readFileSync(resolve(process.cwd(), 'docs', 'specs', name), 'utf8');
}

/** A module's declaration of the tiers, as it is written. */
function tiers(text: string): string | undefined {
  return /^enum Tier \{[^}]*\}/mu.exec(text)?.[0];
}

/** Every engine module compared against below, however many the engine comes to ship. */
const MODULES = [
  ...new Set([...ENGINE_RESTATED.map((entry) => entry.module), 'sudoku.allium'])
].sort();

describe('the engine specifications this game restates', () => {
  it.each(MODULES)('reads %s from the installed package', (module) => {
    expect(enginePath(`specs/${module}`)).toContain('node_modules');
  });

  it.each(ENGINE_RESTATED.flatMap((entry) => entry.clauses.map((name) => ({ ...entry, name }))))(
    '$file states $name exactly as $module does',
    ({ module, theirs, file, ours, name }) => {
      const engine = clauses(engineFile(`specs/${module}`)).get(`${theirs}.${name}`);
      const restated = clauses(gameModule(file)).get(`${ours}.${name}`);

      expect(engine, `${module} no longer states ${theirs}.${name}`).toBeDefined();
      expect(restated, `${file} no longer states ${ours}.${name}`).toBeDefined();
      expect(restated).toBe(engine);
    }
  );

  it('agrees with sudoku.allium on config.box_side', () => {
    const engine = figures(engineFile('specs/sudoku.allium')).get('box_side');

    expect(engine, 'sudoku.allium no longer states box_side').toBeDefined();
    expect(figures(gameModule(GAME_MODULE)).get('box_side')).toBe(engine);
    expect(BOX_SIDE, 'src/lib/config.ts disagrees with sudoku.allium on box_side').toBe(engine);
  });

  it('names the tiers as generation.allium does, and as many as the binding takes', () => {
    const engine = tiers(engineFile('specs/generation.allium'));

    expect(engine, 'generation.allium no longer declares Tier').toBeDefined();
    expect(tiers(gameModule(GAME_MODULE))).toBe(engine);
    expect(engine?.split('|')).toHaveLength(TIERS.length);
  });

  /*
   * Until the engine's first release the pin is a file: the package built from
   * libpawdoku and kept under `vendor/`, named after its version as `npm pack`
   * names it. Decision 0012 records why. Once the package is published the pin
   * is the version alone, as the platform's is, and this compares the two
   * outright.
   */
  it('reads the version package.json pins', () => {
    const pinned = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };

    expect(pinned.dependencies['@steven-cutting/pawdoku-wasm']).toBe(
      `file:vendor/steven-cutting-pawdoku-wasm-${engineVersion()}.tgz`
    );
  });
});
