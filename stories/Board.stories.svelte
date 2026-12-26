<script module lang="ts">
  import type { Position } from '@steven-cutting/pawdoku-wasm';
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { expect, within } from 'storybook/test';

  import Board from '../src/lib/components/Board.svelte';
  import { MINIMUM_TOUCH_TARGET, NARROWEST_SUPPORTED_WIDTH, SIDE } from '../src/lib/config';
  import { loadEngine } from '../src/lib/game/engine';
  import { open, puzzle, viewAfter } from '../tests/puzzle';

  // The gutters `.shell` gives the page at every width, so a frame here leaves
  // the board exactly the room the page does.
  const SHELL_GUTTER = '1rem';
  const FRAME_WIDTH = `${String(NARROWEST_SUPPORTED_WIDTH)}px`;

  const OVERVIEW = [
    'The board: the engine’s eighty-one cells, each a named control. It draws the view it is',
    'handed and decides nothing; the one thing it asks of the player is which cell is selected.',
    '',
    'Governing surface: `Puzzle` in `docs/specs/pawdoku.allium`, and `Play` for the figures.',
    '',
    '- `EveryStateIsToldInWords` — every cell’s name says its row and column, what it holds,',
    '  and given, conflicts, checked right or checked wrong where each applies. The selected',
    '  cell reports itself pressed. None is carried by colour alone: a given differs in weight',
    '  and ground, and the other three each carry a glyph.',
    '- `TypedKeysAnswerAsTheKeysOnScreenDo` — the arrow keys move within the board, which is',
    '  one tab stop.',
    '- `EveryFigureHoldsAtTheNarrowestWidth` — a row of nine cannot give every cell the touch',
    '  target across at the narrowest width, so each keeps it top to bottom, the row divides',
    '  equally and keeps a gap. The third story measures that.',
    '',
    'Every board here is the engine’s, made from a fixed seed and played into its state.'
  ].join('\n');

  const { Story } = defineMeta({
    title: 'Play/Board',
    component: Board,
    tags: ['autodocs'],
    parameters: { docs: { description: { component: OVERVIEW } } }
  });

  /** One of each state a cell shows, in the first open cells of the fixture. */
  function everyState(): { view: ReturnType<typeof viewAfter>; cells: Position[] } {
    const view = viewAfter((board, [conflicting, right, wrong, noted]) => {
      const peer = board
        .view()
        .cells.find((cell) => cell.row === conflicting?.row && cell.digit !== null);

      board.place(conflicting as Position, peer?.digit ?? 0);
      board.place(right as Position, puzzle().answer(right as Position));
      board.check(right as Position);
      board.place(wrong as Position, puzzle().mistake(wrong as Position));
      board.check(wrong as Position);
      board.writeMark(noted as Position, 2);
      board.writeMark(noted as Position, 7);
    });

    return { view, cells: open(viewAfter()) };
  }

  function named(canvasElement: HTMLElement, { row, column }: Position): Promise<HTMLElement> {
    return within(canvasElement).findByRole('button', {
      name: new RegExp(`^Row ${String(row)}, column ${String(column)},`, 'u')
    });
  }
</script>

<Story
  name="A puzzle as it is set"
  play={async ({ canvasElement }) => {
    const cells = await within(canvasElement).findAllByRole('button');

    await expect(cells).toHaveLength(SIDE * SIDE);
    await expect(cells.filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
    await expect(within(canvasElement).queryAllByRole('button', { pressed: true })).toHaveLength(0);
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Board view={viewAfter()} />
    {/await}
  {/snippet}
</Story>

<Story
  name="Every state a cell shows"
  play={async ({ canvasElement }) => {
    // Puzzle.@guarantee EveryStateIsToldInWords
    const [conflicting, right, wrong, noted, selected] = everyState().cells as [
      Position,
      Position,
      Position,
      Position,
      Position
    ];

    await expect(await named(canvasElement, conflicting)).toHaveAccessibleName(/conflicts$/u);
    await expect(await named(canvasElement, right)).toHaveAccessibleName(/checked right$/u);
    await expect(await named(canvasElement, wrong)).toHaveAccessibleName(/checked wrong$/u);
    await expect(await named(canvasElement, noted)).toHaveAccessibleName(/notes 2 7$/u);
    await expect(await named(canvasElement, selected)).toHaveAttribute('aria-pressed', 'true');

    // Not by colour alone: each of the three carries a glyph, and an empty cell none.
    await expect((await named(canvasElement, conflicting)).querySelector('svg')).not.toBeNull();
    await expect((await named(canvasElement, right)).querySelector('svg')).not.toBeNull();
    await expect((await named(canvasElement, wrong)).querySelector('svg')).not.toBeNull();
    await expect((await named(canvasElement, selected)).querySelector('svg')).toBeNull();
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      {@const { view, cells } = everyState()}
      <Board {view} selected={cells[4]} />
    {/await}
  {/snippet}
</Story>

<!--
  The board at the narrowest width the specification supports, inside the
  gutters the page gives it. Nine cells cannot each be the touch target across
  here, which is the shape `EveryFigureHoldsAtTheNarrowestWidth` names.
-->
<Story
  name="At the narrowest supported width"
  parameters={{ docs: { story: { inline: false } } }}
  play={async ({ canvasElement }) => {
    // Play.@guarantee EveryFigureHoldsAtTheNarrowestWidth
    const cells = await within(canvasElement).findAllByRole('button');
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]');

    if (frame === null) {
      throw new Error('This story has no frame to measure the board against');
    }

    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);

    const boxes = cells.map((cell) => cell.getBoundingClientRect());
    const width = boxes[0]?.width ?? 0;

    for (const [index, box] of boxes.entries()) {
      await expect(box.height).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
      // Divides its width equally.
      await expect(Math.abs(box.width - width)).toBeLessThan(0.5);

      // Keeps a gap from the cell before it in the row.
      const before = index % SIDE === 0 ? undefined : boxes[index - 1];

      if (before !== undefined) {
        await expect(box.left - before.right).toBeGreaterThan(0);
      }
    }
  }}
>
  {#snippet template()}
    <div data-frame style="inline-size: {FRAME_WIDTH}; padding-inline: {SHELL_GUTTER}">
      {#await loadEngine() then}
        {@const { view, cells } = everyState()}
        <Board {view} selected={cells[4]} />
      {/await}
    </div>
  {/snippet}
</Story>

<!-- Given the room, every cell meets the figure outright and is square. -->
<Story
  name="Where the row has the room"
  play={async ({ canvasElement }) => {
    for (const cell of await within(canvasElement).findAllByRole('button')) {
      const box = cell.getBoundingClientRect();

      await expect(box.width).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
      await expect(Math.abs(box.height - box.width)).toBeLessThan(0.5);
    }
  }}
>
  {#snippet template()}
    <div style="inline-size: 32rem">
      {#await loadEngine() then}
        <Board view={viewAfter()} />
      {/await}
    </div>
  {/snippet}
</Story>

<Story name="Dark theme" globals={{ theme: 'dark' }}>
  {#snippet template()}
    {#await loadEngine() then}
      {@const { view, cells } = everyState()}
      <Board {view} selected={cells[4]} />
    {/await}
  {/snippet}
</Story>

<Story name="High contrast" globals={{ highContrast: 'on' }}>
  {#snippet template()}
    {#await loadEngine() then}
      {@const { view, cells } = everyState()}
      <Board {view} selected={cells[4]} />
    {/await}
  {/snippet}
</Story>
