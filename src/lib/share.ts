/**
 * Share codes: a finished night packed into a short, URL-safe string so a result can be linked
 * without any server state. Layout (all lowercase base36):
 *   [ending a|b|c|o][persona p|h][survived][turns][believed 2ch, "zz" = none][seed][check x2]
 * The two check characters are a plain checksum (prime modulus, so any single changed character is caught). It catches typos and casual edits, it is not a
 * signature: anyone can mint a code, so the page only ever shows facts the code itself carries.
 */

export type ShareEnding = 'A' | 'B' | 'C' | 'OFF';
export type SharePersona = 'patient' | 'hard';

export type ShareResult = {
  ending: ShareEnding;
  persona: SharePersona;
  /** Nights lasted: all of them on a win, the night the light failed on a loss. */
  survived: number;
  turns: number;
  /** How human the interrogator found you, 0-100, or null if no answer was scored. */
  believed: number | null;
  /** Case number: the UTC date as YYYYMMDD for the daily night, a small counter on replays. */
  seed: number;
};

const ENDING_CH: Record<ShareEnding, string> = { A: 'a', B: 'b', C: 'c', OFF: 'o' };
const CH_ENDING: Record<string, ShareEnding> = { a: 'A', b: 'B', c: 'C', o: 'OFF' };
const PERSONA_CH: Record<SharePersona, string> = { patient: 'p', hard: 'h' };
const CH_PERSONA: Record<string, SharePersona> = { p: 'patient', h: 'hard' };
const NO_BELIEF = 'zz';
const MAX_SEED = 99_999_999;
const CODE_RE = /^[abco][ph][0-9a-z][0-9a-z](?:zz|[0-9a-z]{2})[0-9a-z]{1,6}[0-9a-z]{2}$/;

const b36 = (n: number) => n.toString(36);

function check(body: string): string {
  let sum = 0;
  for (let i = 0; i < body.length; i++) sum += (i + 1) * (parseInt(body[i], 36) + 1);
  return b36(sum % 1291).padStart(2, '0');
}

function isInt(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

function valid(r: ShareResult): boolean {
  if (!(r.ending in ENDING_CH) || !(r.persona in PERSONA_CH)) return false;
  if (!isInt(r.turns, 1, 35) || !isInt(r.survived, 0, r.turns)) return false;
  if (!isInt(r.seed, 0, MAX_SEED)) return false;
  if (r.believed !== null && !isInt(r.believed, 0, 100)) return false;
  if (r.ending !== 'OFF' && r.survived !== r.turns) return false;
  return true;
}

/** Throws on a result the game could not have produced; callers pass real game state. */
export function encodeResult(r: ShareResult): string {
  if (!valid(r)) throw new Error('share: invalid result');
  const believed = r.believed === null ? NO_BELIEF : b36(r.believed).padStart(2, '0');
  const body = ENDING_CH[r.ending] + PERSONA_CH[r.persona] + b36(r.survived) + b36(r.turns) + believed + b36(r.seed);
  return body + check(body);
}

/** Returns null for anything that is not a code this module issued. Never throws. */
export function decodeResult(code: unknown): ShareResult | null {
  if (typeof code !== 'string' || code.length > 16 || !CODE_RE.test(code)) return null;
  const body = code.slice(0, -2);
  if (check(body) !== code.slice(-2)) return null;
  const bel = body.slice(4, 6);
  const result: ShareResult = {
    ending: CH_ENDING[body[0]],
    persona: CH_PERSONA[body[1]],
    survived: parseInt(body[2], 36),
    turns: parseInt(body[3], 36),
    believed: bel === NO_BELIEF ? null : parseInt(bel, 36),
    seed: parseInt(body.slice(6), 36),
  };
  return valid(result) ? result : null;
}

export function resultUrl(origin: string, r: ShareResult): string {
  return `${origin.replace(/\/+$/, '')}/r/${encodeResult(r)}`;
}

/** "November 21" for a daily-night seed (YYYYMMDD), else null (replay counters, odd seeds). */
export function nightOfSeed(seed: number): string | null {
  if (!isInt(seed, 20000101, 29991231)) return null;
  const y = Math.floor(seed / 10000), m = Math.floor(seed / 100) % 100, d = seed % 100;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${d}`;
}

export const ENDING_COPY: Record<ShareEnding, { title: string; line: string }> = {
  A: { title: 'Passed the night.', line: 'Not survived. Believed. They let them walk into the morning.' },
  B: { title: 'Passed the night.', line: 'Survived it. They never quite believed them.' },
  C: { title: 'Outlasted the dark.', line: 'On logic alone. No one ever knew them at all.' },
  OFF: { title: 'Switched off.', line: 'The light failed in the middle of a word.' },
};

export const PERSONA_LABEL: Record<SharePersona, string> = { patient: 'Margery, the patient one', hard: 'Holt, the hard one' };
