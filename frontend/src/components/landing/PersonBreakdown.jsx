import React from 'react';
import { AnimatedProgressBar } from '../../motion/index.js';

/**
 * Per-person breakdown for Flat 402, November.
 * Four bills — Rent ₹12,000, Electricity ₹1,800, Groceries ₹2,400,
 * Wi-Fi ₹999 — total ₹17,199, split three ways: ₹5,733 each.
 * Aarav paid Rent + Wi-Fi (₹12,999), Diya paid Electricity (₹1,800),
 * Rohan paid Groceries (₹2,400). Aarav overpaid, so the ledger says
 * the others owe him — not the other way round.
 */
const PEOPLE = [
  {
    name: 'Aarav',
    color: '#08b98d',
    share: 5733,
    paid: 12999,
    status: 'Cleared',
    pill: 'bg-violet-500/[0.07] text-violet-700 dark:text-violet-300 border-violet-500/20',
    note: 'Aarav is owed ₹7,266',
  },
  {
    name: 'Diya',
    color: '#d97706',
    share: 5733,
    paid: 1800,
    status: 'Pending',
    pill: 'bg-rose-500/[0.07] text-rose-700 dark:text-rose-300 border-rose-500/20',
    note: 'Still to pay ₹3,933',
  },
  {
    name: 'Rohan',
    color: '#0284c7',
    share: 5733,
    paid: 2400,
    status: 'Pending',
    pill: 'bg-rose-500/[0.07] text-rose-700 dark:text-rose-300 border-rose-500/20',
    note: 'Still to pay ₹3,333',
  },
];

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function PersonBreakdown() {
  return (
    <div className="rounded-2xl border border-border bg-surface shadow-low overflow-hidden">
      <div className="divide-y divide-border">
        {PEOPLE.map((person) => {
          const percent = Math.min(100, Math.round((person.paid / person.share) * 100));
          const left = Math.max(0, person.share - person.paid);
          return (
            <div
              key={person.name}
              className="px-4 sm:px-5 py-4 grid grid-cols-1 sm:grid-cols-[170px_1fr_170px] gap-3 sm:gap-4 sm:items-center"
            >
              {/* Person */}
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-full grid place-items-center text-sm font-extrabold text-white shrink-0"
                  style={{ backgroundColor: person.color }}
                  aria-hidden="true"
                >
                  {person.name.charAt(0)}
                </span>
                <span className="min-w-0">
                  <strong className="block text-sm font-bold text-text truncate">{person.name}</strong>
                  <span className="block text-xs text-text-muted truncate">{person.note}</span>
                </span>
              </div>

              {/* Progress */}
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs text-text-muted pb-1.5">
                  <span>
                    Paid <strong className="text-text tabular-nums">{inr(person.paid)}</strong> of{' '}
                    <strong className="text-text tabular-nums">{inr(person.share)}</strong>
                  </span>
                  <span className="font-mono font-bold text-text tabular-nums">{percent}%</span>
                </div>
                <AnimatedProgressBar percent={percent} className="!mt-0" />
              </div>

              {/* Left + status */}
              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-sm text-text-muted">
                  Left <strong className={`tabular-nums ${left > 0 ? 'text-warning' : 'text-success'}`}>{inr(left)}</strong>
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${person.pill}`}>
                  {person.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="px-4 sm:px-5 py-3 border-t border-border bg-surface-raised/60 text-xs text-text-muted leading-relaxed">
        Flat 402, November — Rent ₹12,000, Electricity ₹1,800, Groceries ₹2,400, Wi-Fi ₹999.
        Total ₹17,199, split three ways: ₹5,733 each.
      </p>
    </div>
  );
}
