import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduce: null as boolean | null }));
vi.mock('motion/react', async (load) => ({
  ...(await load<typeof import('motion/react')>()),
  useReducedMotion: () => motionPreference.reduce,
}));

import Game from './Game';

// Hydration compares the elements of the server render (preference unknown)
// with the first client render (preference already read). renderToString uses
// the same server snapshots React uses while hydrating.
function elements(reduce: boolean | null): string[] {
  motionPreference.reduce = reduce;
  return renderToString(createElement(Game)).match(/<\/?[a-z][a-z0-9]*/g) ?? [];
}

describe('Game hydration', () => {
  it('renders the same elements when the visitor prefers reduced motion', () => {
    expect(elements(true)).toEqual(elements(null));
  });
});
