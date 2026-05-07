import { fmtPrice, fmtDateTime, fmtInt } from "../../lib/format";

export default function ChartTooltip({ active, payload, valueKey = "close" }) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-popover/95 backdrop-blur-md shadow-xl p-3 text-xs space-y-1 min-w-[160px]">
      <div className="text-muted-foreground font-mono">
        {fmtDateTime(data.date)}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Open</span>
        <span className="font-mono font-medium">${fmtPrice(data.open)}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">High</span>
        <span className="font-mono font-medium gain">${fmtPrice(data.high)}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Low</span>
        <span className="font-mono font-medium loss">${fmtPrice(data.low)}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Close</span>
        <span className="font-mono font-bold">${fmtPrice(data.close)}</span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-border mt-1">
        <span className="text-muted-foreground">Volume</span>
        <span className="font-mono">{fmtInt(data.volume)}</span>
      </div>
    </div>
  );
}
