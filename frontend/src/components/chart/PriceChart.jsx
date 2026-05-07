import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
  ComposedChart,
  Bar,
  Cell,
} from "recharts";
import ChartTooltip from "./ChartTooltip";

const colorStroke = "hsl(217 91% 60%)";
const gain = "rgb(16 185 129)";
const loss = "rgb(244 63 94)";

function formatTick(date, range) {
  if (!date) return "";
  const d = new Date(date);
  if (range === "1D" || range === "1W") {
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }
  if (range === "5Y" || range === "1Y") {
    return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Line/Area chart — smooth, animated, with custom tooltip. */
export function LineAreaChart({ data, range, height = 380, positive = true }) {
  const id = useMemo(() => `pc-${Math.random().toString(36).slice(2, 8)}`, []);
  const stroke = positive ? gain : loss;
  return (
    <div style={{ width: "100%", height }} data-testid="line-chart">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => formatTick(d, range)}
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
            tickLine={false}
            axisLine={false}
            minTickGap={40}
          />
          <YAxis
            domain={["auto", "auto"]}
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${v.toFixed(0)}`}
            width={60}
            orientation="right"
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          <Area
            type="monotone"
            dataKey="close"
            stroke={stroke}
            strokeWidth={2}
            fill={`url(#${id})`}
            animationDuration={500}
            isAnimationActive={true}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, fill: "hsl(var(--background))" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Candlestick rendered using Recharts' Bar with custom shape.
 */
function CandleShape(props) {
  const { x, y, width, height, payload } = props;
  if (!payload) return null;
  const { open, close, high, low } = payload;
  const isUp = close >= open;
  const color = isUp ? gain : loss;
  // Recharts maps the bar y to min(open,close) and height to body span.
  // We get the y scaled — derive from the existing y/height of the bar.
  const bodyTop = y;
  const bodyBottom = y + height;

  // Compute wick coordinates using the same scale: ratio relative to body
  const range = Math.max(0.0001, Math.max(high, open, close) - Math.min(low, open, close));
  const pixelPerUnit = height / Math.max(0.0001, Math.abs(close - open));
  // Better: compute relative to high/low — recompute via linear mapping using payload.
  // We'll instead approximate: use the body coordinates only and add wicks proportionally.
  const bodyHigh = Math.max(open, close);
  const bodyLow = Math.min(open, close);
  const wickTop = bodyTop - ((high - bodyHigh) * pixelPerUnit || 0);
  const wickBottom = bodyBottom + ((bodyLow - low) * pixelPerUnit || 0);
  const cx = x + width / 2;
  return (
    <g>
      <line x1={cx} x2={cx} y1={wickTop} y2={wickBottom} stroke={color} strokeWidth={1} />
      <rect
        x={x}
        y={bodyTop}
        width={Math.max(2, width)}
        height={Math.max(1, height)}
        fill={color}
        opacity={0.95}
      />
    </g>
  );
}

export function CandlestickChart({ data, range, height = 380 }) {
  // Provide bar value as |open - close|. Use stackId trick to place it correctly.
  const enriched = useMemo(
    () =>
      (data || []).map((d) => ({
        ...d,
        // For Recharts' Bar to render at min(open,close) baseline:
        // baseline = min(open, close), bar height = |open-close|
        _baseline: Math.min(d.open, d.close),
        _body: Math.abs(d.open - d.close) || 0.01,
      })),
    [data],
  );

  return (
    <div style={{ width: "100%", height }} data-testid="candlestick-chart">
      <ResponsiveContainer>
        <ComposedChart data={enriched} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => formatTick(d, range)}
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
            tickLine={false}
            axisLine={false}
            minTickGap={40}
          />
          <YAxis
            domain={["auto", "auto"]}
            stroke="hsl(var(--muted-foreground))"
            tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${v.toFixed(0)}`}
            width={60}
            orientation="right"
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "hsl(var(--accent))", opacity: 0.4 }} />
          {/* Invisible baseline bar to position body */}
          <Bar dataKey="_baseline" stackId="c" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="_body" stackId="c" shape={<CandleShape />} isAnimationActive={true} animationDuration={400}>
            {enriched.map((d, i) => (
              <Cell key={i} fill={d.close >= d.open ? gain : loss} />
            ))}
          </Bar>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
