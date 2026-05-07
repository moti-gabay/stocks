import { useTrending, useMarketOverview } from "../hooks/useStocks";
import StockCard from "../components/stock/StockCard";
import IndexCard from "../components/stock/IndexCard";
import { CardSkeleton } from "../components/skeletons/Skeletons";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";

const Section = ({ title, icon: Icon, items, accent, isLoading }) => (
  <section className="space-y-4" data-testid={`section-${title.toLowerCase().replace(/\s+/g, "-")}`}>
    <div className="flex items-center gap-2">
      <Icon className={`h-4 w-4 ${accent || ""}`} />
      <h2 className="text-base md:text-lg font-bold tracking-tight">{title}</h2>
    </div>
    {isLoading ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items?.map((it) => (
          <StockCard key={it.symbol} item={it} />
        ))}
      </div>
    )}
  </section>
);

export default function Dashboard() {
  const { data: trending, isLoading: trendingLoading, error: trendingError } = useTrending();
  const { data: indices, isLoading: indicesLoading } = useMarketOverview();

  return (
    <div className="space-y-10" data-testid="dashboard-page">
      {/* Hero / Market Overview */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight">
              Market Overview
            </h1>
            <p className="text-sm md:text-base text-muted-foreground mt-2">
              Real-time global market intelligence — updated continuously.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {indicesLoading
            ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
            : indices?.map((idx) => <IndexCard key={idx.symbol} index={idx} />)}
        </div>
      </section>

      {trendingError && (
        <div
          data-testid="trending-error"
          className="card-base p-6 text-sm text-rose-500"
        >
          Failed to load market data: {trendingError.message}
        </div>
      )}

      <Section
        title="Top Gainers"
        icon={TrendingUp}
        items={trending?.gainers}
        accent="gain"
        isLoading={trendingLoading}
      />
      <Section
        title="Top Losers"
        icon={TrendingDown}
        items={trending?.losers}
        accent="loss"
        isLoading={trendingLoading}
      />
      <Section
        title="Most Active"
        icon={Activity}
        items={trending?.active}
        accent="text-primary"
        isLoading={trendingLoading}
      />
    </div>
  );
}
