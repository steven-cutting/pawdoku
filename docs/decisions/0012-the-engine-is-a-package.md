---
title: "Decision 0012: The engine arrives as a package"
kind: "decision"
audience: [contributor, maintainer, agent]
canonical_for: [decision_engine_as_a_package]
requires: []
---

# Decision 0012: The engine arrives as a package

*Supersedes [Decision 0011](0011-executable-prototypes.md).*

## Context

The rules of Sudoku, the puzzle in play, the solver and the models of a person solving
were specified here first, as eight Allium modules under `docs/specs/`, and
[Decision 0011](0011-executable-prototypes.md) modelled the board in Python under
`prototypes/` to try that specification before an application existed.

The engine was then built, and not here. `steven-cutting/libpawdoku` is a `no_std` Rust
library with a WebAssembly binding, and its handbook records why: the same rules serve a
command line, Python and a browser, and a rule written twice is a rule that drifts. The
eight modules moved there, a ninth, `generation.allium`, was written there, and the
binding is packed as `@steven-cutting/pawdoku-wasm`, which ships the nine modules under
`specs/` beside the build of the engine they describe.

That left this repository holding stale copies of specifications it no longer owned, a
Python model of a board that now exists for real, and a page with nothing to play on.

## Decision

**The engine is a dependency.** The game installs `@steven-cutting/pawdoku-wasm`, loads it
once in the browser, and asks it for everything a rule decides: making a puzzle, every
move, conflicts, undo and redo, checks, solved, and the record a game is kept as. No rule
of Sudoku is written in `src/`. `src/lib/game/` holds what is the game's own, which is
what it asks the engine and when.

**The engine's specifications are libpawdoku's, and are changed there.** The eight
modules are removed from `docs/specs/`, which leaves the root module, `pawdoku.allium`.
Allium has no cross-repository import, so where the root module makes the player a
promise the engine already states, it restates the clause word for word, and
`tests/engineSpecs.test.ts` holds each restatement equal to the text the installed
package ships. `tests/engineRestated.ts` is the table. This is the arrangement
[Decision 0008](0008-design-system-as-a-package.md) made for the platform, for a
second package.

**The prototype is removed.** `prototypes/`, its two gates and the Python packages pinned
for it are gone. The engine's own tests hold what the model held.

**Until the engine's first release, the package is vendored.** No version of
`@steven-cutting/pawdoku-wasm` has been published: a release is a tag and a deployment
approval, and both are the maintainer's. So the dependency is pinned as
`file:vendor/steven-cutting-pawdoku-wasm-0.1.0.tgz`, the output of `npm pack` over the
package libpawdoku's `just wasm-build` produced at its commit `e800326`. It is the
package a release would publish, byte for byte what `npm` would fetch, and
`package-lock.json` carries its integrity hash as it would a registry's. `just
vendor-engine` rebuilds it from a checkout;
[Maintain dependencies](../how-to/maintain-dependencies.md) has the steps.

**Puzzles are made on the device, for now.** The engine's `generation.allium` leaves open
where puzzles are made, and names the maintainer as the owner of the answer. This game
has to pose a puzzle to be playable at all, and one generator exists: the engine's basic
generator, which runs on the device in a few milliseconds from a seed the device draws,
with no network. So that is what the game uses. It is the only route there is today
rather than an answer to the question, and `pawdoku.allium` keeps the question open in
its own words.

## Consequences

**A rule cannot be changed here.** A change to how Sudoku is played is a change to
libpawdoku, released, and taken here as a version, with whatever the root module
restates amended in the same change. The test fails until it is.

**The vendored file is a stopgap with a one-line exit.** When the package is published,
`package.json` names the version as it does the platform's, `vendor/` is deleted with
its recipe, and the pin test in `tests/engineSpecs.test.ts` compares the two outright;
the comment above that test says so. Until then a new build of the engine reaches the
game only by someone running the recipe, which is the cost of not waiting.

**A tier makes no claim.** The basic generator's five tiers are construction settings,
so the game offers them by number and says nothing of difficulty. What a tier is called
waits on a rating the engine can stand behind.

**A kept game is tied to the engine's record format.** The game keeps the engine's
record as the engine writes it. A record of another format version is refused when it is
reopened, and the game discards it and says so. An engine release that changes the
format costs a player the game in progress.

**The WebAssembly is fetched after the page.** The prerendered page says it is loading,
and a browser that cannot fetch or compile the engine is told so in words.

## What would reopen this

The first release of `@steven-cutting/pawdoku-wasm`, which ends the vendoring. The
maintainer's answer to where puzzles are made, or the engine's designed generator
landing, either of which replaces the provisional choice above. A rule the game needs
that the engine's maintainers will not carry.

## Related pages

- [Specifications](../explanation/specifications.md)
- [Maintain dependencies](../how-to/maintain-dependencies.md)
- [Decision 0003: Specifications are the source of truth](0003-specs-are-the-source-of-truth.md)
- [Decision 0008: The design system arrives as a package](0008-design-system-as-a-package.md)
- [Decision 0011: Executable models of specifications](0011-executable-prototypes.md)
