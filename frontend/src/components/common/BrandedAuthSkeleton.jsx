import React from 'react';
import { Split } from 'lucide-react';

export default function BrandedAuthSkeleton({ message = 'Securing your session...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen w-full bg-bg text-text flex flex-col items-center justify-center p-6 relative transition-colors select-none"
    >
      <div className="flex flex-col items-center max-w-sm w-full text-center space-y-6">
        {/* Animated Brand Emblem */}
        <div className="relative flex items-center justify-center">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-sm border-2 border-line-strong bg-surface-2 text-accent relative">
            <Split className="w-8 h-8 font-bold" />
          </div>
        </div>

        {/* Brand Title & Status Message */}
        <div className="space-y-2">
          <span className="font-display text-2xl tracking-wide text-text block">
            Expense Splitter
          </span>
          <p className="text-xs font-semibold text-muted">
            {message}
          </p>
        </div>

        {/* High-Visibility Premium Loading Shimmer Bar */}
        <div className="w-48 h-1.5 rounded-sm border border-line bg-surface-2 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-24 rounded-sm bg-accent opacity-40 animate-shimmer" />
        </div>

        <span className="sr-only">Loading user session, please wait...</span>
      </div>
    </div>
  );
}
