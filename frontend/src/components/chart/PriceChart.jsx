import { useMemo, useState } from "react";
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
  Customized,
} from "recharts";
import ChartTooltip from "./ChartTooltip";

const colors = {
  gain: "rgb(16 185 129)",
  loss: "rgb(244 63 94)",
  primary: "hsl(217 91% 60%)",
};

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

/**
 * Animated wrapper that fades between chart implementations on type change.
 * Uses opacity-only transition to avoid interfering with Recharts measurement.
 */
function FadeIn({ children, k }) {
  return (
    <div key={k} style={{ animation: "fade-in 300ms ease-out both" }}>
      {children}
    </div>
  );
}

/** Line/Area chart with smooth animation and hover crosshair. */
export function LineAreaChart({ data, range, height = 380, positive = true }) {
  const id = useMemo(() => `pc-${Math.random().toString(36).slice(2, 8)}`, []);
  const stroke = positive ? colors.gain : colors.loss;
  return (
    <FadeIn k={`line-${range}-${positive}`}>
      <div style={{ width: "100%", height }} data-testid="line-chart">
        <ResponsiveContainer>
          <AreaChart
            data={data}
            margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.4} />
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
              cursor={{
                stroke: "hsl(var(--muted-foreground))",
                strokeWidth: 1,
                strokeDasharray: "3 3",
              }}
              animationDuration={150}
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke={stroke}
              strokeWidth={2.25}
              fill={`url(#${id})`}
              animationDuration={650}
              animationEasing="ease-out"
              isAnimationActive={true}
              dot={false}
              activeDot={{
                r: 5,
                strokeWidth: 2,
                fill: stroke,
                stroke: "hsl(var(--background))",
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </FadeIn>
  );
}

/**
 * Candlestick rendered using Recharts Customized + raw <g>. We compute the
 * scale from the chart domain so wicks and bodies stay aligned even when
 * the dataset changes.
 */
function Candles({ xAxisMap, yAxisMap, data }) {
  if (!xAxisMap || !yAxisMap || !data?.length) return null;
  const xKeys = Object.keys(xAxisMap);
  const yKeys = Object.keys(yAxisMap);
  if (!xKeys.length || !yKeys.length) return null;
  const xAxis = xAxisMap[xKeys[0]];
  const yAxis = yAxisMap[yKeys[0]];
  const xScale = xAxis.scale;
  const yScale = yAxis.scale;
  const bandwidth =
    typeof xScale.bandwidth === "function" ? xScale.bandwidth() : 8;
  const candleWidth = Math.max(2, Math.min(14, bandwidth * 0.7 || 6));
  // For point scales (dataset spacing differences), approximate spacing
  let stepX = bandwidth;
  if (!stepX && data.length > 1) {
    const a = xScale(data[0].date);
    const b = xScale(data[1].date);
    stepX = Math.abs(b - a) * 0.7;
  }
  const w = Math.max(2, Math.min(14, (stepX || 6)));

  return (
    <g>
      {data.map((d, i) => {
        const cx = xScale(d.date);
        if (cx == null || Number.isNaN(cx)) return null;
        const yHigh = yScale(d.high);
        const yLow = yScale(d.low);
        const yOpen = yScale(d.open);
        const yClose = yScale(d.close);
        const isUp = d.close >= d.open;
        const color = isUp ? colors.gain : colors.loss;
        const bodyTop = Math.min(yOpen, yClose);
        const bodyHeight = Math.max(1, Math.abs(yClose - yOpen));
        return (
          <g key={i}>
            <line x1={cx} x2={cx} y1={yHigh} y2={yLow} stroke={color} strokeWidth={1} />
            <rect
              x={cx - w / 2}
              y={bodyTop}
              width={w}
              height={bodyHeight}
              fill={color}
              opacity={isUp ? 0.95 : 0.95}
              rx={1}
            />
          </g>
        );
      })}
    </g>
  );
}

export function CandlestickChart({ data, range, height = 380 }) {
  // We feed `close` to the area to drive the scale (transparent area), then
  // overlay candles via Customized for precise positioning.
  return (
    <FadeIn k={`candle-${range}-${data?.length ?? 0}`}>
      <div style={{ width: "100%", height }} data-testid="candlestick-chart">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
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
              cursor={{
                stroke: "hsl(var(--muted-foreground))",
                strokeWidth: 1,
                strokeDasharray: "3 3",
              }}
              animationDuration={150}
            />
            {/* Invisible area to anchor the y-scale to highs/lows */}
            <Area
              type="monotone"
              dataKey="high"
              stroke="transparent"
              fill="transparent"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="low"
              stroke="transparent"
              fill="transparent"
              isAnimationActive={false}
            />
            <Customized component={(props) => <Candles {...props} data={data} />} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </FadeIn>
  );
}
