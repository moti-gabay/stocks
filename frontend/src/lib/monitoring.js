/**
 * Error monitoring abstraction.
 *
 * No-op by default. Wire `captureException` to Sentry/LogRocket/Rollbar by
 * importing their SDKs here and forwarding the calls.
 */
const isProd = process.env.NODE_ENV === "production";

export const monitoring = {
  init: () => {
    /* Initialize Sentry/etc. here when ready. */
  },
  captureException: (error, context = {}) => {
    if (!isProd) {
      // eslint-disable-next-line no-console
      console.error("[monitoring]", error, context);
    }
    // window.Sentry?.captureException(error, { extra: context });
  },
  captureMessage: (message, level = "info", context = {}) => {
    if (!isProd) {
      // eslint-disable-next-line no-console
      console.info(`[monitoring/${level}]`, message, context);
    }
    // window.Sentry?.captureMessage(message, { level, extra: context });
  },
  setUser: (user) => {
    // window.Sentry?.setUser?.(user);
  },
};
