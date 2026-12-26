<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { expect, fn, userEvent, within } from 'storybook/test';

  import NewPuzzle from '../src/lib/components/NewPuzzle.svelte';
  import { FIRST_TIER, MINIMUM_TOUCH_TARGET, NARROWEST_SUPPORTED_WIDTH } from '../src/lib/config';
  import { tierNumber } from '../src/lib/game/tiers';

  const SHELL_GUTTER = '1rem';
  const FRAME_WIDTH = `${String(NARROWEST_SUPPORTED_WIDTH)}px`;

  const OVERVIEW = [
    'The way to a puzzle: the five tiers by number, and a button that starts one. It is the',
    'page’s content while no puzzle is in play, and the body of the dialog the header opens',
    'while one is.',
    '',
    'Governing surface: `Play` in `docs/specs/pawdoku.allium`.',
    '',
    '- `APuzzleIsMadeOnTheDevice` — the tiers are offered by number, with `config.first_tier`',
    '  taken until the player has chosen one and the tier last started after that.',
    '- `ATierClaimsNothing` — the words under the control say what a tier is and stop there.',
    '  Nothing here calls a tier harder or easier than another.'
  ].join('\n');

  const { Story } = defineMeta({
    title: 'Play/NewPuzzle',
    component: NewPuzzle,
    tags: ['autodocs'],
    parameters: { docs: { description: { component: OVERVIEW } } },
    args: { tier: FIRST_TIER, onstart: fn() }
  });
</script>

<Story
  name="The first tier offered"
  play={async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('radio', { name: String(tierNumber(FIRST_TIER)) })).toBeChecked();

    await userEvent.click(canvas.getByRole('button', { name: 'Start puzzle' }));
    await expect(args.onstart).toHaveBeenCalledTimes(1);
    await expect(args.onstart).toHaveBeenLastCalledWith(FIRST_TIER);
  }}
/>

<Story
  name="Another tier chosen"
  play={async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('radio', { name: '5' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Start puzzle' }));

    await expect(args.onstart).toHaveBeenCalledTimes(1);
    await expect(args.onstart).toHaveBeenLastCalledWith('Five');
  }}
/>

<!-- After a game of another tier, that tier is the one taken. -->
<Story
  name="The tier last started"
  args={{ tier: 'One' }}
  play={async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('radio', { name: '1' })).toBeChecked();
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
      throw new Error('This story has no frame to measure the form against');
    }

    await expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);

    // A radio is drawn by the segment that labels it, which is what a finger meets.
    const targets = [
      ...canvas.getAllByRole('radio').map((radio) => radio.closest('label')),
      canvas.getByRole('button', { name: 'Start puzzle' })
    ];

    for (const target of targets) {
      const box = target?.getBoundingClientRect();

      await expect(box?.width).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
      await expect(box?.height).toBeGreaterThanOrEqual(MINIMUM_TOUCH_TARGET);
    }
  }}
>
  {#snippet template(args)}
    <div data-frame style="inline-size: {FRAME_WIDTH}; padding-inline: {SHELL_GUTTER}">
      <NewPuzzle {...args} />
    </div>
  {/snippet}
</Story>

<Story name="Dark theme" globals={{ theme: 'dark' }} />
