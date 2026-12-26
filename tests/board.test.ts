import type { Position } from '@steven-cutting/pawdoku-wasm';
import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { readyEngine } from './engine';
import { given, open, puzzle, viewAfter } from './puzzle';
import Board from '../src/lib/components/Board.svelte';

beforeAll(readyEngine);

function cellAt({ row, column }: Position): HTMLElement {
  return screen.getByRole('button', {
    name: new RegExp(`^Row ${String(row)}, column ${String(column)},`, 'u')
  });
}

describe('Board', () => {
  it('draws every cell as a named control, in row order', () => {
    render(Board, { view: viewAfter() });

    const cells = within(screen.getByRole('group', { name: 'Board' })).getAllByRole('button');

    expect(cells).toHaveLength(81);
    expect(cells[0]).toHaveAccessibleName(/^Row 1, column 1,/u);
    expect(cells[9]).toHaveAccessibleName(/^Row 2, column 1,/u);
    expect(cells[80]).toHaveAccessibleName(/^Row 9, column 9,/u);
  });

  it('says of each cell what it holds and whether the puzzle set it', () => {
    const view = viewAfter();
    const set = given(view);
    const [empty] = open(view) as [Position];

    render(Board, { view });

    expect(cellAt(set)).toHaveAccessibleName(/, \d, given$/u);
    expect(cellAt(empty)).toHaveAccessibleName(/, empty$/u);
  });

  it('says notes, a conflict and the answer to a check', () => {
    const view = viewAfter((board, [first, second]) => {
      const peer = board
        .view()
        .cells.find((cell) => cell.row === first?.row && cell.digit !== null);

      board.place(first as Position, peer?.digit ?? 0);
      board.check(first as Position);
      board.writeMark(second as Position, 4);
      board.writeMark(second as Position, 2);
    });
    const [first, second] = open(viewAfter()) as [Position, Position];

    render(Board, { view });

    expect(cellAt(first)).toHaveAccessibleName(/, \d, conflicts, checked wrong$/u);
    expect(cellAt(second)).toHaveAccessibleName(/, notes 2 4$/u);
  });

  it('says a digit checked right', () => {
    const [first] = open(viewAfter()) as [Position];
    const view = viewAfter((board) => {
      board.place(first, puzzle().answer(first));
      board.check(first);
    });

    render(Board, { view });

    expect(cellAt(first)).toHaveAccessibleName(/, \d, checked right$/u);
  });

  it('reports the selected cell pressed, and no other', () => {
    const selected = { row: 4, column: 7 };

    render(Board, { view: viewAfter(), selected });

    expect(screen.getAllByRole('button', { pressed: true })).toEqual([cellAt(selected)]);
  });

  it('is one tab stop: the first cell until one is selected, and that cell after', async () => {
    const view = viewAfter();
    const { rerender } = render(Board, { view });
    const stops = (): Element[] => [...document.querySelectorAll('[tabindex="0"]')];

    expect(stops()).toEqual([cellAt({ row: 1, column: 1 })]);

    await rerender({ view, selected: { row: 5, column: 5 } });

    expect(stops()).toEqual([cellAt({ row: 5, column: 5 })]);
  });

  it('selects the cell that is pressed', async () => {
    const onselect = vi.fn();

    render(Board, { view: viewAfter(), onselect });
    await userEvent.click(cellAt({ row: 3, column: 8 }));

    expect(onselect).toHaveBeenLastCalledWith({ row: 3, column: 8 });
  });

  it.each([
    ['ArrowRight', { row: 5, column: 6 }],
    ['ArrowLeft', { row: 5, column: 4 }],
    ['ArrowUp', { row: 4, column: 5 }],
    ['ArrowDown', { row: 6, column: 5 }]
  ])('moves one cell with %s, and selects where it lands', async (key, landed) => {
    const onselect = vi.fn();

    render(Board, { view: viewAfter(), onselect });
    cellAt({ row: 5, column: 5 }).focus();
    await userEvent.keyboard(`{${key}}`);

    expect(cellAt(landed)).toHaveFocus();
    expect(onselect).toHaveBeenLastCalledWith(landed);
  });

  it.each([
    ['ArrowLeft', { row: 1, column: 1 }],
    ['ArrowUp', { row: 1, column: 1 }],
    ['ArrowRight', { row: 9, column: 9 }],
    ['ArrowDown', { row: 9, column: 9 }]
  ])('stops at the edge of the grid with %s', async (key, corner) => {
    render(Board, { view: viewAfter() });
    cellAt(corner).focus();
    await userEvent.keyboard(`{${key}}`);

    expect(cellAt(corner)).toHaveFocus();
  });

  it('leaves a key that is not an arrow, and an arrow held with a modifier, alone', async () => {
    render(Board, { view: viewAfter() });
    cellAt({ row: 5, column: 5 }).focus();
    await userEvent.keyboard('5{Alt>}{ArrowLeft}{/Alt}');

    expect(cellAt({ row: 5, column: 5 })).toHaveFocus();
  });
});
