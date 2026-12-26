---
title: "Documentation map"
kind: "project"
audience: [user, contributor, maintainer, operator, agent]
canonical_for: [documentation_navigation]
requires: []
---

# Documentation map

Every page below is registered in `manifest.yml`, owns at least one topic, and is
reachable from here. That is the whole of the arrangement; the rules behind it are in
[Documentation contract](reference/documentation-contract.md).

Behaviour is specified separately, in Allium, under `docs/specs/`, rooted at
[`pawdoku.allium`](specs/pawdoku.allium), the one module this repository holds. The rules
of Sudoku, the puzzle in play, the solver, the generator and the models of a person
solving are the engine's: nine modules under `docs/specs/` in `steven-cutting/libpawdoku`,
which arrive inside `@steven-cutting/pawdoku-wasm` under `specs/`. Three more modules are
the platform's and arrive inside `@steven-cutting/biscuit-games`; see
[The platform upstream](project/platform.md). Neither set is edited or imported here: a
clause this game restates from one is held equal to its owner's text by a test. Those
files are not part of this handbook; they are its subject. Start at
[Specifications](explanation/specifications.md) to understand how they relate.

## Start here

- [Purpose and scope](project/purpose-and-scope.md) — what Pawdoku is for, and what it is not.
- [Repository map](project/repository-map.md) — where everything lives.
- [Terminology](project/terminology.md) — the words this repository uses precisely.
- [Make your first change](tutorials/first-change.md) — clone to green gate, once through every layer.

## How to

- [Develop locally](how-to/develop-locally.md)
- [Test and debug](how-to/test-and-debug.md)
- [Work in the component workshop](how-to/work-in-the-component-workshop.md)
- [Work with the specifications](how-to/work-with-the-specs.md)
- [Maintain dependencies](how-to/maintain-dependencies.md)
- [Deploy to GitHub Pages](how-to/deploy-to-github-pages.md)
- [Update from the template](how-to/update-from-template.md)

## Platform

- [The platform upstream](project/platform.md) — what Biscuit Games decides for this game,
  which version of it is installed, and where to read the rest.

## Understand

- [Architecture](explanation/architecture.md) — how a static site with no server is put together.
- [Layering and dependency direction](explanation/layering.md) — which module may import which.
- [Specifications](explanation/specifications.md) — why behaviour is written down before it is built.
- [Accessibility](explanation/accessibility.md) — the obligations the specifications state.
- [Security model](explanation/security-model.md) — what a site with no backend does and does not defend.
- [Quality philosophy](explanation/quality-philosophy.md) — why each gate exists.

## Look up

- [Commands](reference/commands.md)
- [Configuration](reference/configuration.md)
- [Testing](reference/testing.md)
- [Quality gates](reference/quality-gates.md)
- [Documentation contract](reference/documentation-contract.md)
- [Agent contract](reference/agent-contract.md)

## Run it

- [Maintenance](operations/maintenance.md)
- [Troubleshooting](operations/troubleshooting.md)

## Decisions

- [Architecture decisions](decisions/README.md) — the record of what was chosen and why.

## This game

Pages this game adds are listed here, after everything the template manages, so an
update from the template and an addition here land in different places.
