import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import Pad from '../src/lib/components/Pad.svelte';
import type { Offers } from '../src/lib/game/game.svelte';

const EVERYTHING: Offers = { digit: true, erase: true, check: true, undo: true, redo: true };
const NOTHING: Offers = { digit: false, erase: false, check: false, undo: false, redo: false };

function key(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'Keys' })).getByRole('button', { name });
}

describe('Pad', () => {
  it('offers the nine digits, in order, and reports the one pressed', async () => {
    const onenter = vi.fn();

    render(Pad, { offers: EVERYTHING, onenter });

    for (const digit of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      await userEvent.click(key(String(digit)));
    }

    expect(onenter.mock.calls).toEqual([[1], [2], [3], [4], [5], [6], [7], [8], [9]]);
  });

  it.each([
    ['Undo', 'onundo'],
    ['Redo', 'onredo'],
    ['Erase', 'onerase'],
    ['Check', 'oncheck']
  ])('reports %s when it is pressed', async (name, callback) => {
    const pressed = vi.fn();

    render(Pad, { offers: EVERYTHING, [callback]: pressed });
    await userEvent.click(key(name));

    expect(pressed).toHaveBeenCalledOnce();
  });

  it('shows every key unavailable when nothing is offered', () => {
    render(Pad, { offers: NOTHING });

    for (const name of ['1', '9', 'Undo', 'Redo', 'Erase', 'Check']) {
      expect(key(name)).toBeDisabled();
    }
  });

  it('shows each key available by what it asks, and not by its neighbours', () => {
    render(Pad, { offers: { ...NOTHING, digit: true, undo: true } });

    expect(key('5')).toBeEnabled();
    expect(key('Undo')).toBeEnabled();
    expect(key('Redo')).toBeDisabled();
    expect(key('Erase')).toBeDisabled();
    expect(key('Check')).toBeDisabled();
  });

  it('shows the entry mode and reports a change of it', async () => {
    const onnotes = vi.fn();

    render(Pad, { offers: EVERYTHING, notes: false, onnotes });

    const notes = screen.getByRole('switch', { name: 'Notes' });

    expect(notes).not.toBeChecked();

    await userEvent.click(notes);

    expect(onnotes).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('shows notes on when that is the entry mode', () => {
    render(Pad, { offers: EVERYTHING, notes: true });

    expect(screen.getByRole('switch', { name: 'Notes' })).toBeChecked();
  });
});
