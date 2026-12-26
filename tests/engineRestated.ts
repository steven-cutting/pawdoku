import type { EngineRestatement } from './engine';

/*
 * What this game restates from the engine's specifications, and where.
 *
 * The engine's rules are libpawdoku's to state, and arrive in the package
 * `@steven-cutting/pawdoku-wasm` under `specs/`. Where `pawdoku.allium` copies
 * one of their `@guarantee` or `@invariant` clauses word for word, because a
 * surface of this game makes the same promise to the player, the copy is
 * listed here and `tests/engineSpecs.test.ts` holds it equal to the text the
 * package ships. A clause is amended in libpawdoku and taken here as a
 * version, never reworded here.
 */
export const ENGINE_RESTATED: readonly EngineRestatement[] = [
  {
    module: 'generation.allium',
    theirs: 'Generating',
    file: 'pawdoku.allium',
    ours: 'Play',
    clauses: ['ATierClaimsNothing']
  },
  {
    module: 'board.allium',
    theirs: 'Playing',
    file: 'pawdoku.allium',
    ours: 'Puzzle',
    clauses: ['ACheckNeverTellsTheDigit', 'TheSolutionIsNeverShown']
  }
];
