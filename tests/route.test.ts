// tests/route.test.ts
import { render, screen } from '@testing-library/svelte';
import { beforeAll, describe, expect, it } from 'vitest';

import { readyEngine } from './engine';

import { GAME_NAME, GAME_TITLE } from '../src/lib/brand';
import Page from '../src/routes/+page.svelte';

/*
 * The route is the one place the device's own ports are built, so this is the
 * one test that runs on them rather than on fakes. jsdom has no store to
 * offer under Node, which the storage port answers by keeping nothing, and
 * the engine is made ready ahead of the page because jsdom has nowhere to
 * fetch it from.
 */
beforeAll(readyEngine);

describe('the page', () => {
  it('carries the heading the platform header draws for this game', () => {
    render(Page);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      `biscuit games / ${GAME_NAME}`
    );
  });

  it('titles the document after the game', () => {
    render(Page);

    expect(document.title).toBe(GAME_TITLE);
  });

  it('has a main landmark to put the game in', () => {
    render(Page);

    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('arrives at the way to a puzzle once the engine has loaded', async () => {
    render(Page);

    expect(await screen.findByRole('button', { name: 'Start puzzle' })).toBeInTheDocument();
  });
});
