import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import NewPuzzle from '../src/lib/components/NewPuzzle.svelte';

describe('NewPuzzle', () => {
  it('offers the five tiers by number, with the tier handed in taken', () => {
    render(NewPuzzle, { tier: 'Three' });

    const tiers = screen.getAllByRole('radio');

    expect(tiers.map((tier) => tier.parentElement?.textContent.trim())).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5'
    ]);
    expect(screen.getByRole('radio', { name: '3' })).toBeChecked();
  });

  it('starts a puzzle of the tier taken already in one press', async () => {
    const onstart = vi.fn();

    render(NewPuzzle, { tier: 'Four', onstart });
    await userEvent.click(screen.getByRole('button', { name: 'Start puzzle' }));

    expect(onstart).toHaveBeenCalledExactlyOnceWith('Four');
  });

  it('starts a puzzle of the tier the player chose', async () => {
    const onstart = vi.fn();

    render(NewPuzzle, { tier: 'Three', onstart });
    await userEvent.click(screen.getByRole('radio', { name: '5' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start puzzle' }));

    expect(onstart).toHaveBeenCalledExactlyOnceWith('Five');
  });

  // `ATierClaimsNothing`: the words beside the tiers say what a tier is and no more.
  it('says nothing of one tier being harder or easier than another', () => {
    render(NewPuzzle, { tier: 'Three' });

    expect(screen.getByRole('group', { name: 'Tier' })).toHaveAccessibleDescription(
      'A tier is how a puzzle is made. The tiers are not rated for difficulty.'
    );
    expect(document.body.textContent).not.toMatch(/\b(?:hard|easy|easier|harder|expert)\b/iu);
  });
});
