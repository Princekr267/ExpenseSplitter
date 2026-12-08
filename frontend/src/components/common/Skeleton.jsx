import React from 'react';

/**
 * Shimmer skeleton loading components matching surface and border design tokens.
 */
export function Skeleton({ className = '', ...props }) {
  return (
    <div
      className={`skeleton-shimmer rounded-sm ${className}`}
      {...props}
    />
  );
}

export function SkeletonCard({ count = 1 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="border border-line bg-surface p-5 rounded-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-1/3 h-5 skeleton-shimmer rounded-sm" />
            <div className="w-16 h-5 skeleton-shimmer rounded-sm" />
          </div>
          <div className="space-y-2">
            <div className="w-full h-3.5 skeleton-shimmer rounded-sm" />
            <div className="w-2/3 h-3.5 skeleton-shimmer rounded-sm" />
          </div>
          <div className="pt-3 border-t border-line flex items-center justify-between">
            <div className="w-24 h-3 skeleton-shimmer rounded-sm" />
            <div className="w-16 h-3 skeleton-shimmer rounded-sm" />
          </div>
        </div>
      ))}
    </>
  );
}

export function SkeletonRow({ count = 3 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="border border-line bg-surface p-3.5 rounded-sm flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm skeleton-shimmer" />
            <div className="space-y-1.5">
              <div className="w-28 h-3.5 skeleton-shimmer rounded-sm" />
              <div className="w-16 h-2.5 skeleton-shimmer rounded-sm" />
            </div>
          </div>
          <div className="w-20 h-4 skeleton-shimmer rounded-sm" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStat({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="border border-line bg-surface p-4 rounded-sm space-y-2"
        >
          <div className="w-20 h-3 skeleton-shimmer rounded-sm" />
          <div className="w-28 h-7 skeleton-shimmer rounded-sm" />
          <div className="w-24 h-2.5 skeleton-shimmer rounded-sm" />
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
