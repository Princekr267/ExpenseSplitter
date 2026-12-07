import React, { useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { MessageCircleQuestion, Receipt, CheckCircle2 } from 'lucide-react';
import { springs, easings } from '../../motion/tokens.js';

const CHAOTIC = [
  { text: '“who paid for the cab??”', tilt: '-1.5deg' },
  { text: '“i think i owe 450… or was it 540”', tilt: '1deg' },
  { text: '“screenshot of the bill is lost in the group chat”', tilt: '-0.5deg' },
  { text: '“did anyone pay the wifi guy yet”', tilt: '1deg' },
];

const ORGANISED = [
  { title: 'Airport Cab', amount: '₹1,200', status: 'Paid', tone: 'text-success' },
  { title: 'Wi-Fi', amount: '₹999', status: 'Half Paid', tone: 'text-warning' },
  { title: 'Groceries', amount: '₹860', status: 'Pending', tone: 'text-danger' },
];

/**
 * Before / after toggle: the chaotic group-chat way vs the organised
 * ledger way. Same bills, two realities.
 */
export default function ChaosToggle() {
  const [organised, setOrganised] = useState(false);

  return (
    <div className="rounded-2xl border border-border bg-surface shadow-low overflow-hidden">
      {/* Toggle */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border flex-wrap">
        <h3 className="text-base font-extrabold text-text">The before &amp; after</h3>
        <div
          className="relative flex rounded-full bg-surface-raised border border-border p-1"
          role="group"
          aria-label="Compare before and after"
        >
          {[
            { key: false, label: 'Before' },
            { key: true, label: 'After' },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setOrganised(option.key)}
              aria-pressed={organised === option.key}
              className={`relative z-10 min-h-[40px] px-4 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                organised === option.key ? 'text-white' : 'text-text-muted hover:text-text'
              }`}
            >
              {organised === option.key && (
                <m.span
                  layoutId="chaos-toggle-pill"
                  transition={springs.calm}
                  className="absolute inset-0 rounded-full bg-primary -z-10"
                />
              )}
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Panels */}
      <div className="p-5 sm:p-6 min-h-[300px] ledger-paper">
        <AnimatePresence mode="wait" initial={false}>
          {organised ? (
            <m.div
              key="after"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.45, ease: easings.premium }}
              className="space-y-3"
            >
              <p className="text-sm text-text-muted">
                One ledger. Every bill assigned, every status visible, every rupee traced.
              </p>
              <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-background/60">
                {ORGANISED.map((bill) => (
                  <div key={bill.title} className="px-4 py-3 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Receipt className="w-4 h-4 text-primary shrink-0" />
                      <strong className="text-sm font-bold text-text truncate">{bill.title}</strong>
                    </span>
                    <span className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-bold text-sm text-text tabular-nums">
                        {bill.amount}
                      </span>
                      <span className={`text-xs font-bold ${bill.tone}`}>{bill.status}</span>
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-sm font-bold text-success flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Nobody has to ask &ldquo;who owes what&rdquo; ever again.
              </p>
            </m.div>
          ) : (
            <m.div
              key="before"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.45, ease: easings.premium }}
              className="space-y-3"
            >
              <p className="text-sm text-text-muted flex items-center gap-2">
                <MessageCircleQuestion className="w-4 h-4 shrink-0" />
                The group chat, three days after the trip:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {CHAOTIC.map((note) => (
                  <div
                    key={note.text}
                    style={{ transform: `rotate(${note.tilt})` }}
                    className="rounded-xl bg-amber-500/[0.07] border border-amber-500/20 px-4 py-3 text-sm font-semibold text-text"
                  >
                    {note.text}
                  </div>
                ))}
              </div>
              <p className="text-sm font-bold text-warning">
                47 unread messages. Zero answers.
              </p>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
