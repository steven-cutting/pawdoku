<script lang="ts">
  import { createWindowKeys } from '@steven-cutting/biscuit-games';
  import type { KeysPort } from '@steven-cutting/biscuit-games';
  import { onMount } from 'svelte';

  import { GAME_DESCRIPTION, GAME_TITLE } from '$lib/brand';
  import Play from '$lib/components/Play.svelte';
  import { loadEngine } from '$lib/game/engine';
  import { createGame } from '$lib/game/game.svelte';
  import type { Game } from '$lib/game/game.svelte';
  import { createCryptoRandom } from '$lib/ports/random';
  import { createWebStorage } from '$lib/ports/storage';

  /*
   * The whole application, assembled: the document's head, and `Play` handed a
   * game built on this device's ports.
   *
   * Everything that differs per visitor belongs after hydration, inside
   * `onMount`: `+layout.ts` prerenders every route, so module-scope work here
   * runs once in Node at build time. That is the engine too. It is WebAssembly
   * fetched beside the page, so the prerendered page says it is loading and a
   * browser replaces that with the game kept on the device, or with the way to
   * a new one.
   *
   * This is the only place a port is built. `Play` and the game take theirs as
   * arguments, which is what lets a test hand them fakes.
   */
  let game = $state.raw<Game | null>(null);
  let keys = $state.raw<KeysPort | null>(null);
  let failed = $state(false);

  onMount(() => {
    let left = false;
    let made: Game | undefined;

    loadEngine()
      .then(() => {
        // A page left while the engine was loading has nothing to hand a board back to.
        if (left) {
          return;
        }
        made = createGame({ storage: createWebStorage(), random: createCryptoRandom() });
        made.resume();
        keys = createWindowKeys();
        game = made;
      })
      .catch(() => {
        failed = true;
      });

    return () => {
      left = true;
      made?.close();
    };
  });
</script>

<svelte:head>
  <title>{GAME_TITLE}</title>
  <meta name="description" content={GAME_DESCRIPTION} />
</svelte:head>

<Play {game} {keys} {failed} />
