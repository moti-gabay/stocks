import { ResponsiveContainer, AreaChart, Area, YAxis } from "recharts";

/** Lightweight sparkline used in cards and tables. */
export default function Sparkline({ data, positive = true, height = 40, width }) {
  const series = (data || []).map((v, i) => ({ i, v }));
  const stroke = positive
    ? "hsl(var(--success, 158 64% 38%))"
    : "hsl(var(--destructive))";
  const id = `spark-${positive ? "up" : "dn"}-${Math.random().toString(36).slice(2, 7)}`;
  if (series.length < 2) {
    return <div className="h-10" />;
  }
  return (
    <div style={{ width: width || "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={stroke}
            strokeWidth={1.75}
            fill={`url(#${id})`}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
