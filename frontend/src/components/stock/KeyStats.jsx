import { fmtCompact, fmtPrice, fmtInt } from "../../lib/format";

const Stat = ({ label, value, mono = true }) => (
  <div className="flex flex-col gap-1 p-4 border border-border rounded-lg">
    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
    <span
      className={`text-base font-semibold ${mono ? "font-mono tabular" : ""}`}
    >
      {value ?? "—"}
    </span>
  </div>
);

export default function KeyStats({ quote }) {
  if (!quote) return null;
  return (
    <div
      className="grid grid-cols-2 md:grid-cols-4 gap-3"
      data-testid="key-stats"
    >
      <Stat
        label="Market Cap"
        value={quote.market_cap ? `$${fmtCompact(quote.market_cap)}` : "—"}
      />
      <Stat
        label="Volume"
        value={quote.volume ? fmtCompact(quote.volume) : "—"}
      />
      <Stat
        label="P/E Ratio"
        value={quote.pe_ratio ? fmtPrice(quote.pe_ratio) : "—"}
      />
      <Stat label="EPS" value={quote.eps ? `$${fmtPrice(quote.eps)}` : "—"} />
      <Stat
        label="52W High"
        value={quote.week52_high ? `$${fmtPrice(quote.week52_high)}` : "—"}
      />
      <Stat
        label="52W Low"
        value={quote.week52_low ? `$${fmtPrice(quote.week52_low)}` : "—"}
      />
      <Stat
        label="Open"
        value={quote.open ? `$${fmtPrice(quote.open)}` : "—"}
      />
      <Stat
        label="Prev Close"
        value={quote.previous_close ? `$${fmtPrice(quote.previous_close)}` : "—"}
      />
      <Stat
        label="Day High"
        value={quote.day_high ? `$${fmtPrice(quote.day_high)}` : "—"}
      />
      <Stat
        label="Day Low"
        value={quote.day_low ? `$${fmtPrice(quote.day_low)}` : "—"}
      />
      <Stat
        label="Beta"
        value={quote.beta ? fmtPrice(quote.beta) : "—"}
      />
      <Stat
        label="Dividend Yield"
        value={
          quote.dividend_yield != null
            ? `${(quote.dividend_yield * 100).toFixed(2)}%`
            : "—"
        }
      />
    </div>
  );
}
