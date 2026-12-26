<script lang="ts">
  import {
    Announcer,
    Button,
    HeaderBar,
    Icon,
    Modal,
    Notice,
    PhysicalKeyboard
  } from '@steven-cutting/biscuit-games';
  import type { KeyBindings, KeysPort } from '@steven-cutting/biscuit-games';
  import type { Tier } from '@steven-cutting/pawdoku-wasm';

  import Board from './Board.svelte';
  import Lockup from './Lockup.svelte';
  import NewPuzzle from './NewPuzzle.svelte';
  import Pad from './Pad.svelte';
  import type { Game } from '$lib/game/game.svelte';
  import { tierNumber } from '$lib/game/tiers';

  /**
   * The Play surface: the platform's chrome, the way to a puzzle, and the
   * puzzle in play.
   *
   * It is the whole page below the document's head, and it is a component
   * rather than the route so that it is handed everything it touches. The game
   * arrives built, on the ports the route chose, and so does the keyboard;
   * neither is reached for here. That leaves the route with the one thing only
   * it can do, which is to build them in the browser.
   *
   * `game` is null until the engine has loaded, which is also what the
   * prerendered page shows, and `failed` says it never will. Every rule of
   * play is the game's: this draws what it says and passes each press on.
   */
  let {
    game = null,
    keys = null,
    failed = false
  }: {
    game?: Game | null;
    keys?: KeysPort | null;
    failed?: boolean;
  } = $props();

  // Whether the dialog that offers a new puzzle over the one in play is open.
  let choosing = $state(false);

  const playing = $derived(game !== null && game.view !== null);

  const ERASE = 'erase';

  /** `TypedKeysAnswerAsTheKeysOnScreenDo`: the digits enter, and two keys erase. */
  const bindings: KeyBindings = {
    actions: { Backspace: ERASE, Delete: ERASE },
    content: (key) => (/^[1-9]$/u.test(key) ? key : null)
  };

  function choose(): void {
    choosing = true;
  }

  function start(tier: Tier): void {
    choosing = false;
    game?.start(tier);
  }
</script>

<div class="shell">
  <HeaderBar
    actions={playing
      ? [{ icon: 'dices', label: 'New puzzle', onclick: choose, popup: 'dialog' }]
      : []}
  >
    {#snippet brand()}
      <Lockup />
    {/snippet}
  </HeaderBar>

  <main>
    {#if failed}
      <p class="said" role="alert">
        Pawdoku could not load its puzzle engine. Reload the page to try again.
      </p>
    {:else if game === null}
      <p class="said">Loading…</p>
    {:else}
      <Notice
        message={game.lost
          ? 'The game kept on this device could not be reopened, so it has been cleared.'
          : null}
        ondismiss={game.acknowledgeLost}
      />
      {#if game.view === null}
        <NewPuzzle tier={game.tier} onstart={start} />
      {:else}
        <p class="tier">Tier {tierNumber(game.tier)}</p>
        <Board view={game.view} selected={game.selected} onselect={game.select} />
        {#if game.solved}
          <div class="solved">
            <p><Icon name="check" size={18} /> Solved.</p>
            <Button variant="primary" size="md" onclick={choose}>New puzzle</Button>
          </div>
        {:else}
          <Pad
            offers={game.offers}
            notes={game.notes}
            onenter={game.enter}
            onerase={game.erase}
            oncheck={game.check}
            onundo={game.undo}
            onredo={game.redo}
            onnotes={game.setNotes}
          />
          <!-- Not while the dialog is open: what is typed there is not for the board. -->
          {#if keys !== null && !choosing}
            <PhysicalKeyboard
              {keys}
              {bindings}
              onpress={(value) => {
                if (value === ERASE) {
                  game.erase();
                } else {
                  game.enter(Number(value));
                }
              }}
            />
          {/if}
        {/if}
      {/if}
      <Announcer
        message={game.announcement?.message ?? null}
        sequence={game.announcement?.sequence ?? 0}
      />
    {/if}
  </main>

  {#if choosing && game !== null}
    <Modal
      title="New puzzle"
      onclose={() => {
        choosing = false;
      }}
    >
      {#if !game.solved}
        <p class="replaces">Starting a new puzzle replaces the one in play.</p>
      {/if}
      <NewPuzzle tier={game.tier} onstart={start} />
    </Modal>
  {/if}
</div>

<style>
  .shell {
    max-inline-size: var(--shell-max);
    margin-inline: auto;
    padding: 0 var(--shell-pad) var(--s-11);
  }

  main {
    display: grid;
    gap: var(--s-6);
    padding-block-start: var(--s-6);
  }

  .said {
    margin-block: 2rem;
    color: var(--text-2);
    text-align: center;
  }

  .tier,
  .replaces {
    margin: 0;
    color: var(--text-2);
    font-size: var(--fs-small);
  }

  .replaces {
    margin-block-end: var(--s-6);
  }

  .solved {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-5);
    align-items: center;
    justify-content: space-between;
  }

  .solved p {
    display: inline-flex;
    gap: var(--s-3);
    align-items: center;
    margin: 0;
    font-weight: 600;
  }
</style>
