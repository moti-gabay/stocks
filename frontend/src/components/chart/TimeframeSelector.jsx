import { TIMEFRAMES } from "../../types/stock";

export default function TimeframeSelector({ value, onChange }) {
  return (
    <div
      className="inline-flex p-1 bg-muted rounded-md border border-border"
      data-testid="timeframe-selector"
    >
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf}
          type="button"
          data-testid={`timeframe-${tf}`}
          onClick={() => onChange(tf)}
          className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-colors ${
            value === tf
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {tf}
        </button>
      ))}
    </div>
  );
}
