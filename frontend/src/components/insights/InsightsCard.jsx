import { useStockInsights } from "../../hooks/useStocks";
import { Sparkles, TrendingUp, TrendingDown, Minus, Activity, Shield, Zap, AlertCircle } from "lucide-react";
import { fmtPrice } from "../../lib/format";

const SIGNAL_META = {
  bullish: { icon: TrendingUp, label: "Bullish", cls: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
  bearish: { icon: TrendingDown, label: "Bearish", cls: "text-rose-500 bg-rose-500/10 border-rose-500/20" },
  neutral: { icon: Minus, label: "Neutral", cls: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
};

const SENTIMENT_META = {
  positive: { label: "Positive", cls: "text-emerald-500" },
  negative: { label: "Negative", cls: "text-rose-500" },
  mixed: { label: "Mixed", cls: "text-amber-500" },
  neutral: { label: "Neutral", cls: "text-muted-foreground" },
};

function RiskMeter({ score }) {
  const pct = Math.max(0, Math.min(100, (score / 10) * 100));
  // Gradient: low (green) → mid (amber) → high (rose)
  return (
    <div className="space-y-1.5" data-testid="risk-meter">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
          <Shield className="h-3 w-3" /> Risk
        </span>
        <span className="font-mono font-semibold text-sm tabular">{score}/10</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden relative">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, rgb(16 185 129), rgb(245 158 11) ${50 / (pct / 100 || 1)}%, rgb(244 63 94))`,
          }}
        />
      </div>
    </div>
  );
}

function ConfidenceBar({ confidence, signal }) {
  const pct = Math.round((confidence || 0) * 100);
  const color = signal === "bullish" ? "bg-emerald-500" : signal === "bearish" ? "bg-rose-500" : "bg-amber-500";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
          <Zap className="h-3 w-3" /> Confidence
        </span>
        <span className="font-mono font-semibold text-sm tabular">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full ${color} transition-all duration-700 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function InsightSkeleton() {
  return (
    <div className="card-base p-5 md:p-6 space-y-4" data-testid="insights-loading">
      <div className="flex items-center gap-2">
        <div className="skeleton h-5 w-5 rounded" />
        <div className="skeleton h-4 w-32 rounded" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="skeleton h-16 rounded" />
        <div className="skeleton h-16 rounded" />
      </div>
      <div className="skeleton h-20 rounded" />
      <div className="grid grid-cols-2 gap-4">
        <div className="skeleton h-16 rounded" />
        <div className="skeleton h-16 rounded" />
      </div>
    </div>
  );
}

export default function InsightsCard({ symbol }) {
  const { data, isLoading, error } = useStockInsights(symbol);

  if (isLoading) return <InsightSkeleton />;

  if (error) {
    return (
      <div className="card-base p-5 flex items-start gap-3" data-testid="insights-error">
        <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold">AI insights unavailable</h3>
          <p className="text-xs text-muted-foreground mt-1">{error.message}</p>
        </div>
      </div>
    );
  }

  const insights = data?.insights;
  if (!insights) return null;

  const meta = SIGNAL_META[insights.signal] || SIGNAL_META.neutral;
  const SignalIcon = meta.icon;
  const sentMeta = SENTIMENT_META[insights.sentiment] || SENTIMENT_META.neutral;
  const support = insights.key_levels?.support;
  const resistance = insights.key_levels?.resistance;

  return (
    <div className="card-base p-5 md:p-6 space-y-5" data-testid="insights-card">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="text-base font-semibold">AI Insights</h3>
          <span className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground border border-border px-1.5 py-0.5 rounded">
            {insights._source === "claude-sonnet-4-5" ? "Claude" : "Heuristic"}
          </span>
        </div>
        <div className={`pill border ${meta.cls}`}>
          <SignalIcon className="h-3 w-3" />
          {meta.label}
        </div>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-2 gap-4">
        <ConfidenceBar confidence={insights.confidence} signal={insights.signal} />
        <RiskMeter score={insights.risk_score} />
      </div>

      {/* Technical summary */}
      <div className="space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
          <Activity className="h-3 w-3" /> Technical Analysis
        </div>
        <p className="text-sm leading-relaxed">{insights.technical_summary}</p>
      </div>

      {/* Sentiment */}
      <div className="space-y-1.5">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center justify-between">
          <span>News Sentiment</span>
          <span className={`font-mono ${sentMeta.cls}`}>{sentMeta.label}</span>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {insights.sentiment_summary}
        </p>
      </div>

      {/* Outlooks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
        <div className="space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Short-term · 1-2 weeks</div>
          <p className="text-sm">{insights.short_term_outlook}</p>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Long-term · 6+ months</div>
          <p className="text-sm">{insights.long_term_outlook}</p>
        </div>
      </div>

      {/* Key levels */}
      {(support || resistance) && (
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border">
          {support != null && (
            <div className="text-center">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Support</div>
              <div className="font-mono font-bold text-base text-emerald-500 mt-1">${fmtPrice(support)}</div>
            </div>
          )}
          {resistance != null && (
            <div className="text-center">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Resistance</div>
              <div className="font-mono font-bold text-base text-rose-500 mt-1">${fmtPrice(resistance)}</div>
            </div>
          )}
        </div>
      )}

      <p className="text-[10px] text-muted-foreground italic pt-2 border-t border-border">
        Not financial advice. Always do your own research.
      </p>
    </div>
  );
}
