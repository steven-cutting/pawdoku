---
title: "Purpose and scope"
kind: "project"
audience: [user, contributor, maintainer, agent]
canonical_for: [project_purpose, project_non_goals]
requires: []
---

# Purpose and scope

Pawdoku is a Biscuit Games game: A sudoku puzzle game for Biscuit Games. It runs
entirely in the browser as a static site: there is no server, no account and no database,
and the platform package `@steven-cutting/biscuit-games` supplies the look, the shared
components and the cell and key a play surface is built from. The rules of Sudoku are the
engine's, `@steven-cutting/pawdoku-wasm`, built in `steven-cutting/libpawdoku`. What this
repository decides is the game a player meets: where a puzzle comes from, how it is
played on a screen, and what is kept between visits.

## What it does

A player chooses one of five tiers and is given a classic Sudoku made on their own device,
with exactly one solution. They select a cell with a pointer or the arrow keys and enter a
digit from the keys on screen or the keyboard. A digit a peer also holds is shown as a
conflict, and the game never says which digit belongs.

- **Notes.** With notes on, a digit is written in the cell as a small mark, or taken out
  if it is there. Placing a digit strikes it from its peers' notes.
- **Erase, undo and redo.** Every move can be taken back exactly and made again.
- **Check.** A player may ask whether the digit they placed in one cell is right. The
  answer is yes or no, shown on the cell and said aloud. A check never reveals a digit, and
  the solution is never shown.
- **Solved.** When every cell holds its digit the game says so, keeps the board on screen
  and offers a new puzzle.
- **Kept on the device.** The game in play survives a reload and a closed tab: digits,
  notes, moves, undone moves and checks. A kept game the installed engine can no longer
  read is discarded, and the player is told.

The tiers are numbered and make no claim about difficulty. They are settings the puzzle is
made with, and nothing yet rates how a puzzle solves. All of this is stated in
[`pawdoku.allium`](../specs/pawdoku.allium) before it is built; see
[Specifications](../explanation/specifications.md).

## What it deliberately does not do

- **No accounts, no sync.** Whatever the game remembers belongs to one browser on one
  device. Clearing browser data clears it, and nothing can restore it.
- **No server.** Nothing is uploaded, and nothing is recorded anywhere but the device.
- **No analytics or telemetry.** See [Security model](../explanation/security-model.md).
- **No hints, timer, score or statistics.** Nothing is counted, not even checks.
- **No rated difficulty.** A tier is a number until the engine can rate a puzzle.
- **No rules of its own.** A rule of Sudoku is changed in the engine, never here.

## Who it is for

A single player, on their own device. Everything else follows from that, and this section
is the game's to rewrite when it knows more.

## Related pages

- [Repository map](repository-map.md)
- [Terminology](terminology.md)
- [Architecture](../explanation/architecture.md)
