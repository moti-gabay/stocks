import React from "react";

export const SkeletonBlock = ({ className = "", style }) => (
  <div className={`skeleton rounded-md ${className}`} style={style} />
);

export const CardSkeleton = () => (
  <div className="card-base p-4 space-y-3">
    <div className="flex items-center justify-between">
      <SkeletonBlock className="h-3.5 w-14" />
      <SkeletonBlock className="h-4 w-12 rounded-full" />
    </div>
    <SkeletonBlock className="h-12 w-full" />
    <div className="flex items-center justify-between">
      <SkeletonBlock className="h-5 w-20" />
      <SkeletonBlock className="h-3.5 w-12" />
    </div>
  </div>
);

export const ChartSkeleton = ({ height = 380 }) => (
  <div className="card-base p-5 space-y-4">
    <div className="flex items-center justify-between">
      <SkeletonBlock className="h-7 w-44" />
      <SkeletonBlock className="h-7 w-32" />
    </div>
    <div className="relative" style={{ height }}>
      <div className="absolute inset-0 skeleton rounded" />
      {/* Decorative chart-like overlay */}
      <svg
        viewBox="0 0 400 200"
        className="absolute inset-0 w-full h-full opacity-30"
        preserveAspectRatio="none"
      >
        <path
          d="M0 130 L50 110 L100 120 L150 80 L200 95 L250 60 L300 75 L350 40 L400 55"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
      </svg>
    </div>
  </div>
);

export const TableSkeleton = ({ rows = 8 }) => (
  <div className="card-base divide-y divide-border">
    <div className="grid grid-cols-6 gap-4 p-4 bg-muted/30">
      {Array.from({ length: 6 }).map((_, j) => (
        <SkeletonBlock key={j} className="h-3 w-16" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="grid grid-cols-6 gap-4 p-4">
        {Array.from({ length: 6 }).map((_, j) => (
          <SkeletonBlock key={j} className="h-4" />
        ))}
      </div>
    ))}
  </div>
);

export const StatSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="border border-border rounded-lg p-4 space-y-2">
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-5 w-24" />
      </div>
    ))}
  </div>
);

export const PriceWidgetSkeleton = () => (
  <div className="space-y-3" data-testid="price-skeleton">
    <SkeletonBlock className="h-3 w-20" />
    <SkeletonBlock className="h-8 w-64" />
    <SkeletonBlock className="h-12 w-48" />
  </div>
);
