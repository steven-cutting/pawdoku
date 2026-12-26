# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- The repository, rendered from the Biscuit Games template: the toolchain, the hook gate,
  the handbook, the agent contract, the three workflows, and a page that carries the
  platform's header with this game's lockup and nothing to play yet. `AGENTS.md` records
  the template version under Provenance.

- The game, playable end to end. A player chooses one of five numbered tiers and is given
  a classic Sudoku made on their device; selects a cell by pointer or arrow key; enters
  digits from the keys on screen or the keyboard; writes notes; erases, undoes and redoes;
  and may check one digit at a time, answered yes or no. A solved puzzle says so. The game
  in play is kept on the device and found as it was left.
- The engine, `@steven-cutting/pawdoku-wasm` 0.1.0, which decides every rule. It is
  vendored under `vendor/` until its first release, and the clauses `pawdoku.allium`
  restates from its specifications are held to the shipped text by
  `tests/engineSpecs.test.ts`. Decision 0012 is the record.

### Changed

- `pawdoku.allium` states the game: where a puzzle comes from, the one game a device
  holds, entry, and the `Play` and `Puzzle` surfaces.

### Removed

- The eight engine specifications under `docs/specs/`, which are libpawdoku's and arrive
  in the engine's package, with the two explanation pages that were their background.
- The Python model of the board under `prototypes/`, its two gates and the packages
  pinned for it. Decision 0011 is superseded.

[Unreleased]: https://github.com/steven-cutting/pawdoku/commits/main/
