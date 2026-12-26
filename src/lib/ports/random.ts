/**
 * Drawing one candidate from many, and drawing the seed a puzzle is made from.
 *
 * A specification that calls `uniform_choice` says the same thing about it
 * every time: what matters is that every candidate is equally likely, not
 * that the same input yields the same value. That makes it the one
 * deliberately non-deterministic step, and therefore the one that has to sit
 * behind a port.
 *
 * `seed` is `pawdoku.allium`'s `drawn_seed`: a whole number from zero up to
 * `config.seed_limit`, two to the sixty-fourth, every one equally likely. It
 * is the only draw the game makes. Everything the engine draws after it comes
 * from the seed, which is what lets a kept seed replay its puzzle.
 */
export interface RandomPort {
  uniformChoice<Value>(items: readonly Value[]): Value;
  seed(): bigint;
}

/**
 * Index into a collection that has already been proven non-empty.
 *
 * Both callers reduce their index modulo the length, so it is always in range;
 * `noUncheckedIndexedAccess` cannot see that and types the lookup as possibly
 * undefined. The assertion records what the arithmetic already guarantees,
 * rather than adding a branch no input can reach.
 */
function at<Value>(items: readonly Value[], index: number): Value {
  return items[index] as Value;
}

function requireNonEmpty(length: number): void {
  if (length === 0) {
    throw new Error('uniformChoice needs at least one candidate');
  }
}

/**
 * A uniform choice backed by the platform's cryptographic source.
 *
 * Rejection sampling rather than a modulo: `value % length` favours the low
 * indices whenever the range does not divide evenly, which would quietly bias
 * which answers come up. The source is an argument so a test can supply one
 * instead of reaching for a global.
 */
export function createCryptoRandom(source: Pick<Crypto, 'getRandomValues'> = crypto): RandomPort {
  return {
    // Sixty-four bits are exactly the range, so there is nothing to reject.
    seed: () => source.getRandomValues(new BigUint64Array(1))[0] as bigint,
    uniformChoice<Value>(items: readonly Value[]): Value {
      requireNonEmpty(items.length);
      const limit = Math.floor(0x1_0000_0000 / items.length) * items.length;
      const buffer = new Uint32Array(1);
      let drawn = limit;
      while (drawn >= limit) {
        source.getRandomValues(buffer);
        drawn = buffer[0] as number;
      }
      return at(items, drawn % items.length);
    }
  };
}

/**
 * A deterministic stand-in for tests: it walks the supplied offsets, cycling
 * when it runs out, so a test can say which candidate comes next. The seeds
 * are walked the same way, on a count of their own.
 */
export function createFakeRandom(
  offsets: readonly number[] = [0],
  seeds: readonly bigint[] = [0n]
): RandomPort {
  const sequence = offsets.length > 0 ? offsets : [0];
  const seedSequence = seeds.length > 0 ? seeds : [0n];
  let position = 0;
  let seedPosition = 0;
  return {
    seed() {
      const seed = at(seedSequence, seedPosition % seedSequence.length);
      seedPosition += 1;
      return seed;
    },
    uniformChoice<Value>(items: readonly Value[]): Value {
      requireNonEmpty(items.length);
      const offset = at(sequence, position % sequence.length);
      position += 1;
      return at(items, ((offset % items.length) + items.length) % items.length);
    }
  };
}
