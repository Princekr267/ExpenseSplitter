import React from 'react';

/**
 * Phone mock of the WhatsApp statement Diya receives for Flat 402.
 * Figures are internally consistent with the per-person breakdown:
 * share ₹5,733, paid ₹1,800, still to pay ₹3,933.
 */
const MESSAGE = `Flat 402 — November statement
Hi Diya,

Your share: ₹5,733
You've paid: ₹1,800
Still to pay: ₹3,933

Rent ₹4,000 · Groceries ₹800 · Wi-Fi ₹333 — still open.
Electricity: you paid ₹1,800, your share was ₹600, so ₹1,200 is credited.

Send ₹3,933 to Aarav when you can.`;

export default function WhatsAppStatement() {
  return (
    <figure className="mx-auto w-full max-w-[340px]">
      <div className="rounded-[2rem] border border-border bg-surface shadow-med overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center gap-3 bg-surface-raised border-b border-border px-4 py-3">
          <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground grid place-items-center text-sm font-extrabold shrink-0" aria-hidden="true">
            ES
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-text truncate">Expense Splitter</span>
            <span className="flex items-center gap-1.5 text-[11px] text-text-muted">
              <span className="live-dot w-1.5 h-1.5 rounded-full bg-primary text-primary inline-block" />
              statement · just now
            </span>
          </span>
        </div>

        {/* Chat body */}
        <div className="ledger-paper px-3 py-4">
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-surface border border-border px-3.5 py-2.5 shadow-low">
            <p className="text-[13px] leading-relaxed text-text whitespace-pre-line">
              {MESSAGE}
            </p>
            <span className="block text-right text-[10px] text-text-muted mt-1.5 tabular-nums">
              19:42&nbsp;&nbsp;✓✓
            </span>
          </div>
          <p className="text-[11px] text-text-muted text-center pt-3">
            Diya sees only her own numbers.
          </p>
        </div>
      </div>
      <figcaption className="text-xs text-text-muted text-center mt-3">
        This is what Diya gets. Not a dashboard login, not a spreadsheet — a message.
      </figcaption>
    </figure>
  );
}
