import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import Sparkline from "../stock/Sparkline";
import { fmtPrice, fmtPct } from "../../lib/format";

export default function IndexCard({ index }) {
  if (!index) return null;
  const positive = index.change_percent >= 0;
  return (
    <div
      className="card-base p-4 flex items-center justify-between gap-4"
      data-testid={`index-card-${index.symbol}`}
    >
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground uppercase tracking-wider">
          {index.name}
        </div>
        <div className="font-mono text-xl font-bold tabular mt-1">
          {fmtPrice(index.price)}
        </div>
        <div
          className={`inline-flex items-center gap-1 mt-1 font-mono text-xs ${
            positive ? "gain" : "loss"
          }`}
        >
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {fmtPct(index.change_percent)}
        </div>
      </div>
      <div className="w-24 hidden sm:block">
        <Sparkline data={index.sparkline} positive={positive} height={50} />
      </div>
    </div>
  );
}
