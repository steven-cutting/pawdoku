<script lang="ts">
  import { Icon } from '@steven-cutting/biscuit-games';
  import type { BoardView, Position } from '@steven-cutting/pawdoku-wasm';

  import { BOX_SIDE, SIDE } from '$lib/config';
  import { answerFor, cellName, DIGITS, samePosition } from '$lib/game/cells';

  /**
   * The board: the engine's eighty-one cells, each one a control.
   *
   * It draws what the view says and decides nothing. Which digit conflicts,
   * which is given and what a check answered are all read off the view, and
   * `cellName` puts them into the words `EveryStateIsToldInWords` asks for.
   * The one thing asked of the player here is which cell is selected, and the
   * answer goes up through `onselect`.
   *
   * The cells are buttons in row order, which is the order they are read in,
   * and one of them is the board's single tab stop: the selected cell, or the
   * first until there is one. The arrow keys move focus within the board, and
   * a cell that takes focus is selected, so the keyboard and the pointer
   * select the same way. A cell reports itself pressed rather than selected
   * because that is the state a button has.
   *
   * The boxes are drawn with a spacer track rather than a margin. A margin
   * would be taken out of the cell beside it, and the cells of a row have to
   * divide its width equally: at the narrowest supported width a row cannot
   * give nine cells the touch target across, so each keeps it top to bottom
   * and the row shares the width, which is the shape
   * `EveryFigureHoldsAtTheNarrowestWidth` allows it.
   */
  let {
    view,
    selected = null,
    onselect
  }: {
    view: BoardView;
    selected?: Position | null;
    onselect?: (position: Position) => void;
  } = $props();

  const STEPS = new Map<string, Position>([
    ['ArrowUp', { row: -1, column: 0 }],
    ['ArrowDown', { row: 1, column: 0 }],
    ['ArrowLeft', { row: 0, column: -1 }],
    ['ArrowRight', { row: 0, column: 1 }]
  ]);

  /** The grid line a row or column starts on, a spacer track past each box before it. */
  function track(index: number): number {
    return index + Math.floor((index - 1) / BOX_SIDE);
  }

  function within(index: number): number {
    return Math.min(SIDE, Math.max(1, index));
  }

  /** `TypedKeysAnswerAsTheKeysOnScreenDo`: one cell along, stopping at the grid's edge. */
  function step(event: KeyboardEvent & { currentTarget: HTMLButtonElement }, from: Position): void {
    const by = STEPS.get(event.key);

    if (by === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();

    const row = within(from.row + by.row);
    const column = within(from.column + by.column);
    const neighbour = event.currentTarget.parentElement?.children.item(
      (row - 1) * SIDE + column - 1
    );

    // Taking focus is what selects it, as it is for a cell reached any other way.
    if (neighbour instanceof HTMLElement) {
      neighbour.focus();
    }
  }
</script>

<div class="board" role="group" aria-label="Board">
  {#each view.cells as cell, index (index)}
    {@const answer = answerFor(view.checks, cell)}
    {@const position = { row: cell.row, column: cell.column }}
    {@const pressed = selected !== null && samePosition(selected, position)}
    <button
      type="button"
      class:given={cell.is_given}
      data-conflict={cell.is_conflicting ? '' : undefined}
      data-answer={answer}
      style:grid-row={track(cell.row)}
      style:grid-column={track(cell.column)}
      aria-label={cellName(cell, answer)}
      aria-pressed={pressed}
      tabindex={pressed || (selected === null && index === 0) ? 0 : -1}
      onclick={() => onselect?.(position)}
      onfocus={() => onselect?.(position)}
      onkeydown={(event) => {
        step(event, position);
      }}
    >
      {#if cell.digit !== null}
        {cell.digit}
      {:else if cell.note !== undefined && cell.note.length > 0}
        <span class="note">
          {#each DIGITS as digit (digit)}
            <span>{cell.note.includes(digit) ? digit : ''}</span>
          {/each}
        </span>
      {/if}
      {#if cell.is_conflicting}
        <span class="glyph conflict"><Icon name="circle-alert" size={11} /></span>
      {/if}
      {#if answer !== null}
        <span class="glyph answer"
          ><Icon name={answer === 'right' ? 'check' : 'x'} size={11} /></span
        >
      {/if}
    </button>
  {/each}
</div>

<style>
  .board {
    --cell-gap: 3px;

    display: grid;
    grid-template-columns:
      repeat(3, minmax(0, 1fr)) var(--cell-gap) repeat(3, minmax(0, 1fr))
      var(--cell-gap) repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(3, auto) var(--cell-gap) repeat(3, auto) var(--cell-gap) repeat(
        3,
        auto
      );
    gap: var(--cell-gap);
  }

  /*
   * Square where the row has the room, and never shorter than the touch target
   * where it has not: `min-block-size` outranks the ratio, so a narrow cell
   * grows taller rather than a short one being offered. The stretch is said
   * outright because a box with a ratio is otherwise not stretched to its
   * track, and would take its width from that height and overlap its
   * neighbour.
   */
  button {
    position: relative;
    display: grid;
    place-items: center;
    justify-self: stretch;
    aspect-ratio: 1;
    min-block-size: 44px;
    padding: 0;
    border: var(--rule-w) solid var(--rule-strong);
    border-radius: var(--radius-tile);
    background: transparent;
    color: var(--text);
    font-family: var(--font-board);
    font-size: var(--fs-board);
    font-weight: 400;
    line-height: 1;
    cursor: pointer;
  }

  /* A given differs in weight and ground, so it is told apart without colour. */
  .given {
    background: var(--surface-raised);
    font-weight: 700;
  }

  button[aria-pressed='true'] {
    border: var(--rule-w-strong) solid var(--text);
    box-shadow: inset 0 0 0 var(--rule-w-strong) var(--text);
  }

  /*
   * The three states take the platform's three result colours as its tiles
   * wear them, and each carries a glyph of its own in a corner. Where a
   * checked digit also conflicts, the cell shows both glyphs and the colour of
   * the answer, which is the one the player asked for.
   */
  button[data-conflict] {
    border-color: var(--result-present);
    background: var(--result-present-fill);
    color: var(--result-present);
  }

  button[data-answer='right'] {
    border-color: var(--result-exact);
    background: var(--result-exact-fill);
    color: var(--result-exact);
  }

  button[data-answer='wrong'] {
    border-color: var(--result-absent);
    background: transparent;
    color: var(--result-absent-text);
    text-decoration: line-through;
  }

  .glyph {
    position: absolute;
    inset-block-start: 1px;
    display: grid;
  }

  .conflict {
    inset-inline-start: 1px;
  }

  .answer {
    inset-inline-end: 1px;
  }

  .note {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    align-content: center;
    inline-size: 100%;
    color: var(--text-2);
    font-size: clamp(var(--fs-micro), 2.6vw, var(--fs-small));
    font-weight: 400;
    line-height: 1.15;
  }
</style>
