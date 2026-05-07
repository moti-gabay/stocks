import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Star } from "lucide-react";
import {
  useStockQuote,
  useStockHistory,
  useWatchlist,
  useAddToWatchlist,
  useRemoveFromWatchlist,
} from "../hooks/useStocks";
import PriceWidget from "../components/stock/PriceWidget";
import KeyStats from "../components/stock/KeyStats";
import TimeframeSelector from "../components/chart/TimeframeSelector";
import { LineAreaChart, CandlestickChart } from "../components/chart/PriceChart";
import HistoryTable from "../components/table/HistoryTable";
import {
  ChartSkeleton,
  StatSkeleton,
  TableSkeleton,
  PriceWidgetSkeleton,
} from "../components/skeletons/Skeletons";
import InsightsCard from "../components/insights/InsightsCard";
import { analytics, Events } from "../lib/analytics";

export default function StockDetails() {
  const { symbol } = useParams();
  const sym = (symbol || "").toUpperCase();
  const [range, setRange] = useState("1M");
  const [chartType, setChartType] = useState("line");

  const { data: quote, isLoading: quoteLoading, error: quoteError } = useStockQuote(sym);
  const { data: hist, isLoading: histLoading } = useStockHistory(sym, range);
  const { data: watchlist } = useWatchlist();
  const addMut = useAddToWatchlist();
  const removeMut = useRemoveFromWatchlist();
  const { data: yearHist } = useStockHistory(sym, "1Y");

  const inWatchlist = useMemo(
    () => watchlist?.some((w) => w.symbol === sym),
    [watchlist, sym],
  );
  const positive = (quote?.change_percent ?? 0) >= 0;

  useEffect(() => {
    if (sym) analytics.track(Events.StockViewed, { symbol: sym });
  }, [sym]);

  if (quoteError) {
    return (
      <div className="card-base p-8 text-center" data-testid="stock-error">
        <h2 className="text-xl font-bold mb-2">Stock not found</h2>
        <p className="text-sm text-muted-foreground mb-4">
          {quoteError.message || `We couldn't find data for "${sym}"`}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="stock-details-page">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        data-testid="back-link"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        {quoteLoading ? <PriceWidgetSkeleton /> : <PriceWidget quote={quote} />}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!quote) return;
              if (inWatchlist) {
                removeMut.mutate({ symbol: sym });
                analytics.track(Events.WatchlistRemoved, { symbol: sym });
              } else {
                addMut.mutate({ symbol: sym, name: quote.name });
                analytics.track(Events.WatchlistAdded, { symbol: sym });
              }
            }}
            disabled={!quote || addMut.isPending || removeMut.isPending}
            data-testid="watchlist-toggle"
            className={`inline-flex items-center gap-2 h-11 px-4 rounded-md text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
              inWatchlist
                ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                : "border border-input bg-background hover:bg-accent"
            }`}
          >
            <Star className={`h-4 w-4 ${inWatchlist ? "fill-current" : ""}`} />
            {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
          </button>
        </div>
      </div>

      {/* Layout: chart on left, AI insights on right (lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="lg:col-span-2 card-base p-4 md:p-5 space-y-4" data-testid="chart-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <TimeframeSelector
              value={range}
              onChange={(tf) => {
                setRange(tf);
                analytics.track(Events.ChartTimeframeChanged, { tf, symbol: sym });
              }}
            />
            <div className="inline-flex p-1 bg-muted rounded-md border border-border">
              {[
                { id: "line", label: "Line" },
                { id: "candle", label: "Candles" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`charttype-${t.id}`}
                  onClick={() => {
                    setChartType(t.id);
                    analytics.track(Events.ChartTypeChanged, { type: t.id });
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-all ${
                    chartType === t.id
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          {histLoading ? (
            <ChartSkeleton height={380} />
          ) : !hist?.candles?.length ? (
            <div className="h-[380px] flex items-center justify-center text-sm text-muted-foreground">
              No chart data available
            </div>
          ) : chartType === "line" ? (
            <LineAreaChart data={hist.candles} range={range} positive={positive} />
          ) : (
            <CandlestickChart data={hist.candles} range={range} />
          )}
        </div>

        {/* AI Insights */}
        <div className="lg:col-span-1">
          <InsightsCard symbol={sym} />
        </div>
      </div>

      {/* Stats */}
      {quoteLoading ? <StatSkeleton /> : <KeyStats quote={quote} />}

      {/* About */}
      {quote?.description && (
        <div className="card-base p-6" data-testid="about-section">
          <h3 className="text-base font-semibold mb-2">About {quote.name}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {quote.description}
          </p>
          {(quote.sector || quote.industry) && (
            <div className="flex flex-wrap gap-2 mt-4 text-xs">
              {quote.sector && (
                <span className="border border-border rounded px-2 py-1 font-mono">
                  {quote.sector}
                </span>
              )}
              {quote.industry && (
                <span className="border border-border rounded px-2 py-1 font-mono">
                  {quote.industry}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {!yearHist ? (
        <TableSkeleton rows={8} />
      ) : (
        <HistoryTable symbol={sym} candles={yearHist.candles} />
      )}
    </div>
  );
}
