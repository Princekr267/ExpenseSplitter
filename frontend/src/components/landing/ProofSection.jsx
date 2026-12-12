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
 * Layout: the numbers are uneven in real life, so they sit at uneven
 * scales — ₹17,199 huge and full-width, ₹0 in slate blue offset to
 * the right, ₹7,266 mid-size on the left, the 4 statuses small and
 * tucked right. The ripple with the ₹5,733 share is a small figure
 * beside the heading, not a second column the same size as the stats.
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
    // Full-width row, biggest figure: this is the headline number.
    span: 'lg:col-span-12',
    size: 'text-6xl sm:text-7xl',
  },
  {
    value: 0,
    prefix: '₹',
    label: 'Lost to rounding. Every split is exact to the paisa.',
    icon: null,
    accent: true,
    // Offset to the right, one step smaller.
    span: 'lg:col-span-7 lg:col-start-6',
    size: 'text-5xl sm:text-6xl',
  },
  {
    value: 7266,
    prefix: '₹',
    label: 'Owed to Aarav, who paid the most. The ledger says the others owe him.',
    icon: UserCheck,
    accent: false,
    // Back to the left, a little narrower than the ₹0 row.
    span: 'lg:col-span-6',
    size: 'text-5xl sm:text-6xl',
  },
  {
    value: 4,
    prefix: '',
    label: 'Statuses on every bill. Pending, Half Paid, Paid, Cleared.',
    icon: null,
    accent: false,
    // Smallest figure, tucked right.
    span: 'lg:col-span-5 lg:col-start-8',
    size: 'text-3xl sm:text-4xl',
  },
];

export default function ProofSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-24">
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
      >
        <p className="text-xs font-medium text-text-muted mb-10">Proof</p>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Heading, wide on the left. */}
          <h2 className="text-2xl sm:text-3xl font-light text-text leading-[1.15] tracking-tight max-w-lg lg:col-span-7">
            A wrong split is found here first. Not by a friend in the group chat.
          </h2>

          {/* Small ripple figure on the right, the ₹5,733 share in its
              centre — a quiet aside next to the heading, not a column
              competing with the stats. */}
          <div className="relative grid place-items-center lg:col-span-4 lg:col-start-9 py-2">
            <RippleRings size={300} rings={5} className="max-w-full h-auto" />
            <p className="absolute inset-0 grid place-content-center text-center pointer-events-none">
              <span className="text-4xl sm:text-5xl font-light text-text tabular-nums tracking-tight leading-none">
                <CountUp value={5733} prefix="₹" duration={0.6} />
              </span>
              <span className="text-sm text-text-muted mt-2">each person&rsquo;s share</span>
            </p>
          </div>
        </div>

        {/* Staggered stat rows: each row is its own width and offset,
            so the figures sit at different scales instead of in a
            neat two-column table. */}
        <dl className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-y-10">
          {ROWS.map((row, index) => {
            const Icon = row.icon;
            return (
              /* Mobile: figure on its own line, label below it,
                 left-aligned — at 320px the ₹17,199 figure alone is
                 ~230px wide, so a side-by-side label would be squeezed
                 to a few px and overflow. The size hierarchy
                 (6xl / 5xl / 5xl / 3xl) is unchanged. */
              <m.div
                key={row.value + row.label}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.35, delay: index * 0.05, ease: easings.premium }}
                className={`flex flex-col items-start gap-2 sm:flex-row sm:items-baseline sm:gap-6 py-5 border-t border-border/60 ${row.span}`}
              >
                <span className="flex items-baseline gap-4 min-w-0">
                  {Icon && <Icon className="w-5 h-5 text-text-muted shrink-0 self-center" aria-hidden="true" />}
                  <dt
                    className={`font-light tabular-nums tracking-tight leading-none shrink-0 ${row.size} ${
                      row.accent ? 'text-accent' : 'text-text'
                    }`}
                  >
                    <CountUp value={row.value} prefix={row.prefix} duration={0.6} />
                  </dt>
                </span>
                <dd className="text-xs sm:text-sm text-text-muted leading-relaxed sm:ml-auto sm:max-w-[300px] sm:text-right">
                  {row.label}
                </dd>
              </m.div>
            );
          })}
        </dl>
      </m.div>
    </section>
  );
}
