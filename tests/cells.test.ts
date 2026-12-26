import type { BoardCell, Check } from '@steven-cutting/pawdoku-wasm';
import { describe, expect, it } from 'vitest';

import { answerFor, cellName, checkSaid, samePosition } from '../src/lib/game/cells';

function cell(over: Partial<BoardCell> = {}): BoardCell {
  return { row: 3, column: 4, digit: null, is_given: false, is_conflicting: false, ...over };
}

function check(over: Partial<Check> = {}): Check {
  return {
    index: 1,
    after_move: 1,
    target: { row: 3, column: 4 },
    digit: 5,
    is_right: true,
    ...over
  };
}

describe('what a cell is called', () => {
  it('names its row and column, then that it is empty', () => {
    expect(cellName(cell(), null)).toBe('Row 3, column 4, empty');
  });

  it('names the digit it holds', () => {
    expect(cellName(cell({ digit: 5 }), null)).toBe('Row 3, column 4, 5');
  });

  it('names its notes in order while it shows any', () => {
    expect(cellName(cell({ note: [1, 9] }), null)).toBe('Row 3, column 4, notes 1 9');
    expect(cellName(cell({ note: [] }), null)).toBe('Row 3, column 4, empty');
  });

  it('says given, conflicts and the answer to a check, each where it applies', () => {
    expect(cellName(cell({ digit: 5, is_given: true }), null)).toBe('Row 3, column 4, 5, given');
    expect(cellName(cell({ digit: 5, is_given: true, is_conflicting: true }), null)).toBe(
      'Row 3, column 4, 5, given, conflicts'
    );
    expect(cellName(cell({ digit: 5, is_conflicting: true }), 'wrong')).toBe(
      'Row 3, column 4, 5, conflicts, checked wrong'
    );
    expect(cellName(cell({ digit: 5 }), 'right')).toBe('Row 3, column 4, 5, checked right');
  });
});

describe('the answer a cell carries', () => {
  it('is none for a cell never checked', () => {
    expect(answerFor([], cell({ digit: 5 }))).toBeNull();
    expect(answerFor([check({ target: { row: 1, column: 1 } })], cell({ digit: 5 }))).toBeNull();
  });

  it('is the latest check of that cell', () => {
    const checks = [check({ is_right: false }), check({ index: 2, is_right: true })];

    expect(answerFor(checks, cell({ digit: 5 }))).toBe('right');
    expect(answerFor(checks.slice(0, 1), cell({ digit: 5 }))).toBe('wrong');
  });

  it('leaves with the digit it was about, and returns with it', () => {
    const checks = [check({ digit: 5 })];

    expect(answerFor(checks, cell({ digit: 6 }))).toBeNull();
    expect(answerFor(checks, cell())).toBeNull();
    expect(answerFor(checks, cell({ digit: 5 }))).toBe('right');
  });
});

describe('what a check is answered with', () => {
  it('names the cell and the digit, and says right or wrong', () => {
    expect(checkSaid(check())).toBe('Row 3, column 4: 5 is right.');
    expect(checkSaid(check({ is_right: false }))).toBe('Row 3, column 4: 5 is wrong.');
  });
});

describe('two positions', () => {
  it('are the same when row and column both are', () => {
    expect(samePosition({ row: 1, column: 2 }, { row: 1, column: 2 })).toBe(true);
    expect(samePosition({ row: 1, column: 2 }, { row: 2, column: 2 })).toBe(false);
    expect(samePosition({ row: 1, column: 2 }, { row: 1, column: 1 })).toBe(false);
  });
});
