import { Board, generateFromSeed } from '@steven-cutting/pawdoku-wasm';
import type { BoardCell, BoardView, Position, Tier } from '@steven-cutting/pawdoku-wasm';

import { cellAt, checkSaid } from './cells';
import { KEPT_KEY, parseKept, writeKept } from './kept';
import type { Origin } from './kept';
import { FIRST_TIER } from '$lib/config';
import type { RandomPort } from '$lib/ports/random';
import type { StoragePort } from '$lib/ports/storage';

/**
 * The game: `pawdoku.allium`'s `Game`, and the engine's board it plays on.
 *
 * Everything the specification decides for the game is decided here once and
 * read by the components: which cell entry goes to, whether a digit is placed
 * or written as a mark, what is offered, and when the game is written to the
 * device. Everything the engine decides stays the engine's. This holds one
 * `Board`, asks it for one of its seven operations, and redraws from the view
 * it gives back; it never works out a conflict, a solved puzzle or an undo of
 * its own.
 *
 * The ports arrive as arguments and the route is the only place they are
 * built, so the whole of this runs in a test with fakes and the real engine.
 */
export interface GamePorts {
  storage: StoragePort;
  random: RandomPort;
}

/** What the Puzzle surface offers now, each as `OnlyWhatTheBoardOffersIsOffered` states it. */
export interface Offers {
  digit: boolean;
  erase: boolean;
  check: boolean;
  undo: boolean;
  redo: boolean;
}

/** Something said aloud. The count tells two tellings of the same words apart. */
export interface Announcement {
  message: string;
  sequence: number;
}

export interface Game {
  /** The board as it stands, or null while no puzzle is in play. */
  readonly view: BoardView | null;
  /** The tier of the game in play, and until there is one the tier offered first. */
  readonly tier: Tier;
  readonly selected: Position | null;
  /** The entry mode: true while a digit pressed is written as a mark. */
  readonly notes: boolean;
  readonly solved: boolean;
  readonly offers: Offers;
  /** True from a kept game being discarded until the player has been told. */
  readonly lost: boolean;
  readonly announcement: Announcement | null;

  /*
   * Functions held as properties, not methods: none of them reads `this`, so a
   * component hands one straight to a child as a callback.
   */
  resume: () => void;
  start: (tier: Tier) => void;
  select: (position: Position) => void;
  setNotes: (notes: boolean) => void;
  enter: (digit: number) => void;
  erase: () => void;
  check: () => void;
  undo: () => void;
  redo: () => void;
  acknowledgeLost: () => void;
  /** Hands the board's memory back to the engine. Call once, when the page is left. */
  close: () => void;
}

const NOTHING_OFFERED: Offers = {
  digit: false,
  erase: false,
  check: false,
  undo: false,
  redo: false
};

export function createGame({ storage, random }: GamePorts): Game {
  /*
   * The board is the engine's memory, which no garbage collector sees, so it
   * is held here and freed exactly once: when another replaces it and when the
   * page is left. It is deliberately not reactive. What a component reads is
   * `view`, a plain value the board hands out after every operation.
   */
  let held: { board: Board; origin: Origin } | undefined;

  let view = $state.raw<BoardView | null>(null);
  let tier = $state<Tier>(FIRST_TIER);
  let selected = $state.raw<Position | null>(null);
  let notes = $state(false);
  let lost = $state(false);
  let announcement = $state.raw<Announcement | null>(null);

  const solved = $derived(view?.status === 'Solved');
  const cell = $derived<BoardCell | null>(
    view === null || selected === null ? null : cellAt(view, selected)
  );
  const offers = $derived.by<Offers>(() => {
    if (view === null || solved) {
      return NOTHING_OFFERED;
    }
    const playersDigit = cell !== null && cell.digit !== null && !cell.is_given;

    return {
      digit: cell !== null && !cell.is_given && (!notes || cell.digit === null),
      erase: playersDigit,
      check: playersDigit,
      undo: view.can_undo,
      redo: view.can_redo
    };
  });

  function say(message: string): void {
    announcement = { message, sequence: (announcement?.sequence ?? 0) + 1 };
  }

  /** Redraws from the board and writes the game to the device: `TheGameIsKept`. */
  function keep({ board, origin }: { board: Board; origin: Origin }): void {
    view = board.view();
    writeKept(storage, { origin, record: board.write() });
  }

  /** Puts a board in play in place of whatever was, as `StartPuzzle` leaves a game. */
  function open(board: Board, origin: Origin): void {
    held?.board.free();
    held = { board, origin };
    tier = origin.tier;
    selected = null;
    notes = false;
    keep(held);
  }

  /** Asks the board for one operation it offers, then redraws and keeps what that left. */
  function ask(offered: boolean, operation: (board: Board) => void): void {
    if (!offered || held === undefined) {
      return;
    }
    operation(held.board);
    keep(held);
    // Nothing is offered once the puzzle is solved, so this is the move that solved it.
    if (solved) {
      say('Solved.');
    }
  }

  /** The same, for the three operations that are asked of the selected cell. */
  function askOfSelected(
    offered: boolean,
    operation: (board: Board, target: Position) => void
  ): void {
    const target = selected;

    if (target !== null) {
      ask(offered, (board) => {
        operation(board, target);
      });
    }
  }

  return {
    get view() {
      return view;
    },
    get tier() {
      return tier;
    },
    get selected() {
      return selected;
    },
    get notes() {
      return notes;
    },
    get solved() {
      return solved;
    },
    get offers() {
      return offers;
    },
    get lost() {
      return lost;
    },
    get announcement() {
      return announcement;
    },

    /** `AKeptGameIsHadAgain`, and `AGameThatCannotBeHadAgainIsDiscardedAndSaid`. */
    resume() {
      const stored = storage.read(KEPT_KEY);

      if (stored === null) {
        return;
      }
      try {
        const kept = parseKept(stored);

        open(Board.reopen(kept.record), kept.origin);
      } catch {
        storage.remove(KEPT_KEY);
        lost = true;
      }
    },

    start(chosen) {
      const seed = random.seed();
      const made = generateFromSeed(chosen, seed);

      lost = false;
      open(Board.open(made.givens), {
        tier: chosen,
        seed: String(seed),
        generation_version: made.generation_version,
        random_version: made.random_version
      });
    },

    select(position) {
      selected = position;
    },

    setNotes(next) {
      notes = next;
    },

    /** `EntryGoesToTheSelectedCell`: a digit placed, or a mark written or struck. */
    enter(digit) {
      const standing = cell?.digit;
      const marked = cell?.note?.includes(digit);

      askOfSelected(offers.digit, (board, target) => {
        if (notes) {
          if (marked) {
            board.strikeMark(target, digit);
          } else {
            board.writeMark(target, digit);
          }
        } else if (standing !== digit) {
          // The standing digit entered again asks nothing, as Place would refuse it.
          board.place(target, digit);
        }
      });
    },

    erase() {
      askOfSelected(offers.erase, (board, target) => {
        board.erase(target);
      });
    },

    check() {
      askOfSelected(offers.check, (board, target) => {
        say(checkSaid(board.check(target)));
      });
    },

    undo() {
      ask(offers.undo, (board) => {
        board.undo();
      });
    },

    redo() {
      ask(offers.redo, (board) => {
        board.redo();
      });
    },

    acknowledgeLost() {
      lost = false;
    },

    close() {
      held?.board.free();
      held = undefined;
    }
  };
}
