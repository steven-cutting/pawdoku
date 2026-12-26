import { createFakeKeys } from '@steven-cutting/biscuit-games';
import type { FakeKeys } from '@steven-cutting/biscuit-games';
import type { Position } from '@steven-cutting/pawdoku-wasm';
import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { readyEngine } from './engine';
import { open, puzzle, SEED } from './puzzle';
import Play from '../src/lib/components/Play.svelte';
import { createGame } from '../src/lib/game/game.svelte';
import type { Game } from '../src/lib/game/game.svelte';
import { KEPT_KEY } from '../src/lib/game/kept';
import { createFakeRandom } from '../src/lib/ports/random';
import { createFakeStorage } from '../src/lib/ports/storage';

/*
 * The Play surface, handed a real game on fake ports and a fake keyboard.
 *
 * What is held here is the wiring: that each state the game is in reaches the
 * page as words and controls, and that each control and each typed key reaches
 * the game. The rules themselves are held where they live, in `game.test.ts`.
 */

beforeAll(readyEngine);

const games: Game[] = [];

afterEach(() => {
  for (const game of games.splice(0)) {
    game.close();
  }
});

function arrive(kept?: string): { game: Game; keys: FakeKeys } {
  const game = createGame({
    storage: createFakeStorage(kept === undefined ? {} : { [KEPT_KEY]: kept }),
    random: createFakeRandom([0], [SEED])
  });
  const keys = createFakeKeys();

  games.push(game);
  game.resume();
  render(Play, { game, keys });

  return { game, keys };
}

/** Arrives, and starts a puzzle of the tier offered. */
async function begin(): Promise<{ game: Game; keys: FakeKeys; cells: Position[] }> {
  const arrived = arrive();

  await userEvent.click(screen.getByRole('button', { name: 'Start puzzle' }));

  if (arrived.game.view === null) {
    throw new Error('starting a puzzle put none in play');
  }

  return { ...arrived, cells: open(arrived.game.view) };
}

function cell({ row, column }: Position): HTMLElement {
  return screen.getByRole('button', {
    name: new RegExp(`^Row ${String(row)}, column ${String(column)},`, 'u')
  });
}

const board = (): HTMLElement | null => screen.queryByRole('group', { name: 'Board' });

describe('before the game arrives', () => {
  it('says it is loading, under the game’s heading', () => {
    render(Play);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('biscuit games / pawdoku');
    expect(within(screen.getByRole('main')).getByText('Loading…')).toBeInTheDocument();
  });

  it('says so when the engine could not be loaded', () => {
    render(Play, { failed: true });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Pawdoku could not load its puzzle engine. Reload the page to try again.'
    );
  });
});

describe('with no puzzle in play', () => {
  it('offers a new puzzle and nothing to play on', () => {
    arrive();

    expect(screen.getByRole('button', { name: 'Start puzzle' })).toBeInTheDocument();
    expect(board()).toBeNull();
    expect(screen.queryByRole('button', { name: 'New puzzle' })).toBeNull();
  });

  it('says a kept game could not be reopened, until that is dismissed', async () => {
    arrive('not a game');

    const said = 'The game kept on this device could not be reopened, so it has been cleared.';

    expect(screen.getByText(said)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start puzzle' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(screen.queryByText(said)).toBeNull();
  });
});

describe('a puzzle in play', () => {
  it('is started from the tier offered, and says which tier it is', async () => {
    await begin();

    expect(board()).toBeInTheDocument();
    expect(screen.getByText('Tier 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start puzzle' })).toBeNull();
  });

  it('enters the digit pressed on screen in the cell selected', async () => {
    const { cells } = await begin();
    const [first] = cells as [Position];

    await userEvent.click(cell(first));
    await userEvent.click(screen.getByRole('button', { name: '5' }));

    expect(cell(first)).toHaveAccessibleName(/, 5(?:,|$)/u);
    expect(cell(first)).toHaveAttribute('aria-pressed', 'true');
  });

  it('enters a typed digit as the key on screen does, and erases with either erasing key', async () => {
    const { cells, keys } = await begin();
    const [first] = cells as [Position];

    await userEvent.click(cell(first));

    expect(keys.press({ key: '5' })).toBe(true);
    await expect.poll(() => cell(first).getAttribute('aria-label')).toMatch(/, 5(?:,|$)/u);

    expect(keys.press({ key: 'Backspace' })).toBe(true);
    await expect.poll(() => cell(first).getAttribute('aria-label')).toMatch(/, empty$/u);

    keys.press({ key: '6' });
    expect(keys.press({ key: 'Delete' })).toBe(true);
    await expect.poll(() => cell(first).getAttribute('aria-label')).toMatch(/, empty$/u);
  });

  it('claims no key that is not a digit or an erasure', async () => {
    const { keys } = await begin();

    expect(keys.press({ key: '0' })).toBe(false);
    expect(keys.press({ key: 'a' })).toBe(false);
  });

  it('writes notes once the entry mode is notes', async () => {
    const { cells } = await begin();
    const [first] = cells as [Position];

    await userEvent.click(cell(first));
    await userEvent.click(screen.getByRole('switch', { name: 'Notes' }));
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    await userEvent.click(screen.getByRole('button', { name: '7' }));

    expect(cell(first)).toHaveAccessibleName(/, notes 2 7$/u);
  });

  it('erases, undoes and redoes from the keys on screen', async () => {
    const { cells } = await begin();
    const [first] = cells as [Position];

    await userEvent.click(cell(first));
    await userEvent.click(screen.getByRole('button', { name: '5' }));
    await userEvent.click(screen.getByRole('button', { name: 'Erase' }));

    expect(cell(first)).toHaveAccessibleName(/, empty$/u);

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(cell(first)).toHaveAccessibleName(/, 5(?:,|$)/u);

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Redo' }));

    expect(cell(first)).toHaveAccessibleName(/, 5(?:,|$)/u);
  });

  it('announces the answer to a check, and shows it on the cell', async () => {
    const { cells } = await begin();
    const [first] = cells as [Position];
    const digit = puzzle().answer(first);

    await userEvent.click(cell(first));
    await userEvent.click(screen.getByRole('button', { name: String(digit) }));
    await userEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(
      screen.getByText(
        `Row ${String(first.row)}, column ${String(first.column)}: ${String(digit)} is right.`
      )
    ).toHaveAttribute('aria-live', 'polite');
    expect(cell(first)).toHaveAccessibleName(/, checked right$/u);
  });

  it('offers a new puzzle from the header, in a dialog that says what starting costs', async () => {
    const { game, keys } = await begin();
    const before = game.view;

    await userEvent.click(screen.getByRole('button', { name: 'New puzzle' }));

    const dialog = screen.getByRole('dialog', { name: 'New puzzle' });

    expect(dialog).toHaveTextContent('Starting a new puzzle replaces the one in play.');
    // What is typed while the dialog is open is not for the board behind it.
    expect(keys.press({ key: '5' })).toBe(false);

    await userEvent.click(within(dialog).getByRole('radio', { name: '1' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start puzzle' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Tier 1')).toBeInTheDocument();
    expect(game.view).not.toEqual(before);
  });

  it('keeps the puzzle in play when the dialog is closed', async () => {
    const { game } = await begin();
    const before = game.view;

    await userEvent.click(screen.getByRole('button', { name: 'New puzzle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(game.view).toBe(before);
  });
});

describe('a solved puzzle', () => {
  it('says so, still shows its board, takes no entry and offers a new puzzle', async () => {
    const { game, keys, cells } = await begin();

    for (const position of cells) {
      game.select(position);
      game.enter(puzzle().answer(position));
    }

    await expect.poll(() => screen.queryByRole('group', { name: 'Keys' })).toBeNull();

    expect(within(screen.getByRole('main')).getAllByText('Solved.')).not.toHaveLength(0);
    expect(board()).toBeInTheDocument();
    expect(keys.listening).toBe(0);

    await userEvent.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'New puzzle' })
    );

    expect(screen.getByRole('dialog', { name: 'New puzzle' })).not.toHaveTextContent(
      'replaces the one in play'
    );
  });
});
