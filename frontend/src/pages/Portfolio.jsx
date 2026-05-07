import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, X, Briefcase, Sparkles, TrendingUp, TrendingDown } from "lucide-react";
import { usePortfolio, useAddPosition, useRemovePosition } from "../hooks/useStocks";
import { fmtPrice, fmtPct, fmtCompact } from "../lib/format";
import { CardSkeleton } from "../components/skeletons/Skeletons";
import { analytics, Events } from "../lib/analytics";

const SECTOR_COLORS = [
  "rgb(59 130 246)",
  "rgb(16 185 129)",
  "rgb(245 158 11)",
  "rgb(244 63 94)",
  "rgb(168 85 247)",
  "rgb(20 184 166)",
  "rgb(236 72 153)",
  "rgb(251 191 36)",
];

function AddPositionForm({ onClose }) {
  const [symbol, setSymbol] = useState("");
  const [shares, setShares] = useState("");
  const [avgPrice, setAvgPrice] = useState("");
  const [error, setError] = useState("");
  const addMut = useAddPosition();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!symbol.trim() || !shares || !avgPrice) {
      setError("All fields are required");
      return;
    }
    try {
      await addMut.mutateAsync({
        symbol: symbol.trim().toUpperCase(),
        company_name: symbol.trim().toUpperCase(),
        shares: Number(shares),
        average_price: Number(avgPrice),
      });
      analytics.track(Events.PortfolioPositionAdded, { symbol });
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      data-testid="add-position-form"
      className="card-base p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Add Position</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="h-8 w-8 rounded-md hover:bg-accent flex items-center justify-center"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-1">
            Symbol
          </label>
          <input
            type="text"
            placeholder="AAPL"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            data-testid="position-symbol"
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-1">
            Shares
          </label>
          <input
            type="number"
            step="any"
            placeholder="10"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            data-testid="position-shares"
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-1">
            Avg Price
          </label>
          <input
            type="number"
            step="any"
            placeholder="150.00"
            value={avgPrice}
            onChange={(e) => setAvgPrice(e.target.value)}
            data-testid="position-price"
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>
      {error && (
        <p className="text-xs text-rose-500 font-medium" data-testid="position-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-md border border-input bg-background hover:bg-accent text-sm transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={addMut.isPending}
          data-testid="position-submit"
          className="h-9 px-4 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors disabled:opacity-60"
        >
          {addMut.isPending ? "Adding..." : "Add Position"}
        </button>
      </div>
    </form>
  );
}

function AllocationDonut({ positions }) {
  const total = positions.reduce((s, p) => s + (p.market_value || 0), 0);
  if (!total) return null;
  let acc = 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="card-base p-5" data-testid="allocation-donut">
      <h3 className="text-sm font-semibold mb-4">Allocation</h3>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <svg width="180" height="180" viewBox="0 0 180 180">
          <circle cx="90" cy="90" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="22" />
          {positions.map((p, i) => {
            const pct = (p.market_value || 0) / total;
            const dasharray = `${pct * circumference} ${circumference}`;
            const dashoffset = -acc * circumference;
            acc += pct;
            return (
              <circle
                key={p.id}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={SECTOR_COLORS[i % SECTOR_COLORS.length]}
                strokeWidth="22"
                strokeDasharray={dasharray}
                strokeDashoffset={dashoffset}
                transform="rotate(-90 90 90)"
                style={{ transition: "stroke-dasharray .6s ease-out" }}
              />
            );
          })}
        </svg>
        <div className="flex-1 w-full space-y-2 max-h-[180px] overflow-y-auto">
          {positions.map((p, i) => {
            const pct = ((p.market_value || 0) / total) * 100;
            return (
              <div key={p.id} className="flex items-center gap-2 text-sm">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] }}
                />
                <span className="font-mono font-semibold w-14">{p.symbol}</span>
                <span className="text-muted-foreground flex-1 truncate text-xs">
                  {p.company_name}
                </span>
                <span className="font-mono text-xs tabular">{pct.toFixed(1)}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PositionRow({ position, onRemove }) {
  const positive = (position.pnl || 0) >= 0;
  return (
    <div
      className="card-base card-hover p-4 grid grid-cols-2 md:grid-cols-6 gap-3 items-center"
      data-testid={`position-row-${position.symbol}`}
    >
      <Link
        to={`/stocks/${encodeURIComponent(position.symbol)}`}
        className="md:col-span-2 min-w-0"
      >
        <div className="font-mono font-bold text-sm">{position.symbol}</div>
        <div className="text-xs text-muted-foreground truncate">{position.company_name}</div>
        <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
          {position.shares} × ${fmtPrice(position.average_price)}
        </div>
      </Link>
      <div className="text-right md:text-left">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">
          Price
        </div>
        <div className="font-mono font-semibold tabular">${fmtPrice(position.current_price)}</div>
      </div>
      <div className="text-right md:text-left">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">
          Value
        </div>
        <div className="font-mono tabular">${fmtCompact(position.market_value)}</div>
      </div>
      <div className={`text-right md:text-left font-mono ${positive ? "gain" : "loss"}`}>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">
          P/L
        </div>
        {positive ? "+" : ""}${fmtPrice(Math.abs(position.pnl || 0))}
        <div className="text-xs">{fmtPct(position.pnl_percent)}</div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onRemove(position.id)}
          aria-label="Remove"
          data-testid={`position-remove-${position.symbol}`}
          className="h-8 w-8 rounded-md border border-border hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive flex items-center justify-center transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function Portfolio() {
  const { data, isLoading, error } = usePortfolio();
  const removeMut = useRemovePosition();
  const [showAdd, setShowAdd] = useState(false);

  const positions = useMemo(() => data?.positions || [], [data]);
  const totalValue = data?.total_value || 0;
  const totalPnl = data?.total_pnl || 0;
  const totalPnlPct = data?.total_pnl_percent || 0;
  const dayChange = data?.day_change || 0;
  const dayChangePct = data?.day_change_percent || 0;
  const positive = totalPnl >= 0;
  const dayPositive = dayChange >= 0;

  return (
    <div className="space-y-6" data-testid="portfolio-page">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex items-center gap-2">
            <Briefcase className="h-7 w-7 text-primary" /> Portfolio
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Track owned positions, P&amp;L, and allocation in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          data-testid="add-position-btn"
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Position
        </button>
      </div>

      {showAdd && <AddPositionForm onClose={() => setShowAdd(false)} />}

      {error && (
        <div className="card-base p-6 text-sm text-rose-500" data-testid="portfolio-error">
          Failed to load portfolio: {error.message}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card-base p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Total Value</div>
          <div className="font-mono font-bold text-2xl tabular">
            ${fmtCompact(totalValue)}
          </div>
        </div>
        <div className="card-base p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Total P/L</div>
          <div className={`font-mono font-bold text-2xl tabular ${positive ? "gain" : "loss"}`}>
            {positive ? "+" : "-"}${fmtCompact(Math.abs(totalPnl))}
          </div>
          <div className={`text-xs font-mono ${positive ? "gain" : "loss"}`}>
            {fmtPct(totalPnlPct)}
          </div>
        </div>
        <div className="card-base p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Today</div>
          <div className={`font-mono font-bold text-2xl tabular ${dayPositive ? "gain" : "loss"}`}>
            {dayPositive ? "+" : ""}${fmtPrice(dayChange)}
          </div>
          <div className={`text-xs font-mono ${dayPositive ? "gain" : "loss"}`}>
            {fmtPct(dayChangePct)}
          </div>
        </div>
        <div className="card-base p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Positions</div>
          <div className="font-mono font-bold text-2xl tabular">{positions.length}</div>
        </div>
      </div>

      {/* Allocation */}
      {positions.length > 0 && <AllocationDonut positions={positions} />}

      {/* Positions */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && positions.length === 0 && (
        <div className="card-base p-12 text-center" data-testid="portfolio-empty">
          <Sparkles className="h-10 w-10 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold mt-4">Build your portfolio</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-6 max-w-sm mx-auto">
            Add the stocks you own to track real-time value, gains, and allocation.
          </p>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Your First Position
          </button>
        </div>
      )}

      {positions.length > 0 && (
        <div className="space-y-3" data-testid="position-list">
          <div className="hidden md:grid grid-cols-6 gap-3 px-4 text-[11px] uppercase tracking-wider text-muted-foreground font-mono">
            <span className="col-span-2">Symbol</span>
            <span>Price</span>
            <span>Value</span>
            <span>P/L</span>
            <span></span>
          </div>
          {positions.map((p) => (
            <PositionRow
              key={p.id}
              position={p}
              onRemove={(id) => {
                removeMut.mutate({ id });
                analytics.track(Events.PortfolioPositionRemoved, { symbol: p.symbol });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
