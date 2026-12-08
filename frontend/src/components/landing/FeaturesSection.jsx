import React from 'react';
import { m, easings } from '../../motion/index.js';
import SectionHead from './SectionHead.jsx';

/**
 * "Built for still water" — the 5 features as NUMBERED LINES (Produx
 * manner), not cards. Each line: a mono number, an uppercase display
 * title, the same caption as before, and a small hard-edged visual on
 * the right. The water ripple that illustrated feature 01 is gone —
 * replaced by a hard rule: one payment, three squares, one arrow.
 *
 * The five features, unchanged:
 * 1. One payment — one payment ripples to everyone it touches.
 * 2. Four statuses — Paid, Half Paid, Pending, Cleared.
 * 3. Wrong split? — flag it, or cancel the request.
 * 4. Reminders — nudges stay on.
 * 5. Household spending — November, bar by bar, from the real Flat
 *    402 demo data (Rent ₹12,000, Electricity ₹1,800, Groceries
 *    ₹2,400, Wi-Fi ₹999; bar heights proportional to the amounts).
 */

const STATUSES = [
  { name: 'Paid', dot: 'var(--status-paid)' },
  { name: 'Half Paid', dot: 'var(--status-half)' },
  { name: 'Pending', dot: 'var(--status-pending)' },
  { name: 'Cleared', dot: 'var(--status-cleared)' },
];

/* Flat 402, November — the same four bills as the breakdown. */
const SPENDING_BARS = [
  { label: 'Rent', amount: 12000 },
  { label: 'Elec', amount: 1800 },
  { label: 'Groc', amount: 2400 },
  { label: 'Wi-Fi', amount: 999 },
];
const MAX_SPENDING = Math.max(...SPENDING_BARS.map((b) => b.amount));

function FeatureLine({ no, title, caption, children, index = 0 }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: easings.premium }}
      className="grid grid-cols-[auto_1fr] sm:grid-cols-[64px_1fr_auto] gap-x-4 sm:gap-x-6 gap-y-2 items-center py-6 border-t-2 border-line-strong last:border-b-2"
    >
      <span className="font-mono font-bold text-lg text-accent tabular-nums">{no}</span>
      <div className="min-w-0">
        <h3 className="font-display uppercase text-xl sm:text-2xl text-text tracking-wide leading-none">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-muted leading-relaxed mt-1.5 max-w-md">{caption}</p>
      </div>
      <div className="col-start-2 sm:col-start-3 row-start-2 sm:row-start-1 justify-self-start sm:justify-self-end">
        {children}
      </div>
    </m.div>
  );
}

export default function FeaturesSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <SectionHead
        no="05"
        label="features"
        lines={['Built for', 'still water.']}
        intro={
          <>
            Five things the ledger does, so the <strong className="text-text font-semibold">group chat</strong> does not
            have to.
          </>
        }
      />

      <div>
        <FeatureLine
          index={0}
          no="01"
          title="One payment"
          caption="One payment ripples to everyone it touches."
        >
          {/* One square, one arrow, three squares: the payment fans out. */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-6 h-6 bg-accent border-2 border-line-strong" />
            <span className="font-mono font-bold text-accent">→</span>
            <span className="w-6 h-6 bg-surface border-2 border-line-strong" />
            <span className="w-6 h-6 bg-surface border-2 border-line-strong" />
            <span className="w-6 h-6 bg-surface border-2 border-line-strong" />
          </div>
        </FeatureLine>

        <FeatureLine
          index={1}
          no="02"
          title="Four statuses"
          caption="Paid, Half Paid, Pending, Cleared. Every bill wears one."
        >
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map((status) => (
              <span
                key={status.name}
                className="flex items-center gap-2 border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-text"
              >
                <span
                  className="w-2 h-2 shrink-0"
                  style={{ backgroundColor: status.dot }}
                  aria-hidden="true"
                />
                {status.name}
              </span>
            ))}
          </div>
        </FeatureLine>

        <FeatureLine
          index={2}
          no="03"
          title="Wrong split?"
          caption="Flag it, or cancel the request. Nothing is final until it is settled."
        >
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="w-11 h-11 grid place-items-center border-2 border-line-strong bg-surface font-display text-xl text-text">
              !
            </span>
            <span className="w-11 h-11 grid place-items-center border-2 border-line-strong bg-surface-2 font-display text-xl text-muted">
              ×
            </span>
          </div>
        </FeatureLine>

        <FeatureLine
          index={3}
          no="04"
          title="Reminders"
          caption="Nudges stay on, so nobody has to chase anyone."
        >
          {/* Hard toggle, on: bordered track, accent knob parked right. */}
          <span className="block w-[52px] h-[30px] border-2 border-line-strong bg-surface-2 relative" aria-hidden="true">
            <span className="absolute top-[3px] right-[3px] w-[20px] h-[20px] bg-accent border border-line-strong" />
          </span>
        </FeatureLine>

        <FeatureLine
          index={4}
          no="05"
          title="Household spending"
          caption="November, bar by bar. Rent, Electricity, Groceries, Wi-Fi."
        >
          <div className="flex items-end gap-2.5 h-24" aria-hidden="true">
            {SPENDING_BARS.map((bar, i) => (
              <span key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span
                  className={`w-7 border border-line-strong ${i === 0 ? 'bg-accent' : 'bg-text'}`}
                  style={{ height: `${Math.max(8, Math.round((bar.amount / MAX_SPENDING) * 100))}%` }}
                />
                <span className="font-mono text-[10px] text-muted">{bar.label}</span>
              </span>
            ))}
          </div>
        </FeatureLine>
      </div>

      {/* Large statement, then three small columns. */}
      <m.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.4, ease: easings.premium }}
      >
        <p className="mt-16 sm:mt-20 font-display uppercase text-text leading-[0.95] tracking-wide text-[clamp(1.75rem,5vw,2.75rem)] max-w-3xl">
          <span className="block">Every bill written down.</span>
          <span className="block text-muted">Every person told their own number.</span>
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
              <h3 className="font-display uppercase text-base text-text tracking-wide">{col.title}</h3>
              <p className="text-sm text-muted leading-relaxed mt-2">{col.body}</p>
            </div>
          ))}
        </div>
      </m.div>
    </section>
  );
}
