<script lang="ts">
  import { Button, SegmentedControl } from '@steven-cutting/biscuit-games';
  import type { Tier } from '@steven-cutting/pawdoku-wasm';

  import { tierNumber, TIERS } from '$lib/game/tiers';

  /**
   * The way to a puzzle: a tier, and a button that starts one.
   *
   * The five tiers are offered by number, with the tier handed in taken
   * already, so one press starts a puzzle. `ATierClaimsNothing` is why the
   * words under the control say what a tier is and stop short of saying how
   * its puzzles solve.
   *
   * The same form is the page's content while no puzzle is in play and the
   * body of a dialog while one is, so it carries no heading and no frame of
   * its own.
   */
  let { tier, onstart }: { tier: Tier; onstart?: (tier: Tier) => void } = $props();

  // Seeded from the tier handed in, and the player's from the first press.
  let chosen = $derived(tier);

  const options = TIERS.map((value) => ({ value, label: String(tierNumber(value)) }));
</script>

<div class="new-puzzle">
  <SegmentedControl
    label="Tier"
    description="A tier is how a puzzle is made. The tiers are not rated for difficulty."
    {options}
    value={chosen}
    onchange={(value) => {
      chosen = TIERS.find((known) => known === value) ?? chosen;
    }}
  />
  <Button variant="primary" size="md" onclick={() => onstart?.(chosen)}>Start puzzle</Button>
</div>

<style>
  .new-puzzle {
    display: grid;
    gap: var(--s-6);
    justify-items: start;
  }
</style>
