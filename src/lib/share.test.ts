import { describe, expect, it } from 'vitest';
import { decodeResult, encodeResult, resultUrl, type ShareResult } from './share';

const WON: ShareResult = { ending: 'A', persona: 'patient', survived: 8, turns: 8, believed: 82, seed: 20261121 };
const LOST: ShareResult = { ending: 'OFF', persona: 'hard', survived: 5, turns: 8, believed: null, seed: 3 };

describe('share code', () => {
  it('round-trips a win and a loss', () => {
    expect(decodeResult(encodeResult(WON))).toEqual(WON);
    expect(decodeResult(encodeResult(LOST))).toEqual(LOST);
  });

  it('is deterministic, compact and URL safe', () => {
    expect(encodeResult(WON)).toBe(encodeResult({ ...WON }));
    expect(encodeResult(WON)).toMatch(/^[a-z0-9]{8,16}$/);
    expect(encodeResult(WON).length).toBeLessThanOrEqual(16);
  });

  it('rejects any single-character tamper', () => {
    const code = encodeResult(WON);
    for (let i = 0; i < code.length; i++) {
      for (const ch of 'abcdefghijklmnopqrstuvwxyz0123456789') {
        if (ch === code[i]) continue;
        const bad = code.slice(0, i) + ch + code.slice(i + 1);
        expect(decodeResult(bad)).toBeNull();
      }
    }
  });

  it('never throws on garbage', () => {
    for (const g of ['', 'x', 'zzzzzzzzzzzz', '../../etc', '%00', 'A'.repeat(500), '🙂', '<script>', 'ap88zz', undefined, null, 42, {}]) {
      expect(() => decodeResult(g as unknown as string)).not.toThrow();
      expect(decodeResult(g as unknown as string)).toBeNull();
    }
  });

  it('refuses to encode impossible results', () => {
    expect(() => encodeResult({ ...WON, survived: 9 })).toThrow();
    expect(() => encodeResult({ ...WON, believed: 101 })).toThrow();
    expect(() => encodeResult({ ...WON, seed: -1 })).toThrow();
    expect(() => encodeResult({ ...WON, survived: 5 })).toThrow(); // a win lasts every turn
  });
});

describe('resultUrl', () => {
  it('builds an absolute /r/ url without double slashes', () => {
    const code = encodeResult(WON);
    expect(resultUrl('https://pass-game-six.vercel.app', WON)).toBe(`https://pass-game-six.vercel.app/r/${code}`);
    expect(resultUrl('https://pass-game-six.vercel.app/', WON)).toBe(`https://pass-game-six.vercel.app/r/${code}`);
  });
});
