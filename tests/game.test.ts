import type { Position } from '@steven-cutting/pawdoku-wasm';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { readyEngine } from './engine';
import { given, open, puzzle, SEED, TIER } from './puzzle';
import { FIRST_TIER } from '../src/lib/config';
import { cellAt } from '../src/lib/game/cells';
import { createGame } from '../src/lib/game/game.svelte';
import type { Game } from '../src/lib/game/game.svelte';
import { KEPT_KEY } from '../src/lib/game/kept';
import { createFakeRandom } from '../src/lib/ports/random';
import { createFakeStorage } from '../src/lib/ports/storage';
import type { StoragePort } from '../src/lib/ports/storage';

/*
 * The game, played through the real engine on fake ports.
 *
 * Nothing here fakes the engine. What the game promises is which of the
 * board's operations it asks and when, and the only honest evidence of that is
 * the board the engine hands back.
 */

beforeAll(readyEngine);

const games: Game[] = [];

/** A game on fakes, drawing the fixture's seed, closed when its test ends. */
function play(storage: StoragePort = createFakeStorage()): Game {
  const game = createGame({ storage, random: createFakeRandom([0], [SEED]) });

  games.push(game);

  return game;
}

afterEach(() => {
  for (const game of games.splice(0)) {
    game.close();
  }
});

/** A started game with its first open cell selected. */
function started(storage?: StoragePort): { game: Game; cell: Position } {
  const game = play(storage);

  game.start(TIER);

  const cell = open(view(game))[0] as Position;

  game.select(cell);

  return { game, cell };
}

function view(game: Game): NonNullable<Game['view']> {
  if (game.view === null) {
    throw new Error('no puzzle is in play');
  }

  return game.view;
}

function at(game: Game, position: Position): ReturnType<typeof cellAt> {
  return cellAt(view(game), position);
}

/** Enters the solution's digit in every open cell but the ones left out. */
function solve(game: Game, leave = 0): Position[] {
  const cells = open(view(game));
  const left = cells.splice(cells.length - leave, leave);

  for (const cell of cells) {
    game.select(cell);
    game.enter(puzzle().answer(cell));
  }

  return left;
}

describe('before a puzzle is started', () => {
  it('holds no board, offers the first tier and offers nothing else', () => {
    const game = play();

    expect(game.view).toBeNull();
    expect(game.tier).toBe(FIRST_TIER);
    expect(game.solved).toBe(false);
    expect(game.offers).toEqual({
      digit: false,
      erase: false,
      check: false,
      undo: false,
      redo: false
    });
  });

  it('asks nothing of a board it does not hold', () => {
    const game = play();

    game.select({ row: 1, column: 1 });
    game.enter(5);
    game.erase();
    game.check();
    game.undo();
    game.redo();

    expect(game.view).toBeNull();
    expect(game.announcement).toBeNull();
  });
});

describe('starting a puzzle', () => {
  it('opens the engine’s board on the puzzle the drawn seed makes', () => {
    const game = play();

    game.start(TIER);

    const givens = view(game).cells.filter((cell) => cell.is_given);

    expect(view(game).cells).toHaveLength(81);
    expect(givens.map(({ row, column, digit }) => ({ row, column, digit }))).toEqual(
      puzzle().givens.map(({ position, digit }) => ({ ...position, digit }))
    );
    expect(game.tier).toBe(TIER);
  });

  it('begins with no cell selected and entry in digits', () => {
    const { game } = started();

    game.setNotes(true);
    game.start('One');

    expect(game.selected).toBeNull();
    expect(game.notes).toBe(false);
    expect(game.tier).toBe('One');
  });

  it('writes the game to the device, with what replays its puzzle', () => {
    const storage = createFakeStorage();

    play(storage).start(TIER);

    expect(JSON.parse(storage.read(KEPT_KEY) ?? '')).toMatchObject({
      schema: 1,
      origin: {
        tier: TIER,
        seed: String(SEED),
        generation_version: 'generation-1',
        random_version: 'seeded-stream-1'
      },
      record: { version: 'record-1' }
    });
  });
});

describe('what is offered', () => {
  it('is nothing of a cell until one is selected', () => {
    const game = play();

    game.start(TIER);

    expect(game.offers).toMatchObject({ digit: false, erase: false, check: false });
  });

  it('is a digit, and no erasure or check, on an empty cell', () => {
    const { game } = started();

    expect(game.offers).toEqual({
      digit: true,
      erase: false,
      check: false,
      undo: false,
      redo: false
    });
  });

  it('is nothing on a given', () => {
    const { game } = started();

    game.select(given(view(game)));

    expect(game.offers).toMatchObject({ digit: false, erase: false, check: false });
  });

  it('is erasure and a check on a digit of the player’s own', () => {
    const { game } = started();

    game.enter(5);

    expect(game.offers).toMatchObject({ digit: true, erase: true, check: true, undo: true });
  });

  it('is no note on a cell that holds a digit', () => {
    const { game } = started();

    game.enter(5);
    game.setNotes(true);

    expect(game.offers.digit).toBe(false);
  });
});

describe('entry', () => {
  it('places a digit in the selected cell and in no other', () => {
    const { game, cell } = started();
    const before = view(game).cells;

    game.enter(5);

    expect(at(game, cell).digit).toBe(5);
    expect(
      view(game).cells.filter((now, index) => now.digit !== before[index]?.digit)
    ).toHaveLength(1);
  });

  it('asks nothing when the standing digit is entered again', () => {
    const { game } = started();

    game.enter(5);
    game.enter(5);

    expect(view(game).moves).toHaveLength(1);
  });

  it('replaces a digit of the player’s own with another', () => {
    const { game, cell } = started();

    game.enter(5);
    game.enter(6);

    expect(at(game, cell).digit).toBe(6);
  });

  it('asks nothing of a given', () => {
    const { game } = started();
    const target = given(view(game));
    const standing = at(game, target).digit;

    game.select(target);
    game.enter(standing === 5 ? 6 : 5);
    game.erase();
    game.check();

    expect(at(game, target).digit).toBe(standing);
    expect(view(game).moves).toHaveLength(0);
    expect(view(game).checks).toHaveLength(0);
  });

  it('writes a mark in notes mode, and strikes one the note already holds', () => {
    const { game, cell } = started();

    game.setNotes(true);
    game.enter(1);
    game.enter(9);

    expect(at(game, cell).note).toEqual([1, 9]);

    game.enter(1);

    expect(at(game, cell).note).toEqual([9]);
    expect(at(game, cell).digit).toBeNull();
  });

  it('erases a digit of the player’s own', () => {
    const { game, cell } = started();

    game.enter(5);
    game.erase();

    expect(at(game, cell).digit).toBeNull();
  });

  it('undoes and redoes as the board does', () => {
    const { game, cell } = started();

    game.enter(5);
    game.undo();

    expect(at(game, cell).digit).toBeNull();
    expect(game.offers).toMatchObject({ undo: false, redo: true });

    game.redo();

    expect(at(game, cell).digit).toBe(5);
    expect(game.offers).toMatchObject({ undo: true, redo: false });
  });

  it('shows a digit a peer also holds as conflicting, as the board says', () => {
    const { game, cell } = started();
    const peer = view(game).cells.find((other) => other.row === cell.row && other.digit !== null);

    game.enter(peer?.digit ?? 0);

    expect(at(game, cell).is_conflicting).toBe(true);
  });
});

describe('a check', () => {
  it('is answered in words, naming the cell and the digit', () => {
    const { game, cell } = started();
    const place = `Row ${String(cell.row)}, column ${String(cell.column)}`;
    const right = puzzle().answer(cell);
    const wrong = puzzle().mistake(cell);

    game.enter(wrong);
    game.check();

    expect(game.announcement).toEqual({
      message: `${place}: ${String(wrong)} is wrong.`,
      sequence: 1
    });

    game.enter(right);
    game.check();

    expect(game.announcement).toEqual({
      message: `${place}: ${String(right)} is right.`,
      sequence: 2
    });
    expect(view(game).checks).toHaveLength(2);
  });

  it('is told apart from the same answer given again', () => {
    const { game } = started();

    game.enter(5);
    game.check();
    game.check();

    expect(game.announcement?.sequence).toBe(2);
  });
});

describe('a solved puzzle', () => {
  it('is said when the last digit goes in, and offers no entry after', () => {
    const { game } = started();
    const [last] = solve(game, 1) as [Position];

    expect(game.solved).toBe(false);

    game.select(last);
    game.enter(puzzle().answer(last));

    expect(game.solved).toBe(true);
    expect(game.announcement?.message).toBe('Solved.');
    expect(game.offers).toEqual({
      digit: false,
      erase: false,
      check: false,
      undo: false,
      redo: false
    });

    game.enter(puzzle().mistake(last));
    game.erase();
    game.undo();

    expect(at(game, last).digit).toBe(puzzle().answer(last));
  });
});

describe('arriving at a kept game', () => {
  it('finds nothing where nothing was kept', () => {
    const game = play();

    game.resume();

    expect(game.view).toBeNull();
    expect(game.lost).toBe(false);
  });

  it('goes on from where play stood: digits, notes, moves, undone moves and checks', () => {
    const storage = createFakeStorage();
    const game = play(storage);

    game.start('Two');

    const [first, second] = open(view(game)) as [Position, Position];

    game.select(first);
    game.enter(5);
    game.check();
    game.select(second);
    game.setNotes(true);
    game.enter(3);
    game.undo();

    const again = play(storage);

    again.resume();

    expect(again.view).toEqual(game.view);
    expect(again.tier).toBe('Two');
    expect(again.offers).toMatchObject({ undo: true, redo: true });
  });

  it('keeps neither the selection nor the entry mode', () => {
    const storage = createFakeStorage();
    const { game } = started(storage);

    game.setNotes(true);

    const again = play(storage);

    again.resume();

    expect(again.selected).toBeNull();
    expect(again.notes).toBe(false);
  });

  it('finds a solved puzzle solved, and does not say so again', () => {
    const storage = createFakeStorage();
    const { game } = started(storage);

    solve(game);

    const again = play(storage);

    again.resume();

    expect(again.solved).toBe(true);
    expect(again.announcement).toBeNull();
  });

  it.each<[string, (kept: Record<string, unknown>) => unknown]>([
    ['is not this schema’s', (kept) => ({ ...kept, schema: 0 })],
    ['names no tier of the five', (kept) => ({ ...kept, origin: { tier: 'Six' } })],
    [
      'holds a record of another format version',
      (kept) => ({ ...kept, record: { ...(kept['record'] as object), version: 'record-0' } })
    ],
    ['holds no record', (kept) => ({ ...kept, record: null })]
  ])('discards a kept value that %s, and says so once', (_, spoil) => {
    const storage = createFakeStorage();

    play(storage).start(TIER);
    storage.write(
      KEPT_KEY,
      JSON.stringify(spoil(JSON.parse(storage.read(KEPT_KEY) ?? '') as Record<string, unknown>))
    );

    const game = play(storage);

    game.resume();

    expect(game.view).toBeNull();
    expect(game.lost).toBe(true);
    expect(storage.read(KEPT_KEY)).toBeNull();

    game.acknowledgeLost();

    expect(game.lost).toBe(false);
  });

  it('discards text that is not a kept game at all', () => {
    const storage = createFakeStorage({ [KEPT_KEY]: 'not a game' });
    const game = play(storage);

    game.resume();

    expect(game.lost).toBe(true);
    expect(storage.read(KEPT_KEY)).toBeNull();
  });

  it('stops saying a game was discarded once a new puzzle is started', () => {
    const game = play(createFakeStorage({ [KEPT_KEY]: 'not a game' }));

    game.resume();
    game.start(TIER);

    expect(game.lost).toBe(false);
    expect(game.view).not.toBeNull();
  });
});
