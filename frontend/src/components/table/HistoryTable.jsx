import { useMemo, useState } from "react";
import { ChevronUp, ChevronDown, Download, ArrowUpDown } from "lucide-react";
import { fmtDate, fmtPrice, fmtInt } from "../../lib/format";
import { toCsv, downloadCsv } from "../../lib/csv";

const COLUMNS = [
  { key: "date", label: "Date" },
  { key: "open", label: "Open" },
  { key: "high", label: "High" },
  { key: "low", label: "Low" },
  { key: "close", label: "Close" },
  { key: "volume", label: "Volume" },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50];

export default function HistoryTable({ symbol, candles }) {
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => {
    let rows = (candles || []).map((c) => ({
      ...c,
      _ts: new Date(c.date).getTime(),
    }));
    if (from) {
      const f = new Date(from).getTime();
      rows = rows.filter((r) => r._ts >= f);
    }
    if (to) {
      const t = new Date(to).getTime() + 86400_000; // inclusive
      rows = rows.filter((r) => r._ts <= t);
    }
    rows.sort((a, b) => {
      const av = sortKey === "date" ? a._ts : a[sortKey];
      const bv = sortKey === "date" ? b._ts : b[sortKey];
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return rows;
  }, [candles, sortKey, sortDir, from, to]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const onSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const onExport = () => {
    const csv = toCsv(filtered, [
      { label: "Date", value: (r) => new Date(r.date).toISOString().slice(0, 10) },
      { label: "Open", value: (r) => r.open },
      { label: "High", value: (r) => r.high },
      { label: "Low", value: (r) => r.low },
      { label: "Close", value: (r) => r.close },
      { label: "Volume", value: (r) => r.volume },
    ]);
    downloadCsv(`${symbol}-history.csv`, csv);
  };

  return (
    <div className="card-base" data-testid="history-table">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-base">Historical Data</h3>
          <span className="text-xs text-muted-foreground font-mono">
            {filtered.length} rows
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2 rounded-md border border-input bg-background text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="filter-from"
            aria-label="From date"
          />
          <span className="text-xs text-muted-foreground">→</span>
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="h-9 px-2 rounded-md border border-input bg-background text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid="filter-to"
            aria-label="To date"
          />
          <button
            type="button"
            onClick={onExport}
            data-testid="export-csv"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium transition-colors"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-muted-foreground bg-muted/40 font-mono">
              {COLUMNS.map((c) => (
                <th key={c.key} className="text-left px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => onSort(c.key)}
                    data-testid={`sort-${c.key}`}
                    className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                  >
                    {c.label}
                    {sortKey === c.key ? (
                      sortDir === "asc" ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="text-center py-12 text-muted-foreground">
                  No data for selected filter
                </td>
              </tr>
            )}
            {pageRows.map((r, i) => (
              <tr
                key={`${r.date}-${i}`}
                className="border-t border-border hover:bg-muted/40 transition-colors"
              >
                <td className="px-4 py-2.5 font-mono">{fmtDate(r.date, { year: true })}</td>
                <td className="px-4 py-2.5 font-mono">${fmtPrice(r.open)}</td>
                <td className="px-4 py-2.5 font-mono gain">${fmtPrice(r.high)}</td>
                <td className="px-4 py-2.5 font-mono loss">${fmtPrice(r.low)}</td>
                <td className="px-4 py-2.5 font-mono font-semibold">${fmtPrice(r.close)}</td>
                <td className="px-4 py-2.5 font-mono text-muted-foreground">
                  {fmtInt(r.volume)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3 border-t border-border text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="h-8 rounded border border-input bg-background px-1 font-mono focus:outline-none focus:ring-1 focus:ring-ring"
            data-testid="page-size"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-8 px-3 rounded border border-input bg-background hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            data-testid="page-prev"
          >
            Prev
          </button>
          <span className="font-mono px-2 text-muted-foreground">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-8 px-3 rounded border border-input bg-background hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            data-testid="page-next"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
