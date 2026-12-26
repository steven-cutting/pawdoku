import type { BoardRecord, Tier } from '@steven-cutting/pawdoku-wasm';

import { TIERS } from './tiers';
import type { StoragePort } from '$lib/ports/storage';

/**
 * The game as it is kept on the device between visits.
 *
 * `pawdoku.allium`'s `TheGameIsKept`: one value under one key, with a schema
 * version of the game's own inside it. The record is the engine's and carries
 * a format version of its own, which the engine reads when it reopens one;
 * the schema here is for everything the game wraps around it.
 */
export const KEPT_KEY = 'pawdoku';
const SCHEMA = 1;

/**
 * What a puzzle was made from. Together the four replay it, which is why the
 * seed is kept although nothing reads it yet. It is text because a seed is a
 * `bigint`, and JSON has no such thing.
 */
export interface Origin {
  tier: Tier;
  seed: string;
  generation_version: string;
  random_version: string;
}

export interface KeptGame {
  origin: Origin;
  record: BoardRecord;
}

export function writeKept(storage: StoragePort, game: KeptGame): void {
  storage.write(KEPT_KEY, JSON.stringify({ schema: SCHEMA, ...game }));
}

function isOrigin(value: unknown): value is Origin {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { tier, seed, generation_version, random_version } = value as Record<string, unknown>;

  return (
    TIERS.some((known) => known === tier) &&
    [seed, generation_version, random_version].every((text) => typeof text === 'string')
  );
}

/**
 * What the device holds, read without believing any of it.
 *
 * Storage is somewhere other software can write and somewhere an older release
 * of this game may already have written, so text that is not this schema's
 * throws, and the one caller treats every throw alike:
 * `AGameThatCannotBeHadAgainIsDiscardedAndSaid`. The record is deliberately
 * not inspected here. Reopening it is the engine's, and the engine refuses a
 * record it cannot read with a reason of its own.
 */
export function parseKept(stored: string): KeptGame {
  const value = JSON.parse(stored) as unknown;

  if (typeof value !== 'object' || value === null) {
    throw new TypeError('the kept game is not an object');
  }
  const { schema, origin, record } = value as Record<string, unknown>;

  if (schema !== SCHEMA || !isOrigin(origin)) {
    throw new TypeError('the kept game is not of this schema');
  }

  return { origin, record: record as BoardRecord };
}
