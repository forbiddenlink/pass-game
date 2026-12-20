import { describe, expect, it } from 'vitest';
import type { ErrorEvent } from '@sentry/nextjs';
import { sentryOptions } from './sentry-options';

const debugMeta = {
  images: [
    {
      type: 'sourcemap',
      code_file: 'https://pass.example/_next/static/chunks/1o3v-nfbf_q1_.js',
      debug_id: '7d0f1b2a-3c4d-4e5f-8a9b-0c1d2e3f4a5b',
    },
  ],
};

function scrub(event: ErrorEvent) {
  return sentryOptions.beforeSend(event) as ErrorEvent;
}

describe('sentryOptions.beforeSend', () => {
  const event = {
    type: undefined,
    event_id: 'abc',
    message: 'player typed secret',
    debug_meta: debugMeta,
    exception: {
      values: [
        {
          type: 'Error',
          value: 'player typed secret',
          stacktrace: {
            frames: [
              {
                filename: 'https://pass.example/_next/static/chunks/1o3v-nfbf_q1_.js?v=1#x',
                abs_path: 'https://pass.example/_next/static/chunks/1o3v-nfbf_q1_.js?v=1#x',
                function: 'd2',
                lineno: 32,
                colno: 46864,
                in_app: true,
              },
            ],
          },
        },
      ],
    },
  } as ErrorEvent;

  it('keeps debug ids and the script path so source maps can apply', () => {
    const out = scrub(event);
    expect(out.debug_meta).toEqual(debugMeta);
    const frame = out.exception?.values?.[0]?.stacktrace?.frames?.[0];
    expect(frame?.abs_path).toBe('https://pass.example/_next/static/chunks/1o3v-nfbf_q1_.js');
    expect(frame?.lineno).toBe(32);
  });

  it('still drops free-form text', () => {
    const out = scrub(event);
    expect(out.message).toBeUndefined();
    expect(out.exception?.values?.[0]?.value).toBe('Application exception');
  });

  it('drops userinfo URLs and extra debug image fields', () => {
    const out = scrub({
      ...event,
      debug_meta: { images: [{ ...debugMeta.images[0], code_file: 'https://user:pw@pass.example/_next/static/a.js', extra: 'x' }] },
      exception: {
        values: [{ type: 'Error', stacktrace: { frames: [{ abs_path: 'https://user:pw@pass.example/_next/static/a.js' }] } }],
      },
    } as unknown as ErrorEvent);
    expect(out.debug_meta?.images?.[0]).toEqual({ type: 'sourcemap', debug_id: debugMeta.images[0].debug_id, code_file: '' });
    expect(out.exception?.values?.[0]?.stacktrace?.frames?.[0]?.abs_path).toBeUndefined();
  });

  it('drops a script path that is not a .js file', () => {
    const out = scrub({
      ...event,
      exception: {
        values: [{ type: 'Error', stacktrace: { frames: [{ abs_path: 'https://pass.example/play?name=alice' }] } }],
      },
    } as ErrorEvent);
    expect(out.exception?.values?.[0]?.stacktrace?.frames?.[0]?.abs_path).toBeUndefined();
  });
});
