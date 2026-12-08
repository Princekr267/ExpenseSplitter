import React from 'react';
import RippleRings from '../common/RippleRings.jsx';
import { m, easings } from '../../motion/index.js';

/**
 * "Built for still water" — the reel's 5-card feature section,
 * translated to real Expense Splitter features. The cards are no
 * longer two neat rows (2 large, 3 equal): they sit on a 12-column
 * grid at uneven widths — 7 and 5 on the first row, 3, 4 and 5 on
 * the second, with the middle card of the second row dropped lower
 * — so the grid reads as placed, not templated.
 *
 * Card visuals and their real features:
 * 1. Ripple rings — one payment ripples to everyone it touches.
 * 2. 2×2 squircle tiles — the four real bill statuses, in the muted
 *    status colours (sage, ochre, dusty rose, slate blue).
 * 3. "!" / "×" circles — flag a wrong split, or cancel a request.
 * 4. Toggle, on — settlement reminders stay on.
 * 5. Bar chart — household spending from the real Flat 402 November
 *    demo data: Rent ₹12,000, Electricity ₹1,800, Groceries ₹2,400,
 *    Wi-Fi ₹999. Bar heights are proportional to the amounts.
 */

const STATUSES = [
  { name: 'Paid', dot: 'var(--success)' },
  { name: 'Half Paid', dot: 'var(--warning)' },
  { name: 'Pending', dot: 'var(--danger)' },
  { name: 'Cleared', dot: 'var(--info)' },
];

/* Flat 402, November — the same four bills as the breakdown. */
const SPENDING_BARS = [
  { label: 'Rent', amount: 12000 },
  { label: 'Elec', amount: 1800 },
  { label: 'Groc', amount: 2400 },
  { label: 'Wi-Fi', amount: 999 },
];
const MAX_SPENDING = Math.max(...SPENDING_BARS.map((b) => b.amount));

/* Static display cards: no navigation and nothing opens from them, so
   they are not .neu-pressable — press feedback is for things you tap. */
function FeatureCard({ label, caption, children, className = '', index = 0 }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: easings.premium }}
      className={`neu-raised rounded-[20px] p-5 sm:p-6 flex flex-col min-h-[220px] ${className}`}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">{label}</p>
      <div className="flex-1 grid place-items-center py-6 min-h-0">{children}</div>
      <p className="text-xs text-text-muted leading-relaxed">{caption}</p>
    </m.div>
  );
}

export default function FeaturesSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 scroll-mt-24">
      {/* Heading left, copy + link right. */}
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10"
      >
        <h2 className="text-3xl sm:text-4xl font-light text-text tracking-tight leading-[1.1]">
          Built for still water.
        </h2>
        <div className="max-w-sm">
          <p className="text-sm text-text-muted leading-relaxed">
            Five things the ledger does, so the group chat does not have to.
          </p>
        </div>
      </m.div>

      {/* 5 cards on a 12-column grid at uneven widths: 7 + 5, then
          3 + 4 + 5, the middle card of the second row dropped lower. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
        <FeatureCard index={0} label="One payment" caption="One payment ripples to everyone it touches." className="lg:col-span-7">
          <RippleRings size={220} rings={5} className="max-w-full h-auto" />
        </FeatureCard>

        <FeatureCard
          index={1}
          label="Four statuses"
          caption="Paid, Half Paid, Pending, Cleared. Every bill wears one."
          className="lg:col-span-5"
        >
          <div className="grid grid-cols-2 gap-2.5 w-full max-w-[280px]">
            {STATUSES.map((status) => (
              <span
                key={status.name}
                className="neu-raised-sm flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-xs font-medium text-text"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: status.dot }}
                  aria-hidden="true"
                />
                {status.name}
              </span>
            ))}
          </div>
        </FeatureCard>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-12 gap-4 sm:gap-5 mt-4 sm:mt-5">
        <FeatureCard index={2} label="Wrong split?" caption="Flag it, or cancel the request. Nothing is final until it is settled." className="lg:col-span-3">
          <div className="flex items-center gap-5">
            <span className="neu-raised w-14 h-14 rounded-full grid place-items-center text-2xl font-light text-text" aria-hidden="true">
              !
            </span>
            <span className="neu-inset w-14 h-14 rounded-full grid place-items-center text-2xl font-light text-text-muted" aria-hidden="true">
              ×
            </span>
          </div>
        </FeatureCard>

        <FeatureCard index={3} label="Reminders" caption="Nudges stay on, so nobody has to chase anyone." className="lg:col-span-4 lg:mt-8">
          <span className="neu-toggle is-on" aria-hidden="true">
            <span className="neu-toggle-knob" />
          </span>
        </FeatureCard>

        <FeatureCard index={4} label="Household spending" caption="November, bar by bar. Rent, Electricity, Groceries, Wi-Fi." className="lg:col-span-5">
          <div className="flex items-end gap-3 h-28" aria-hidden="true">
            {SPENDING_BARS.map((bar) => (
              <span key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span
                  className="neu-raised-sm w-7 rounded-t-[8px]"
                  style={{ height: `${Math.max(8, Math.round((bar.amount / MAX_SPENDING) * 100))}%` }}
                />
                <span className="text-[10px] text-text-muted">{bar.label}</span>
              </span>
            ))}
          </div>
        </FeatureCard>
      </div>

      {/* Large statement, then three small columns. The whole block is
          pushed to the right (max-w-4xl, margin-left auto) so it
          answers the left-aligned heading above it instead of
          repeating the same centred line. */}
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
        className="mt-16 sm:mt-20 ml-auto max-w-4xl"
      >
        <p className="text-3xl sm:text-4xl font-light text-text leading-[1.15] tracking-tight max-w-3xl">
          <span className="block">Every bill written down.</span>
          <span className="block text-text-muted">Every person told their own number.</span>
          <span className="block">Nobody chased.</span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mt-10 sm:mt-12">
          {[
            {
              title: 'Written down',
              body: 'A bill exists the moment it happens. Who paid, who owes what, and how much is left.',
            },
            {
              title: 'Yours only',
              body: 'Each person sees their own share and nothing else. No logins for the people you split with.',
            },
            {
              title: 'Settled, not forgotten',
              body: 'Cleared bills stay on the record with the reason, so the ledger never forgets what happened.',
            },
          ].map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-medium text-text">{col.title}</h3>
              <p className="text-sm text-text-muted leading-relaxed mt-2">{col.body}</p>
            </div>
          ))}
        </div>
      </m.div>
    </section>
  );
}
