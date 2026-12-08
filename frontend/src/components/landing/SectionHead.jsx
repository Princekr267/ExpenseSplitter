import React from 'react';
import { m, easings } from '../../motion/index.js';

/**
 * Shared landing section header (editorial brutalism):
 * - a small lowercase mono running label: "01 — try it"
 * - the title in UPPERCASE display type, broken across lines by hand
 *   (pass one string per line)
 * - an optional intro line in muted body copy, with key words bolded
 *   by the caller via <strong>.
 * The number is the section's place in the page order.
 */
export default function SectionHead({ no, label, lines, intro }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.4, ease: easings.premium }}
      className="space-y-4 mb-8"
    >
      <p className="running-label">
        {no} — {label}
      </p>
      <h2 className="font-display uppercase text-text leading-[0.95] tracking-wide text-[clamp(2.25rem,7vw,4rem)]">
        {lines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h2>
      {intro && (
        <p className="text-sm sm:text-base text-muted leading-relaxed max-w-xl">
          {intro}
        </p>
      )}
    </m.div>
  );
}
