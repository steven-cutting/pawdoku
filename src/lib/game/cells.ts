import type { BoardCell, BoardView, Check, Position } from '@steven-cutting/pawdoku-wasm';

import { SIDE } from '$lib/config';

/**
 * What the Play surface says about a cell, read off the engine's view.
 *
 * `pawdoku.allium`'s `EveryStateIsToldInWords` decides every word here. Pure
 * functions over plain values, so the words are tested without a component
 * and the component draws what these say rather than deciding it again.
 */

/** The digits a cell or a note can hold, in order. */
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type Answer = 'right' | 'wrong';

export function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.column === b.column;
}

/**
 * The answer to the latest check of this cell, for as long as the cell holds
 * the digit that check was about. A check is never taken back, so the answer
 * leaves with the digit and returns with it.
 */
export function answerFor(checks: readonly Check[], cell: BoardCell): Answer | null {
  const latest = checks.findLast((check) => samePosition(check.target, cell));

  if (latest === undefined || latest.digit !== cell.digit) {
    return null;
  }

  return latest.is_right ? 'right' : 'wrong';
}

/** What the cell holds, in words: its digit, its marks, or that it is empty. */
function held(cell: BoardCell): string {
  if (cell.digit !== null) {
    return String(cell.digit);
  }

  return cell.note === undefined || cell.note.length === 0
    ? 'empty'
    : `notes ${cell.note.join(' ')}`;
}

/** The cell's whole accessible name. */
export function cellName(cell: BoardCell, answer: Answer | null): string {
  return [
    `Row ${String(cell.row)}, column ${String(cell.column)}`,
    held(cell),
    ...(cell.is_given ? ['given'] : []),
    ...(cell.is_conflicting ? ['conflicts'] : []),
    ...(answer === null ? [] : [`checked ${answer}`])
  ].join(', ');
}

/** `ACheckIsAnsweredInWords`: the cell, the digit, and right or wrong. */
export function checkSaid(check: Check): string {
  const place = `Row ${String(check.target.row)}, column ${String(check.target.column)}`;

  return `${place}: ${String(check.digit)} is ${check.is_right ? 'right' : 'wrong'}.`;
}

/** The view's cell at a position. The view holds all 81, in row order. */
export function cellAt(view: BoardView, position: Position): BoardCell {
  return view.cells[(position.row - 1) * SIDE + position.column - 1] as BoardCell;
}
