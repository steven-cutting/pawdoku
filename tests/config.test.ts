import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { BOX_SIDE, FIRST_TIER, SIDE } from '../src/lib/config';
import { DIGITS } from '../src/lib/game/cells';
import { tierNumber, TIERS } from '../src/lib/game/tiers';

/*
 * The figures this game alone states, held equal between `pawdoku.allium` and
 * `src/lib/config.ts`. The platform's six are held by `platformSpecs.test.ts`,
 * and `engineSpecs.test.ts` holds `box_side` to the engine's own statement of
 * it; this is the game's module against the game's code.
 */
const SPEC = readFileSync(resolve(process.cwd(), 'docs', 'specs', 'pawdoku.allium'), 'utf8');

/** What a `config` line gives `name`, as it is written. */
function stated(name: string): string | undefined {
  return new RegExp(`^[ \\t]*${name}:[ \\t]*\\w+[ \\t]*=[ \\t]*(?<value>.+)$`, 'mu').exec(SPEC)
    ?.groups?.['value'];
}

describe('the figures pawdoku.allium states', () => {
  it('mirrors config.box_side and config.side', () => {
    expect(stated('box_side')).toBe(String(BOX_SIDE));
    expect(stated('side')).toBe('box_side * box_side');
    expect(SIDE).toBe(BOX_SIDE * BOX_SIDE);
  });

  it('has a digit for every cell of a row', () => {
    expect(DIGITS).toHaveLength(SIDE);
  });

  it('mirrors config.first_tier', () => {
    expect(stated('first_tier')).toBe(`tier_${String(tierNumber(FIRST_TIER))}`);
  });

  it('numbers the tiers from one, in the engine’s order', () => {
    expect(TIERS.map(tierNumber)).toEqual([1, 2, 3, 4, 5]);
  });
});
