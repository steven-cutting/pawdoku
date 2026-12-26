import init from '@steven-cutting/pawdoku-wasm';
import type { InitInput } from '@steven-cutting/pawdoku-wasm';

/**
 * The engine, made ready to call.
 *
 * `@steven-cutting/pawdoku-wasm` is WebAssembly, and nothing it exports can be
 * called until its module has been instantiated. That is the whole of what
 * this file does: every other module under `src/lib/game/` imports the engine's
 * functions by name and trusts that the route awaited this first. The package
 * instantiates once however often it is asked, and forgets a load that failed,
 * so asking again is how a failed load is retried.
 *
 * It is called in the browser only, from `onMount`. `+layout.ts` prerenders
 * every route, and a page being generated has no `.wasm` to fetch and no
 * puzzle to show.
 *
 * With no argument the package fetches the `.wasm` it ships beside its own
 * module, which Vite rewrites to a hashed asset at build time. The source is
 * an argument all the same, for the reason every port takes its platform
 * object as one: a test hands in the bytes it read from the installed package
 * and runs this exact path, where a fetch in Node would have nothing to reach.
 */
export async function loadEngine(source?: InitInput): Promise<void> {
  await init(source === undefined ? undefined : { module_or_path: source });
}
