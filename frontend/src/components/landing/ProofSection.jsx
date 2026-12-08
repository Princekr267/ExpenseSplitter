import React from 'react';
import { Receipt, UserCheck } from 'lucide-react';
import RippleRings from '../common/RippleRings.jsx';
import { m, CountUp, easings } from '../../motion/index.js';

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
 * Figures count up from 0 when scrolled into view (CountUp, once);
 * rows fade up in sequence, 50ms apart.
 */
const ROWS = [
  {
    value: 17199,
    prefix: '₹',
    label: 'Total split across Flat 402 in November. Rent, Electricity, Groceries, Wi-Fi.',
    icon: Receipt,
    accent: false,
  },
  {
    value: 0,
    prefix: '₹',
    label: 'Lost to rounding. Every split is exact to the paisa.',
    icon: null,
    accent: true,
  },
  {
    value: 7266,
    prefix: '₹',
    label: 'Owed to Aarav, who paid the most. The ledger says the others owe him.',
    icon: UserCheck,
    accent: false,
  },
  {
    value: 4,
    prefix: '',
    label: 'Statuses on every bill. Pending, Half Paid, Paid, Cleared.',
    icon: null,
    accent: false,
  },
];

export default function ProofSection() {
  return (
    <section id="proof" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 scroll-mt-24">
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
      >
        <p className="text-xs font-medium text-text-muted mb-10">Proof</p>
        <div className="grid grid-cols-1 lg:grid-cols-[40%_60%] gap-12 lg:gap-16 items-center">
          {/* Left: large ripple, one figure in its centre. */}
          <div className="relative grid place-items-center py-6">
            <RippleRings size={440} rings={5} className="max-w-full h-auto" />
            <p className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <span className="text-5xl sm:text-6xl font-light text-text tabular-nums tracking-tight leading-none">
                <CountUp value={5733} prefix="₹" duration={0.6} />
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
              {ROWS.map((row, index) => {
                const Icon = row.icon;
                return (
                  <m.div
                    key={row.value + row.label}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.35, delay: index * 0.05, ease: easings.premium }}
                    className="flex items-center gap-4 sm:gap-6 py-5 border-t border-border/60 first:border-t-0 first:pt-0 last:pb-0"
                  >
                    <span className="flex items-center gap-4 min-w-0">
                      {Icon && <Icon className="w-5 h-5 text-text-muted shrink-0" aria-hidden="true" />}
                      <dt
                        className={`text-3xl sm:text-4xl font-light tabular-nums tracking-tight leading-none shrink-0 ${
                          row.accent ? 'text-accent' : 'text-text'
                        }`}
                      >
                        <CountUp value={row.value} prefix={row.prefix} duration={0.6} />
                      </dt>
                    </span>
                    <dd className="text-xs sm:text-sm text-text-muted leading-relaxed text-right ml-auto max-w-[300px]">
                      {row.label}
                    </dd>
                  </m.div>
                );
              })}
            </dl>
          </div>
        </div>
      </m.div>
    </section>
  );
}
