import { Board, generateFromSeed, search } from '@steven-cutting/pawdoku-wasm';
import type { BoardView, Given, Position, Tier } from '@steven-cutting/pawdoku-wasm';

/**
 * A puzzle for a test to play, and the things a test needs to know about it
 * that a player is never told.
 *
 * The seed is fixed, so every run plays the same puzzle, and it is the engine
 * that makes it and the engine that solves it: nothing here is a grid typed in
 * by hand. A test hands the same seed to the fake random port, which is how
 * the game under test comes to be playing this puzzle.
 *
 * The stories under `stories/` draw the same puzzle from here, so this file
 * names nothing a browser lacks.
 */
export const SEED = 7n;
export const TIER: Tier = 'Three';

export interface Puzzle {
  givens: Given[];
  /** The digit the solution holds at a position. */
  answer(position: Position): number;
  /** A digit the solution does not hold there. */
  mistake(position: Position): number;
}

/** Call after `readyEngine`: making a puzzle is the engine's work. */
export function puzzle(): Puzzle {
  const { givens } = generateFromSeed(TIER, SEED);
  const solution = search(givens).solutions[0] ?? [];
  const answer = ({ row, column }: Position): number => solution[row - 1]?.[column - 1] ?? 0;

  return {
    givens,
    answer,
    mistake: (position) => (answer(position) % 9) + 1
  };
}

/** The cells the player may fill, in row order. */
export function open(view: BoardView): Position[] {
  return view.cells.filter((cell) => !cell.is_given).map(({ row, column }) => ({ row, column }));
}

/** The first cell the puzzle set. */
export function given(view: BoardView): Position {
  const { row, column } = view.cells.find((cell) => cell.is_given) ?? { row: 0, column: 0 };

  return { row, column };
}

/**
 * The fixture's board after some play, as the view a component is handed.
 * `play` is given the board and its open cells, and the board is handed back
 * to the engine before this returns.
 */
export function viewAfter(
  play: (board: Board, cells: Position[]) => void = () => undefined
): BoardView {
  const board = Board.open(puzzle().givens);

  play(board, open(board.view()));

  const view = board.view();

  board.free();

  return view;
}
