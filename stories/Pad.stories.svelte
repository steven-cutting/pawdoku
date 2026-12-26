<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { expect, fn, userEvent, within } from 'storybook/test';

  import Pad from '../src/lib/components/Pad.svelte';
  import { MINIMUM_TOUCH_TARGET, NARROWEST_SUPPORTED_WIDTH } from '../src/lib/config';
  import { DIGITS } from '../src/lib/game/cells';
  import type { Offers } from '../src/lib/game/game.svelte';

  const SHELL_GUTTER = '1rem';
  const FRAME_WIDTH = `${String(NARROWEST_SUPPORTED_WIDTH)}px`;

  const OVERVIEW = [
    'The keys on screen: nine digits, the four operations asked of the board, and the entry',
    'mode. Every key is the platform’s `Key`, and the switch its `Switch`.',
    '',
    'Governing surface: `Puzzle` in `docs/specs/pawdoku.allium`, and `Play` for the figures.',
    '',
    '- `OnlyWhatTheBoardOffersIsOffered` — the pad decides nothing. `offers` says which keys',
    '  answer, and a key that is not offered is shown unavailable and asks nothing.',
    '- `EntryGoesToTheSelectedCell` — the switch is the entry mode: off, a digit is placed;',
    '  on, it is written as a note.',
    '- `EveryFigureHoldsAtTheNarrowestWidth` — the nine digits are one row sharing the width.',
    '  At the narrowest width each keeps the touch target top to bottom and the row divides',
    '  equally; the four operations meet it both ways.'
  ].join('\n');

  const EVERYTHING: Offers = { digit: true, erase: true, check: true, undo: true, redo: true };
  const NOTHING: Offers = { digit: false, erase: false, check: false, undo: false, redo: false };

  const { Story } = defineMeta({
    title: 'Play/Pad',
    component: Pad,
    tags: ['autodocs'],
    parameters: { docs: { description: { component: OVERVIEW } } },
    args: {
      offers: EVERYTHING,
      notes: false,
      onenter: fn(),
      onerase: fn(),
      oncheck: fn(),
      onundo: fn(),
      onredo: fn(),
      onnotes: fn()
    }
  });
</script>

<Story
  name="Everything offered"
  play={async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: '5' }));
    await expect(args.onenter).toHaveBeenCalledTimes(1);
    await expect(args.onenter).toHaveBeenLastCalledWith(5);

    await userEvent.click(canvas.getByRole('button', { name: 'Check' }));
    await expect(args.oncheck).toHaveBeenCalledOnce();
  }}
/>

<!-- A given selected, or no cell at all, with nothing yet to undo. -->
<Story
  name="Nothing offered"
  args={{ offers: NOTHING }}
  play={async ({ args, canvasElement }) => {
    // Puzzle.@guarantee OnlyWhatTheBoardOffersIsOffered
    const keys = within(canvasElement).getAllByRole('button');

    await expect(keys).toHaveLength(DIGITS.length + 4);

    for (const key of keys) {
      await expect(key).toBeDisabled();
    }

    await expect(args.onenter).not.toHaveBeenCalled();
  }}
/>

<!-- A digit of the player's own selected, in notes mode: no note goes in a cell holding a digit. -->
<Story
  name="Notes mode on a cell holding a digit"
  args={{ notes: true, offers: { ...EVERYTHING, digit: false, redo: false } }}
  play={async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const notes = canvas.getByRole('switch', { name: 'Notes' });

    await expect(notes).toBeChecked();
    await expect(canvas.getByRole('button', { name: '5' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Erase' })).toBeEnabled();

    await userEvent.click(notes);
    await expect(args.onnotes).toHaveBeenCalledTimes(1);
    await expect(args.onnotes).toHaveBeenLastCalledWith(false);
  }}
/>

<Story
  name="At the narrowest supported width"
  parameters={{ docs: { story: { inline: false } } }}
  play={async ({ canvasElement }) => {
    // Play.@guarantee EveryFigureHoldsAtTheNarrowestWidth
    const canvas = within(canvasElement);
    const frame = canvasElement.querySelector<HTMLElement>('[data-frame]');

    if (frame === null) {
      throw new Error('This story has no frame to measure the pad against');
    }

    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);

    const digits = DIGITS.map((digit) =>
      canvas.getByRole('button', { name: String(digit) }).getBoundingClientRect()
    );
    const width = digits[0]?.width ?? 0;

    for (const [index, box] of digits.entries()) {
      await expect(box.height).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
      await expect(Math.abs(box.width - width)).toBeLessThan(0.5);

      const before = digits[index - 1];

      if (before !== undefined) {
        await expect(box.left - before.right).toBeGreaterThan(0);
      }
    }

    for (const name of ['Undo', 'Redo', 'Erase', 'Check']) {
      const box = canvas.getByRole('button', { name }).getBoundingClientRect();

      await expect(box.width).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
      await expect(box.height).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
    }
  }}
>
  {#snippet template(args)}
    <div data-frame style="inline-size: {FRAME_WIDTH}; padding-inline: {SHELL_GUTTER}">
      <Pad {...args} />
    </div>
  {/snippet}
</Story>

<Story name="Dark theme" globals={{ theme: 'dark' }} />
