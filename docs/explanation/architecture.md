---
title: "Architecture"
kind: "explanation"
audience: [contributor, maintainer, operator, agent]
canonical_for: [system_architecture]
requires: []
---

# Architecture

This game is a static site. The build produces a directory of files; a host serves them
unchanged; everything after that happens in the browser. There is no request the
application can make to itself, no session, and no origin it trusts.

That constraint is not a limitation working around a missing backend — it is the
architecture. See
[Decision 0001](../decisions/0001-static-site-no-backend.md).

## Build

SvelteKit with `@sveltejs/adapter-static`, prerendering every route. `+layout.ts` sets
`prerender = true` for the whole tree, so a route that could not be rendered at build
time fails the build rather than shipping broken.

Prerendering has one consequence worth stating plainly: **module-scope work runs twice,
once at build time in Node and again in each visitor's browser as the page hydrates.** The
build's run decides what the generated page holds. Anything that must differ per visitor —
drawing a random value, reading device storage, looking at the clock — would give the page
one answer and the browser another, and a browser object is not there to read in Node at
all, so it happens in the browser after hydration, not while the page is being generated.

The build is portable across base paths. SvelteKit emits relative asset URLs, and
`paths.base` is read from `BASE_PATH` at build time, which `pages.yml` sets from the
repository name, so a local build and the deployed build differ in that value alone.

## Runtime shape

```text
routes/           assembles the page, and is the only place a port is built
  └── components/ renders and handles interaction
        └── game/    what the game asks of the engine, and when
              └── ports/   every side effect, behind an interface
```

`src/lib/config.ts` and `src/lib/brand.ts` sit beneath all four and import no code.

The direction is one way and is described in
[Layering and dependency direction](layering.md).

## The engine

The rules are not in this repository. `@steven-cutting/pawdoku-wasm` is the engine,
compiled to WebAssembly from `steven-cutting/libpawdoku`, and it decides everything a rule
decides: what a puzzle is, every move, a conflict, undo and redo, a check, solved, and the
record a game is written to. [Decision 0012](../decisions/0012-the-engine-is-a-package.md)
is the record.

`src/lib/game/` is the layer between the components and the engine. `engine.ts` loads the
WebAssembly, once, and only ever in the browser: the route calls it from `onMount`, so the
prerendered page says it is loading and a browser replaces that. `game.svelte.ts` is the
game. It holds one of the engine's boards, asks it for one operation at a time, and
publishes the view the board hands back as the state the components draw. It also holds
the three things the engine has no word for: which cell is selected, whether a digit is
placed or written as a note, and when the game is written to the device. `cells.ts`,
`kept.ts` and `tiers.ts` are pure functions beside it: the words a cell is named with, the
kept game read back without being believed, and the tiers.

A board is the engine's memory, which no garbage collector sees. The game frees the one it
holds when another replaces it and when the page is left, and nothing else holds one.

The engine has no effects of its own. Its one input from outside is the seed a puzzle is
made from, which the game draws through the randomness port and hands over, so the whole
of the behaviour runs in a test with fakes and the real engine.

## State

There is no server, so every piece of durable state lives in the browser. All of it is one
value, saved under one key with a schema version inside it, and read back defensively —
storage is somewhere other software can write, and somewhere an older release of this game
may already have written, so nothing found there is believed without being checked.

| State | Where it lives | Lost when |
| --- | --- | --- |
| The game in play: the engine's record of the board, and the tier, seed and versions its puzzle was made from | Device storage, through the storage port, under the key `pawdoku` with a schema version inside it | Browser data is cleared, a new puzzle is started, or the installed engine refuses the record |
| The selected cell and the entry mode | The game, in memory | The page is reloaded |
| Whatever the game is saying at the moment | Nowhere at all | The page is reloaded |

The record inside the kept value is the engine's and carries a format version of its own.
The game does not read it. It hands it back to the engine, which refuses a record it
cannot reopen, and a refused game is discarded and the player told.

## Side effects

Five things reach outside the pure core: storage, randomness, the clock, the device's
colour-scheme and reduced-motion preferences, and the device's keyboard. The game uses
three of them today: storage for the kept game, randomness for a puzzle's seed, and the
keyboard for typed digits. Each sits
behind a port with a real adapter and an in-memory fake, so the entire application
above them is testable without a browser. The first three are in `src/lib/ports/`; the
last two are the platform's and arrive from `@steven-cutting/biscuit-games`. A side
effect this game adds gets a port there in the same shape. The reasoning is in
[Decision 0002](../decisions/0002-ports-and-fakes.md).

## What is not here

No API, no database, no authentication, no background jobs, no telemetry. Those are not
deferred; they are out of scope, as this game's purpose-and-scope page records.

## Related pages

- [Layering and dependency direction](layering.md)
- [Security model](security-model.md)
- [Repository map](../project/repository-map.md)
- [Deploy to GitHub Pages](../how-to/deploy-to-github-pages.md)
