import type { init } from '@sentry/nextjs';

// Keep stack locations for grouping. Free-form messages, request data and
// breadcrumbs can contain application input and are deliberately omitted.
// debug_meta and each frame's script path are kept: they hold only bundle
// file names and debug ids, and Sentry needs both to apply source maps.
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
      debug_meta: event.debug_meta,
      exception: {
        values: event.exception?.values?.map(exception => ({
          type: /^(TypeError|RangeError|ReferenceError|SyntaxError|Error)$/.test(exception.type ?? '') ? exception.type : 'Error',
          value: 'Application exception',
          stacktrace: {
            frames: exception.stacktrace?.frames?.map(frame => ({
              filename: frame.filename?.split(/[?#]/)[0]?.match(/(?:^|\/)([\w.-]+\.[cm]?js)$/)?.[1],
              abs_path: frame.abs_path?.split(/[?#]/)[0]?.match(/^[\w+.-]+:\/\/[^\s?#]*\.[cm]?js$/)?.[0],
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
