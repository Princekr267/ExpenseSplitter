import React from 'react';
import { Receipt, UserCheck } from 'lucide-react';
import { m, CountUp, easings } from '../../motion/index.js';

/**
 * Proof — real demo data from Flat 402, November (see PersonBreakdown):
 * - 4 bills: Rent ₹12,000, Electricity ₹1,800, Groceries ₹2,400,
 *   Wi-Fi ₹999. Total ₹17,199, split three ways: ₹5,733 each.
 * - Aarav paid Rent + Wi-Fi (₹12,999), so the others owe him ₹7,266.
 * - Every split is exact to the paisa: ₹0 lost to rounding.
 * Left: a bordered figure with the per-person share in mono, like a
 * ledger entry — the water ripple that used to sit here is gone.
 * Right: heading + 4 stat rows separated by hard rules.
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
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
      >
        <p className="running-label mb-10">04 — proof</p>
        <div className="grid grid-cols-1 lg:grid-cols-[40%_60%] gap-12 lg:gap-16 items-center">
          {/* Left: bordered ledger figure, one number in its centre. */}
          <figure>
            <div className="card-hard px-6 py-10 text-center">
              <p className="running-label">flat 402 — november</p>
              <p className="font-mono font-bold text-5xl sm:text-6xl text-text tabular-nums tracking-tight leading-none mt-4">
                <CountUp value={5733} prefix="₹" duration={0.6} />
              </p>
              <p className="text-sm text-muted mt-3">each person&rsquo;s share</p>
            </div>
            <figcaption className="fig-caption">
              fig. 04 — ₹5,733 each. rent ₹12,000 · electricity ₹1,800 · groceries ₹2,400 · wi-fi ₹999.
            </figcaption>
          </figure>

          {/* Right: heading + stat rows. */}
          <div>
            <h2 className="font-display uppercase text-text leading-[0.95] tracking-wide text-[clamp(2rem,5.5vw,3.25rem)]">
              <span className="block">A wrong split</span>
              <span className="block">is found here</span>
              <span className="block">first.</span>
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed max-w-lg mt-4">
              Not by a friend in the group chat.
            </p>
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
                    className="flex items-center gap-4 sm:gap-6 py-5 border-t-2 border-line-strong first:border-t-0 first:pt-0 last:pb-0"
                  >
                    <span className="flex items-center gap-4 min-w-0">
                      {Icon && <Icon className="w-5 h-5 text-muted shrink-0" aria-hidden="true" />}
                      <dt
                        className={`font-mono font-bold text-3xl sm:text-4xl tabular-nums tracking-tight leading-none shrink-0 ${
                          row.accent ? 'text-accent' : 'text-text'
                        }`}
                      >
                        <CountUp value={row.value} prefix={row.prefix} duration={0.6} />
                      </dt>
                    </span>
                    <dd className="text-xs sm:text-sm text-muted leading-relaxed text-right ml-auto max-w-[300px]">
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
