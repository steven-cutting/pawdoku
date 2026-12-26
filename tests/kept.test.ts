import { Board } from '@steven-cutting/pawdoku-wasm';
import { beforeAll, describe, expect, it } from 'vitest';

import { readyEngine } from './engine';
import { puzzle, SEED, TIER } from './puzzle';
import { KEPT_KEY, parseKept, writeKept } from '../src/lib/game/kept';
import type { KeptGame } from '../src/lib/game/kept';
import { createFakeStorage } from '../src/lib/ports/storage';

beforeAll(readyEngine);

function kept(): KeptGame {
  const board = Board.open(puzzle().givens);
  const record = board.write();

  board.free();

  return {
    origin: {
      tier: TIER,
      seed: String(SEED),
      generation_version: 'generation-1',
      random_version: 'seeded-stream-1'
    },
    record
  };
}

/** What `writeKept` would have written, with one part of it replaced. */
function stored(over: Record<string, unknown>): string {
  return JSON.stringify({ schema: 1, ...kept(), ...over });
}

describe('the kept game', () => {
  it('is written as one value under one key and read back as it was', () => {
    const storage = createFakeStorage();
    const game = kept();

    writeKept(storage, game);

    expect(parseKept(storage.read(KEPT_KEY) ?? '')).toEqual(game);
  });

  it('carries a schema version of its own', () => {
    const storage = createFakeStorage();

    writeKept(storage, kept());

    expect(JSON.parse(storage.read(KEPT_KEY) ?? '')).toMatchObject({ schema: 1 });
  });

  // Each is made when its test runs, not when the table is read: the engine is not ready before then.
  it.each<[string, () => string]>([
    ['text that is not JSON', () => 'pawdoku'],
    ['JSON that is not an object', () => '7'],
    ['nothing at all', () => 'null'],
    ['another schema', () => stored({ schema: 2 })],
    ['no origin', () => stored({ origin: undefined })],
    ['an origin that is not an object', () => stored({ origin: 'Three' })],
    [
      'a tier that is not one of the five',
      () => stored({ origin: { ...kept().origin, tier: 'Six' } })
    ],
    ['a seed that is not text', () => stored({ origin: { ...kept().origin, seed: 7 } })]
  ])('refuses %s', (_, text) => {
    expect(() => parseKept(text())).toThrow();
  });
});
