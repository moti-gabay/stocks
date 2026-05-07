/** Number / currency / percentage formatters used across the UI. */

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const decimal = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const integer = new Intl.NumberFormat("en-US");

export const fmtCurrency = (n, currency = "USD") => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const symbol = currency === "USD" ? "$" : "";
  return `${symbol}${decimal.format(n)}`;
};

export const fmtPrice = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return decimal.format(n);
};

export const fmtChange = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${decimal.format(n)}`;
};

export const fmtPct = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${decimal.format(n)}%`;
};

export const fmtCompact = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return compact.format(n);
};

export const fmtInt = (n) => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return integer.format(n);
};

export const fmtDate = (iso, opts = {}) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: opts.year ? "numeric" : undefined,
    });
  } catch {
    return iso;
  }
};

export const fmtDateTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};
