<script lang="ts">
  import { Key, Switch } from '@steven-cutting/biscuit-games';

  import { DIGITS } from '$lib/game/cells';
  import type { Offers } from '$lib/game/game.svelte';

  /**
   * The keys on screen: nine digits, the four operations asked of the board,
   * and the entry mode.
   *
   * Every key is the platform's `Key`, and which of them answer is not decided
   * here. `offers` says it, as `OnlyWhatTheBoardOffersIsOffered` states it,
   * and a key that is not offered is shown unavailable. What a digit does once
   * pressed, placed or written as a mark, is the game's to say; this reports
   * the press and shows which mode it will land in.
   *
   * The digits are one row sharing the width, which at the narrowest supported
   * width is the shape `EveryFigureHoldsAtTheNarrowestWidth` allows: each key
   * keeps the touch target top to bottom and the row divides equally.
   */
  let {
    offers,
    notes = false,
    onenter,
    onerase,
    oncheck,
    onundo,
    onredo,
    onnotes
  }: {
    offers: Offers;
    notes?: boolean;
    onenter?: (digit: number) => void;
    onerase?: () => void;
    oncheck?: () => void;
    onundo?: () => void;
    onredo?: () => void;
    onnotes?: (notes: boolean) => void;
  } = $props();
</script>

<div class="pad" role="group" aria-label="Keys">
  <div class="row">
    {#each DIGITS as digit (digit)}
      <Key
        label={String(digit)}
        content={String(digit)}
        disabled={!offers.digit}
        onpress={() => onenter?.(digit)}
      />
    {/each}
  </div>
  <div class="row">
    <Key label="Undo" content="Undo" disabled={!offers.undo} onpress={onundo} />
    <Key label="Redo" content="Redo" disabled={!offers.redo} onpress={onredo} />
    <Key label="Erase" content="Erase" disabled={!offers.erase} onpress={onerase} />
    <Key label="Check" content="Check" disabled={!offers.check} onpress={oncheck} />
  </div>
  <Switch
    label="Notes"
    description="A digit pressed is written in the cell as a note, or taken out of it."
    checked={notes}
    onchange={onnotes}
  />
</div>

<style>
  .pad {
    display: grid;
    gap: var(--gap-row);
  }

  .row {
    display: flex;
    gap: var(--gap-key);
  }
</style>
