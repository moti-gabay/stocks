import { fmtPrice, fmtChange, fmtPct } from "../../lib/format";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

export default function PriceWidget({ quote }) {
  if (!quote) return null;
  const positive = quote.change_percent >= 0;
  return (
    <div className="flex flex-col gap-2" data-testid="price-widget">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="font-mono uppercase tracking-wider">{quote.symbol}</span>
        {quote.exchange && (
          <span className="border border-border rounded px-1.5 py-0.5 text-[10px] uppercase">
            {quote.exchange}
          </span>
        )}
      </div>
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{quote.name}</h1>
      <div className="flex flex-wrap items-baseline gap-3 mt-1">
        <span className="font-mono text-4xl md:text-5xl font-bold tabular">
          ${fmtPrice(quote.price)}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-mono text-sm md:text-base ${
            positive ? "gain" : "loss"
          }`}
          data-testid="price-change"
        >
          {positive ? (
            <ArrowUpRight className="h-4 w-4" />
          ) : (
            <ArrowDownRight className="h-4 w-4" />
          )}
          {fmtChange(quote.change)} ({fmtPct(quote.change_percent)})
        </span>
      </div>
    </div>
  );
}
