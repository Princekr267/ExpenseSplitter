import React from 'react';
import { m } from 'motion/react';
import { durations, easings } from '../../motion/tokens.js';

/**
 * Inline field error text for raw (non-`Input`) fields: the same small
 * muted-red line the `Input` component shows under its field, with the
 * same gentle enter animation. Rendered only when `children` is set.
 * Pair with `aria-invalid` + `aria-describedby={id}` on the field.
 */
export default function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <m.p
      id={id}
      role="alert"
      initial={{ opacity: 0, y: -4, height: 0 }}
      animate={{ opacity: 1, y: 0, height: 'auto' }}
      exit={{ opacity: 0, y: -4, height: 0 }}
      transition={{ duration: durations.fast, ease: easings.easeOut }}
      className="text-[11px] font-medium text-danger mt-1 overflow-hidden"
    >
      {children}
    </m.p>
  );
}
