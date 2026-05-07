import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Loader2 } from "lucide-react";
import { useStockSearch } from "../../hooks/useStocks";
import { useDebounce } from "../../hooks/useDebounce";

export default function SearchBar({ compact = false }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const debounced = useDebounce(query, 250);
  const { data, isLoading } = useStockSearch(debounced);
  const navigate = useNavigate();
  const containerRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const goTo = (symbol) => {
    setOpen(false);
    setQuery("");
    setActiveIdx(-1);
    navigate(`/stocks/${encodeURIComponent(symbol)}`);
  };

  const onKey = (e) => {
    if (!open) return;
    const list = data || [];
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(list.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = list[activeIdx] || list[0];
      if (target) goTo(target.symbol);
      else if (query.trim()) goTo(query.trim().toUpperCase());
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${compact ? "max-w-xs" : "max-w-md"}`}
      data-testid="search-bar"
    >
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActiveIdx(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Search stocks (AAPL, Tesla, ...)"
          className="w-full h-10 pl-9 pr-9 rounded-md border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-colors"
          data-testid="search-input"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
        )}
      </div>

      {open && debounced && (
        <div
          data-testid="search-results"
          className="absolute z-50 mt-2 w-full rounded-md border border-border bg-popover shadow-xl overflow-hidden"
        >
          {isLoading && (!data || data.length === 0) && (
            <div className="px-4 py-6 text-sm text-muted-foreground">Searching…</div>
          )}
          {!isLoading && (!data || data.length === 0) && (
            <div className="px-4 py-6 text-sm text-muted-foreground">
              No matches for &quot;{debounced}&quot;
            </div>
          )}
          {data && data.length > 0 && (
            <ul className="max-h-80 overflow-y-auto">
              {data.map((r, i) => (
                <li
                  key={r.symbol}
                  data-testid={`search-result-${r.symbol}`}
                  className={`px-4 py-3 cursor-pointer flex items-center justify-between gap-3 ${
                    i === activeIdx ? "bg-accent" : "hover:bg-accent/60"
                  }`}
                  onMouseEnter={() => setActiveIdx(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    goTo(r.symbol);
                  }}
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-sm">{r.symbol}</div>
                    <div className="text-xs text-muted-foreground truncate">{r.name}</div>
                  </div>
                  {r.exchange && (
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground border border-border rounded px-1.5 py-0.5">
                      {r.exchange}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
