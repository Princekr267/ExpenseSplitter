import React, { useEffect, useState } from 'react';
import { m, AnimatePresence, useReducedMotion } from 'motion/react';
import { easings } from '../../motion/tokens.js';

const ENTRIES = [
  { name: 'Aarav', text: 'paid ₹1,200 for Airport Cab', time: '2 min ago', color: '#08b98d' },
  { name: 'Diya', text: 'added Groceries • ₹860', time: '6 min ago', color: '#d97706' },
  { name: 'Rohan', text: 'settled his share of IMAX Tickets', time: '11 min ago', color: '#0284c7' },
  { name: 'Meera', text: 'marked Wi-Fi bill as Half Paid', time: '18 min ago', color: '#db2777' },
  { name: 'Aarav', text: 'shared the statement on WhatsApp', time: '24 min ago', color: '#08b98d' },
  { name: 'Diya', text: 'cleared Electricity • adjusted earlier', time: '31 min ago', color: '#d97706' },
];

/**
 * Live activity ticker: rotates realistic ledger entries with presence
 * dots. Pauses on hover; reduced-motion users see a static list.
 */
export default function ActivityTicker() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion || paused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % ENTRIES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [shouldReduceMotion, paused]);

  if (shouldReduceMotion) {
    return (
      <div className="flex flex-col gap-2" aria-label="Recent activity">
        {ENTRIES.slice(0, 3).map((entry) => (
          <TickerRow key={`${entry.name}-${entry.text}`} entry={entry} />
        ))}
      </div>
    );
  }

  const visible = [ENTRIES[index], ENTRIES[(index + 1) % ENTRIES.length]];

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-live="polite"
      aria-label="Live activity feed"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="live-dot w-2 h-2 rounded-full bg-primary text-primary inline-block" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
          Happening in groups right now
        </span>
      </div>
      <div className="space-y-2 min-h-[92px]">
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((entry, i) => (
            <m.div
              key={`${entry.name}-${entry.text}-${i}`}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: easings.premium }}
            >
              <TickerRow entry={entry} dim={i === 1} />
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TickerRow({ entry, dim = false }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-low transition-opacity ${
        dim ? 'opacity-60' : ''
      }`}
    >
      <span
        className="w-8 h-8 rounded-full grid place-items-center text-xs font-extrabold text-white shrink-0"
        style={{ backgroundColor: entry.color }}
        aria-hidden="true"
      >
        {entry.name.charAt(0)}
      </span>
      <p className="text-sm text-text min-w-0 flex-1">
        <strong className="font-bold">{entry.name}</strong>{' '}
        <span className="text-text-muted">{entry.text}</span>
      </p>
      <span className="text-[11px] text-text-muted whitespace-nowrap tabular-nums">
        {entry.time}
      </span>
    </div>
  );
}
