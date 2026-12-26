---
title: "Layering and dependency direction"
kind: "explanation"
audience: [contributor, maintainer, agent]
canonical_for: [dependency_boundaries]
requires: []
---

# Layering and dependency direction

Four layers, and imports only ever run downwards.

| Layer | May import | Must not |
| --- | --- | --- |
| `src/routes/` | components, the game, ports, brand, config, both packages | be imported by anything below it |
| `src/lib/components/` | components, the game's types and pure functions, brand, config, platform components and types, the engine's types | import a port adapter, call the engine, or reach for a browser global |
| `src/lib/game/` | port interfaces, config, the engine | import a component or a route, construct a port, or decide a rule the engine states |
| `src/lib/ports/` | config | import a component, the game or a route |
| `@steven-cutting/biscuit-games`, `@steven-cutting/pawdoku-wasm` | nothing here | be copied back into `src/` |

`src/lib/config.ts` and `src/lib/brand.ts` sit below everything and import no code. The
packages are below every layer: each is a dependency, so anything may name it and it names
nothing here.

`src/lib/game/` is the rules layer, and it holds no rule of Sudoku. Those are the
engine's. What it holds is what this game asks the engine and when: the game takes its
ports as arguments, holds one of the engine's boards, and publishes the view a board hands
back. A component may name one of its types, render a value it publishes and call the
callback it was handed. A component may not construct a port, call the engine, reach for a
browser global, or keep a fact the game owns as view state of its own. `Play` is handed
the game; `Board`, `Pad` and `NewPuzzle` are handed plain values and callbacks, and none
of the three knows a game exists.

## Why the direction matters

The rule is not tidiness. It is what makes the claim below true, and that claim is
load-bearing:

**Components are testable without the platform.** A component that read `localStorage`
directly could only be tested where `localStorage` exists. Under Node 26 and jsdom it does
not — Node's own experimental global shadows jsdom's and stays undefined. Because the
storage adapter takes its backing store as an argument, that costs nothing: the test
passes a store in, and the real code path still runs.

## Where a side effect goes

If something new needs the outside world, it needs a port. A port is three things in one
file:

1. An interface naming what the application needs, in the application's vocabulary.
2. A real adapter, with the platform object as a defaulted argument rather than a global
   read.
3. An in-memory fake with the same interface.

There are five, and three of them are here: storage, randomness and the clock. The
device's preferences and the device's keyboard are the platform's, taken from
`@steven-cutting/biscuit-games` with the fakes it ships, because what a surface reads
from a device is not one game's question.

Both of those take their platform object as an argument for the usual reason — jsdom
supplies a `window` without `matchMedia`, so the adapter has to answer for its absence
itself rather than being stubbed around — and a game's route is where all five are
constructed, because that is where a window exists.

The rule that follows: **tests inject fakes, they never stub globals.** A stubbed global
leaks between tests and hides the fact that the code reached outside its layer.

## Enforcement

There is no import-boundary checker here: a four-directory frontend does not earn the
machinery. The direction is enforced by review, by the `svelte-change` and `review-change`
skills, and by the shape of the tests: code in the wrong layer is usually code that is
hard to test.

## Related pages

- [Architecture](architecture.md)
- [Testing](../reference/testing.md)
- [Decision 0002](../decisions/0002-ports-and-fakes.md)
