import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Star, X } from "lucide-react";
import { useWatchlist, useRemoveFromWatchlist, useStockQuote } from "../hooks/useStocks";
import { fmtPrice, fmtPct, fmtChange } from "../lib/format";
import { CardSkeleton } from "../components/skeletons/Skeletons";

function WatchlistRow({ item, onRemove, isRemoving }) {
  const { data: quote, isLoading } = useStockQuote(item.symbol);
  const positive = (quote?.change_percent ?? 0) >= 0;
  return (
    <div
      className="card-base card-hover p-4 flex items-center gap-4"
      data-testid={`watchlist-row-${item.symbol}`}
    >
      <Link
        to={`/stocks/${encodeURIComponent(item.symbol)}`}
        className="flex-1 min-w-0 grid grid-cols-2 md:grid-cols-4 gap-3 items-center"
      >
        <div className="min-w-0">
          <div className="font-mono font-bold text-sm">{item.symbol}</div>
          <div className="text-xs text-muted-foreground truncate">
            {item.company_name}
          </div>
        </div>
        <div className="font-mono font-semibold text-sm tabular text-right md:text-left">
          {isLoading ? <span className="skeleton inline-block w-16 h-4 rounded" /> : `$${fmtPrice(quote?.price)}`}
        </div>
        <div className={`font-mono text-sm ${positive ? "gain" : "loss"} text-right md:text-left`}>
          {isLoading ? <span className="skeleton inline-block w-12 h-4 rounded" /> : fmtChange(quote?.change)}
        </div>
        <div className={`font-mono text-sm ${positive ? "gain" : "loss"} text-right md:text-left`}>
          {isLoading ? <span className="skeleton inline-block w-12 h-4 rounded" /> : fmtPct(quote?.change_percent)}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => onRemove(item.symbol)}
        disabled={isRemoving}
        data-testid={`watchlist-remove-${item.symbol}`}
        aria-label={`Remove ${item.symbol}`}
        className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-border hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function Watchlist() {
  const { data, isLoading, error } = useWatchlist();
  const removeMut = useRemoveFromWatchlist();

  const items = useMemo(() => data || [], [data]);

  return (
    <div className="space-y-6" data-testid="watchlist-page">
      <div className="flex items-baseline justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Watchlist
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {items.length} {items.length === 1 ? "stock" : "stocks"} you&apos;re tracking.
          </p>
        </div>
      </div>

      {error && (
        <div className="card-base p-6 text-sm text-rose-500" data-testid="watchlist-error">
          Failed to load watchlist: {error.message}
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <div
          data-testid="watchlist-empty"
          className="card-base p-12 text-center"
        >
          <Star className="h-10 w-10 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold mt-4">No stocks yet</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-6 max-w-sm mx-auto">
            Use the search bar to find stocks, then click the star to add them to your watchlist.
          </p>
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
          >
            Browse Dashboard
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-3" data-testid="watchlist-list">
          <div className="px-4 py-2 grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px] uppercase tracking-wider text-muted-foreground font-mono">
            <span>Symbol</span>
            <span className="hidden md:inline">Price</span>
            <span className="hidden md:inline">Change</span>
            <span className="hidden md:inline">% Change</span>
          </div>
          {items.map((it) => (
            <WatchlistRow
              key={it.id}
              item={it}
              onRemove={(s) => removeMut.mutate({ symbol: s })}
              isRemoving={removeMut.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
