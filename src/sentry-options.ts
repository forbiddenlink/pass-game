import type { init } from '@sentry/nextjs';

// Keep stack locations for grouping. Free-form messages, request data and
// breadcrumbs can contain application input and are deliberately omitted.
// debug_meta and each frame's script path are kept: they hold only bundle
// file names and debug ids, and Sentry needs both to apply source maps.
// A bundle path: Next's client chunks under /_next/static/, or server code
// reported as app:///. Anything else, including a URL with userinfo, is dropped.
const BUNDLE_PATH = /^(?:https?:\/\/[A-Za-z0-9.-]+(?::\d+)?\/_next\/static\/|app:\/\/\/)[\w\/.\[\]-]+\.[cm]?js$/;
const bundlePath = (path?: string) => path?.split(/[?#]/)[0]?.match(BUNDLE_PATH)?.[0];

export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: 'production',
  sendDefaultPii: false,
  maxBreadcrumbs: 0,
  tracesSampleRate: 0,
  beforeSend(event) {
    return {
      type: event.type,
      event_id: event.event_id,
      timestamp: event.timestamp,
      platform: event.platform,
      environment: event.environment,
      release: event.release,
      level: event.level,
      debug_meta: event.debug_meta?.images && {
        images: event.debug_meta.images.flatMap(image =>
          image.type === 'sourcemap' && typeof image.debug_id === 'string'
            ? [{ type: 'sourcemap' as const, debug_id: image.debug_id, code_file: bundlePath(image.code_file) ?? '' }]
            : [],
        ),
      },
      exception: {
        values: event.exception?.values?.map(exception => ({
          type: /^(TypeError|RangeError|ReferenceError|SyntaxError|Error)$/.test(exception.type ?? '') ? exception.type : 'Error',
          value: 'Application exception',
          stacktrace: {
            frames: exception.stacktrace?.frames?.map(frame => ({
              filename: frame.filename?.split(/[?#]/)[0]?.match(/(?:^|\/)([\w.-]+\.[cm]?js)$/)?.[1],
              abs_path: bundlePath(frame.abs_path),
              function: frame.function?.match(/^[\w.$<> ]{1,100}$/)?.[0],
              lineno: frame.lineno,
              colno: frame.colno,
              in_app: frame.in_app,
            })),
          },
        })),
      },
    };
  },
} satisfies NonNullable<Parameters<typeof init>[0]>;
