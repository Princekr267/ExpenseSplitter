import React, { forwardRef } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { durations, easings } from '../../motion/tokens.js';

/**
 * Editorial-brutalist Form Input (styles live in index.css as
 * `.input-hard`): a FLAT field with a hard 2px ink border and square
 * corners. Focus adds a 2px accent ring; the error state adds a 2px
 * danger ring (`input-hard-error`) plus the shake.
 *
 * Native validation is NEVER used here: `required` only renders the
 * `*` in the label, and constraint attributes (`min`, `max`, `step`,
 * `pattern`, `minLength`) are stripped before they reach the DOM, so
 * the browser can never show its own "Please fill out this field."
 * bubble. Callers validate in JS and pass the message as `error`.
 * Forms must also carry `noValidate`.
 */
const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    leftIcon,
    rightIcon,
    id,
    name,
    type = 'text',
    className = '',
    required = false,
    disabled = false,
    // Native constraint attributes are deliberately swallowed here:
    // they would let the browser show its own validation bubble.
    // Validation is done in JS by the owning form instead.
    min,
    max,
    step,
    pattern,
    minLength,
    ...props
  },
  ref
) {
  const inputId = id || name || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = !error && hint ? `${inputId}-hint` : undefined;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={inputId}
            className="block font-mono text-[11px] font-normal uppercase tracking-wider text-muted"
          >
            {label} {required && <span className="text-danger">*</span>}
          </label>
        </div>
      )}

      <m.div
        animate={error ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.35, ease: 'easeInOut' }}
        className="relative flex items-center"
      >
        {leftIcon && (
          <div className="absolute left-3.5 flex items-center pointer-events-none text-muted">
            {leftIcon}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          name={name}
          type={type}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={errorId || hintId}
          className={`
            input-hard w-full text-text placeholder:text-faint text-base sm:text-sm
            disabled:opacity-50 disabled:cursor-not-allowed
            ${leftIcon ? 'pl-10' : 'px-4'}
            ${rightIcon ? 'pr-10' : 'px-4'}
            py-2.5 min-h-[42px]
            ${error ? 'input-hard-error' : ''}
            ${className}
          `}
          {...props}
        />

        {rightIcon && (
          <div className="absolute right-3.5 flex items-center text-muted">
            {rightIcon}
          </div>
        )}
      </m.div>

      <AnimatePresence mode="wait">
        {error ? (
          <m.p
            key="error"
            id={errorId}
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: durations.fast, ease: easings.easeOut }}
            className="text-[11px] font-medium text-danger mt-1 overflow-hidden"
          >
            {error}
          </m.p>
        ) : hint ? (
          <m.p
            key="hint"
            id={hintId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: durations.fast }}
            className="text-[11px] text-muted mt-1"
          >
            {hint}
          </m.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

export default Input;
