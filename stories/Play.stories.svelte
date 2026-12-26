<script module lang="ts">
  import { createFakeKeys } from '@steven-cutting/biscuit-games';
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { expect, userEvent, waitFor, within } from 'storybook/test';

  import Play from '../src/lib/components/Play.svelte';
  import { NARROWEST_SUPPORTED_WIDTH } from '../src/lib/config';
  import { loadEngine } from '../src/lib/game/engine';
  import { createGame } from '../src/lib/game/game.svelte';
  import type { Game } from '../src/lib/game/game.svelte';
  import { KEPT_KEY } from '../src/lib/game/kept';
  import { createFakeRandom } from '../src/lib/ports/random';
  import { createFakeStorage } from '../src/lib/ports/storage';
  import { open, puzzle, SEED, TIER } from '../tests/puzzle';

  const FRAME_WIDTH = `${String(NARROWEST_SUPPORTED_WIDTH)}px`;

  const OVERVIEW = [
    'The Play surface: the platform’s chrome, the way to a puzzle, and the puzzle in play. It',
    'is the whole page below the document’s head, handed a game and a keyboard and reaching',
    'for neither.',
    '',
    'Governing surfaces: `Play` and `Puzzle` in `docs/specs/pawdoku.allium`.',
    '',
    '- `AGameThatCannotBeHadAgainIsDiscardedAndSaid` — told once, in words, with a new puzzle',
    '  offered beneath.',
    '- `ACheckIsAnsweredInWords` — the answer to a check and a solved puzzle are announced.',
    '- `TypedKeysAnswerAsTheKeysOnScreenDo` — digits and the two erasing keys, while a puzzle',
    '  is in play and unsolved.',
    '- `SolvedIsSaidAndFinal` — a solved puzzle keeps its board, loses its keys and offers a',
    '  new one.',
    '',
    'Every game here is a real one: the engine, on an in-memory store and a fixed seed, exactly',
    'as `tests/play.test.ts` builds it. Nothing a story does reaches this device’s storage.'
  ].join('\n');

  const { Story } = defineMeta({
    title: 'Play/Play',
    component: Play,
    tags: ['autodocs'],
    parameters: { docs: { description: { component: OVERVIEW }, story: { inline: false } } }
  });

  /** A game on fakes, having looked for a kept one. Call once the engine has loaded. */
  function arrive(kept?: string): Game {
    const game = createGame({
      storage: createFakeStorage(kept === undefined ? {} : { [KEPT_KEY]: kept }),
      random: createFakeRandom([0], [SEED])
    });

    game.resume();

    return game;
  }

  function started(): Game {
    const game = arrive();

    game.start(TIER);

    return game;
  }

  function solved(): Game {
    const game = started();

    for (const cell of game.view === null ? [] : open(game.view)) {
      game.select(cell);
      game.enter(puzzle().answer(cell));
    }

    return game;
  }
</script>

<!-- What the prerendered page shows, and a browser until the engine has loaded. -->
<Story
  name="Loading"
  play={async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Loading…')).toBeVisible();
  }}
/>

<Story
  name="The engine could not be loaded"
  args={{ failed: true }}
  play={async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toBeVisible();
  }}
/>

<Story
  name="No puzzle in play"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('button', { name: 'Start puzzle' })).toBeVisible();
    await expect(canvas.queryByRole('group', { name: 'Board' })).toBeNull();
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={arrive()} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>

<Story
  name="A kept game that could not be reopened"
  play={async ({ canvasElement }) => {
    // Play.@guarantee AGameThatCannotBeHadAgainIsDiscardedAndSaid
    const canvas = within(canvasElement);

    await expect(await canvas.findByText(/could not be reopened/u)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Start puzzle' })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await expect(canvas.queryByText(/could not be reopened/u)).toBeNull();
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={arrive('not a game')} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>

<Story
  name="A puzzle in play"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const empty = (await canvas.findAllByRole('button', { name: /, empty$/u }))[0];

    if (empty === undefined) {
      throw new Error('This puzzle has no empty cell to play in');
    }

    const place = (empty.getAttribute('aria-label') ?? '').replace(', empty', '');

    await userEvent.click(empty);
    await userEvent.click(canvas.getByRole('button', { name: '5' }));
    await expect(
      canvas.getByRole('button', { name: new RegExp(`^${place}, 5`, 'u') })
    ).toHaveAttribute('aria-pressed', 'true');

    // Puzzle.@guarantee ACheckIsAnsweredInWords
    await userEvent.click(canvas.getByRole('button', { name: 'Check' }));
    await expect(
      canvas.getByText(new RegExp(`^${place}: 5 is (?:right|wrong)\\.$`, 'u'))
    ).toHaveAttribute('aria-live', 'polite');
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={started()} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>

<Story
  name="A new puzzle offered over the one in play"
  play={async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'New puzzle' }));

    const dialog = await canvas.findByRole('dialog', { name: 'New puzzle' });

    await expect(dialog).toHaveTextContent('Starting a new puzzle replaces the one in play.');
    // The dialog arrives by a transition, so the button is waited for and not caught mid-way.
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Start puzzle' })).toBeVisible()
    );
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={started()} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>

<Story
  name="Solved"
  play={async ({ canvasElement }) => {
    // Puzzle.@guarantee SolvedIsSaidAndFinal
    const canvas = within(canvasElement);
    const main = within(await canvas.findByRole('main'));

    await expect(await main.findByRole('button', { name: 'New puzzle' })).toBeVisible();
    await expect(canvas.getByRole('group', { name: 'Board' })).toBeVisible();
    await expect(canvas.queryByRole('group', { name: 'Keys' })).toBeNull();
  }}
>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={solved()} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>

<!--
  The whole page at the narrowest width the specification supports. The frame
  has no gutters of its own: the page brings them.
-->
<Story
  name="At the narrowest supported width"
  parameters={{
    // The header collapses on the viewport, so the viewport is what is pinned.
    viewport: {
      viewports: {
        narrowest: {
          name: 'Narrowest supported',
          styles: { width: FRAME_WIDTH, height: '800px' }
        }
      },
      defaultViewport: 'narrowest'
    }
  }}
  play={async ({ canvasElement }) => {
    // Play.@guarantee EveryFigureHoldsAtTheNarrowestWidth: nothing scrolls sideways.
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]');

    await within(canvasElement).findByRole('group', { name: 'Board' });

    if (frame === null) {
      throw new Error('This story has no frame to measure the page against');
    }

    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  }}
>
  {#snippet template()}
    <div data-frame style="inline-size: {FRAME_WIDTH}">
      {#await loadEngine() then}
        <Play game={started()} keys={createFakeKeys()} />
      {/await}
    </div>
  {/snippet}
</Story>

<Story name="Dark theme" globals={{ theme: 'dark' }}>
  {#snippet template()}
    {#await loadEngine() then}
      <Play game={started()} keys={createFakeKeys()} />
    {/await}
  {/snippet}
</Story>
