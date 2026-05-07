import React from "react";

export const SkeletonBlock = ({ className = "" }) => (
  <div className={`skeleton rounded-md ${className}`} />
);

export const CardSkeleton = () => (
  <div className="card-base p-5 space-y-3">
    <SkeletonBlock className="h-4 w-24" />
    <SkeletonBlock className="h-8 w-32" />
    <SkeletonBlock className="h-3 w-20" />
    <SkeletonBlock className="h-16 w-full" />
  </div>
);

export const ChartSkeleton = ({ height = 360 }) => (
  <div className="card-base p-5">
    <SkeletonBlock className="h-4 w-32 mb-4" />
    <SkeletonBlock className="w-full" style={{ height }} />
  </div>
);

export const TableSkeleton = ({ rows = 8 }) => (
  <div className="card-base divide-y divide-border">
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
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="card-base p-4 space-y-2">
        <SkeletonBlock className="h-3 w-20" />
        <SkeletonBlock className="h-5 w-24" />
      </div>
    ))}
  </div>
);
