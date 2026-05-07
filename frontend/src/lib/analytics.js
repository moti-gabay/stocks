/**
 * Analytics abstraction — vendor-agnostic event tracking.
 *
 * Wire to PostHog/Mixpanel/Segment by swapping the implementations below.
 * The page already loads PostHog from index.html; we forward to it when present.
 */
const isProd = process.env.NODE_ENV === "production";

const _posthog = () =>
  typeof window !== "undefined" ? window.posthog : null;

export const analytics = {
  identify: (userId, traits = {}) => {
    try {
      _posthog()?.identify?.(userId, traits);
    } catch {
      /* ignore */
    }
  },
  track: (event, props = {}) => {
    try {
      _posthog()?.capture?.(event, props);
      if (!isProd) {
        // eslint-disable-next-line no-console
        console.debug("[analytics]", event, props);
      }
    } catch {
      /* ignore */
    }
  },
  page: (name, props = {}) => {
    try {
      _posthog()?.capture?.("$pageview", { name, ...props });
    } catch {
      /* ignore */
    }
  },
};

// Common event names — keep them centralised to avoid typos.
export const Events = {
  StockViewed: "stock_viewed",
  WatchlistAdded: "watchlist_added",
  WatchlistRemoved: "watchlist_removed",
  PortfolioPositionAdded: "portfolio_position_added",
  PortfolioPositionRemoved: "portfolio_position_removed",
  ChartTimeframeChanged: "chart_timeframe_changed",
  ChartTypeChanged: "chart_type_changed",
  CsvExported: "csv_exported",
  ThemeToggled: "theme_toggled",
  InsightsRequested: "insights_requested",
  PwaInstalled: "pwa_installed",
};
