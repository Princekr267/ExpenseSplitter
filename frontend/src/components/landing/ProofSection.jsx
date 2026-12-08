import React from 'react';
import { Receipt, UserCheck } from 'lucide-react';
import RippleRings from '../common/RippleRings.jsx';

/**
 * Proof — the reel's two-column stats section, rebuilt on real demo
 * data from Flat 402, November (see PersonBreakdown):
 * - 4 bills: Rent ₹12,000, Electricity ₹1,800, Groceries ₹2,400,
 *   Wi-Fi ₹999. Total ₹17,199, split three ways: ₹5,733 each.
 * - Aarav paid Rent + Wi-Fi (₹12,999), so the others owe him ₹7,266.
 * - Every split is exact to the paisa: ₹0 lost to rounding.
 * Left: a large ripple with the per-person share in its centre.
 * Right: heading + 4 stat rows separated by hairline dividers.
 * The only colour accent is the slate-blue ₹0 figure.
 */
const ROWS = [
  {
    figure: '₹17,199',
    label: 'Total split across Flat 402 in November. Rent, Electricity, Groceries, Wi-Fi.',
    icon: Receipt,
    accent: false,
  },
  {
    figure: '₹0',
    label: 'Lost to rounding. Every split is exact to the paisa.',
    icon: null,
    accent: true,
  },
  {
    figure: '₹7,266',
    label: 'Owed to Aarav, who paid the most. The ledger says the others owe him.',
    icon: UserCheck,
    accent: false,
  },
  {
    figure: '4',
    label: 'Statuses on every bill. Pending, Half Paid, Paid, Cleared.',
    icon: null,
    accent: false,
  },
];

export default function ProofSection() {
  return (
    <section id="proof" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 scroll-mt-24">
      <p className="text-xs font-medium text-text-muted mb-10">Proof</p>
      <div className="grid grid-cols-1 lg:grid-cols-[40%_60%] gap-12 lg:gap-16 items-center">
        {/* Left: large ripple, one figure in its centre. */}
        <div className="relative grid place-items-center py-6">
          <RippleRings size={440} rings={5} className="max-w-full h-auto" />
          <p className="absolute inset-0 grid place-content-center text-center pointer-events-none">
            <span className="text-5xl sm:text-6xl font-light text-text tabular-nums tracking-tight leading-none">
              ₹5,733
            </span>
            <span className="text-sm text-text-muted mt-2">each person&rsquo;s share</span>
          </p>
        </div>

        {/* Right: heading + stat rows. */}
        <div>
          <h2 className="text-2xl sm:text-3xl font-light text-text leading-[1.15] tracking-tight max-w-lg">
            A wrong split is found here first. Not by a friend in the group chat.
          </h2>
          <dl className="mt-10">
            {ROWS.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.figure + row.label}
                  className="flex items-center gap-4 sm:gap-6 py-5 border-t border-border/60 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <span className="flex items-center gap-4 min-w-0">
                    {Icon && <Icon className="w-5 h-5 text-text-muted shrink-0" aria-hidden="true" />}
                    <dt
                      className={`text-3xl sm:text-4xl font-light tabular-nums tracking-tight leading-none shrink-0 ${
                        row.accent ? 'text-accent' : 'text-text'
                      }`}
                    >
                      {row.figure}
                    </dt>
                  </span>
                  <dd className="text-xs sm:text-sm text-text-muted leading-relaxed text-right ml-auto max-w-[300px]">
                    {row.label}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
