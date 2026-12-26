import type { Tier } from '@steven-cutting/pawdoku-wasm';

/** `generation.allium`'s five tiers, in order, as the engine's binding names them. */
export const TIERS: readonly Tier[] = ['One', 'Two', 'Three', 'Four', 'Five'];

/**
 * What a tier is called on the Play surface: its number, and nothing more.
 * `ATierClaimsNothing` is why there is no word here for how a tier's puzzles
 * solve.
 */
export function tierNumber(tier: Tier): number {
  return TIERS.indexOf(tier) + 1;
}
