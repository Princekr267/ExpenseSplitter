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
      <div className="card-hard overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b-2 border-line-strong">
          <span className="w-9 h-9 grid place-items-center border border-line-strong bg-surface-2 text-sm font-bold shrink-0" aria-hidden="true">
            ES
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-text truncate">Expense Splitter</span>
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="w-1.5 h-1.5 bg-accent inline-block" aria-hidden="true" />
              statement · just now
            </span>
          </span>
        </div>

        {/* Chat body */}
        <div className="px-3 py-4">
          <div className="max-w-[92%] border border-line-strong bg-surface-2 px-3.5 py-2.5">
            <p className="text-[13px] leading-relaxed text-text whitespace-pre-line">
              {MESSAGE}
            </p>
            <span className="block text-right font-mono text-[10px] text-muted mt-1.5 tabular-nums">
              19:42&nbsp;&nbsp;✓✓
            </span>
          </div>
          <p className="text-[11px] text-muted text-center pt-3">
            Diya sees only her own numbers.
          </p>
        </div>
      </div>
      <figcaption className="fig-caption text-center">
        fig. 02 — this is what diya gets. not a dashboard login, not a spreadsheet — a message.
      </figcaption>
    </figure>
  );
}
