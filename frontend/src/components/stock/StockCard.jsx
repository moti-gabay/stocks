import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import Sparkline from "./Sparkline";
import { fmtPrice, fmtPct, fmtChange } from "../../lib/format";

export default function StockCard({ item, variant = "default" }) {
  const positive = item.change_percent >= 0;
  return (
    <Link
      to={`/stocks/${encodeURIComponent(item.symbol)}`}
      data-testid={`stock-card-${item.symbol}`}
      className="card-base card-hover p-4 flex flex-col gap-3 group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono font-bold text-sm tracking-tight">
            {item.symbol}
          </div>
          <div className="text-xs text-muted-foreground truncate">{item.name}</div>
        </div>
        <span className={positive ? "pill-gain" : "pill-loss"}>
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {fmtPct(item.change_percent)}
        </span>
      </div>

      {variant === "default" && item.sparkline?.length > 1 && (
        <Sparkline data={item.sparkline} positive={positive} height={50} />
      )}

      <div className="flex items-baseline justify-between">
        <span className="font-mono font-semibold text-base tabular">
          ${fmtPrice(item.price)}
        </span>
        <span
          className={`font-mono text-xs ${positive ? "gain" : "loss"}`}
        >
          {fmtChange(item.change)}
        </span>
      </div>
    </Link>
  );
}
