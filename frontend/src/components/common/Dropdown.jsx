import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { durations, easings } from '../../motion/tokens.js';

/**
 * Editorial-brutalist Dropdown — the ONE custom dropdown for the whole app.
 *
 * - Hard-bordered flat trigger (2px ink border, square corners, accent
 *   ring on focus), flat panel with a hard shadow, square corners.
 * - The panel is portaled to `document.body` with fixed positioning,
 *   so it is never clipped by a scrolling modal (`Modal` content is
 *   `overflow-y-auto`) and it opens upward when there is not enough
 *   room below the trigger.
 * - Keyboard: ArrowDown/ArrowUp opens and moves the highlight,
 *   Enter/Space selects, Escape closes (without closing a parent
 *   modal), Home/End jump to the ends. Focus stays on the trigger;
 *   the highlighted option is exposed via `aria-activedescendant`.
 * - Click/tap outside closes; window scroll or resize closes too so
 *   the panel never floats away from its trigger.
 * - `options` are `{ value, label, icon?, hint?, disabled? }` (plain
 *   strings are accepted as `{ value: s, label: s }`). `buttonClassName`
 *   lets a caller restyle the trigger — e.g. the Bills-table status
 *   pill passes its `status ...` pill class, and `is-inline` /
 *   `is-compact` shrink the trigger to its content (translated to
 *   Tailwind here, since the old `.is-inline` / `.is-compact` rules
 *   are gone).
 */
export default function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  ariaLabel,
  buttonClassName = '',
  panelClassName = '',
  disabled = false,
  invalid = false,
  id,
}) {
  const fallbackId = useId();
  const baseId = id || `ed-dropdown-${fallbackId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [placement, setPlacement] = useState({ top: 0, left: 0, width: 200, openUp: false, maxHeight: 280 });

  const normalized = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );
  const selected = normalized.find((opt) => String(opt.value) === String(value));
  const selectedIndex = normalized.findIndex((opt) => String(opt.value) === String(value));

  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, 180);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(280, (openUp ? spaceAbove : spaceBelow) - 6));
    setPlacement({
      top: openUp ? 0 : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      left,
      width,
      openUp,
      maxHeight,
    });
  }, []);

  const openPanel = useCallback(() => {
    if (disabled) return;
    measure();
    setHighlight(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }, [disabled, measure, selectedIndex]);

  const closePanel = useCallback(() => {
    setOpen(false);
    setHighlight(-1);
  }, []);

  const selectOption = useCallback(
    (opt) => {
      if (!opt || opt.disabled) return;
      closePanel();
      if (String(opt.value) !== String(value)) onChange?.(opt.value);
      triggerRef.current?.focus();
    },
    [closePanel, onChange, value]
  );

  const moveHighlight = useCallback(
    (delta) => {
      const enabled = normalized.map((opt, i) => (opt.disabled ? -1 : i)).filter((i) => i >= 0);
      if (enabled.length === 0) return;
      setHighlight((prev) => {
        const pos = enabled.indexOf(prev);
        const nextPos = pos === -1 ? (delta > 0 ? 0 : enabled.length - 1) : (pos + delta + enabled.length) % enabled.length;
        return enabled[nextPos];
      });
    },
    [normalized]
  );

  // Close on outside pointer-down, scroll and resize.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        panelRef.current?.contains(e.target)
      ) {
        return;
      }
      closePanel();
    };
    const onScrollOrResize = () => closePanel();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, closePanel]);

  const onTriggerKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openPanel();
      } else {
        moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open && highlight >= 0) {
        selectOption(normalized[highlight]);
      } else {
        openPanel();
      }
    } else if (e.key === 'Escape') {
      // Stop here: the Modal's window-level Escape handler must not
      // also fire and close the whole dialog.
      e.preventDefault();
      e.stopPropagation();
      closePanel();
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setHighlight(normalized.findIndex((opt) => !opt.disabled));
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      const idxs = normalized.map((opt, i) => (!opt.disabled ? i : -1)).filter((i) => i >= 0);
      setHighlight(idxs[idxs.length - 1] ?? -1);
    } else if (e.key === 'Tab' && open) {
      closePanel();
    }
  };

  const panel = (
    <AnimatePresence>
      {open && (
        <m.div
          key="panel"
          ref={panelRef}
          role="listbox"
          id={`${baseId}-listbox`}
          aria-label={ariaLabel || placeholder}
          initial={{ opacity: 0, y: placement.openUp ? 6 : -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: placement.openUp ? 6 : -6, scale: 0.98 }}
          transition={{ duration: durations.fast, ease: easings.easeOut }}
          style={{
            position: 'fixed',
            zIndex: 90,
            left: placement.left,
            width: placement.width,
            ...(placement.openUp
              ? { bottom: placement.bottom }
              : { top: placement.top }),
            maxHeight: placement.maxHeight,
          }}
          className={`rounded-sm border-2 border-line-strong bg-surface p-1.5 shadow-hard overflow-y-auto ${panelClassName}`}
        >
          {normalized.map((opt, i) => {
            const isSelected = String(opt.value) === String(value);
            const isHighlighted = i === highlight;
            return (
              <div
                key={String(opt.value)}
                id={`${baseId}-option-${i}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                onMouseDown={(e) => {
                  // Keep focus on the trigger so keyboard nav survives.
                  e.preventDefault();
                }}
                onClick={() => selectOption(opt)}
                onMouseEnter={() => !opt.disabled && setHighlight(i)}
                className={`flex w-full min-h-[40px] cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-[13px] font-semibold text-text transition-colors ${
                  isHighlighted
                    ? 'bg-accent text-accent-ink'
                    : isSelected
                      ? 'bg-surface-2 text-text'
                      : ''
                } ${opt.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {opt.icon ? (
                  <span className="shrink-0 text-base leading-none" aria-hidden="true">
                    {opt.icon}
                  </span>
                ) : null}
                <span className="flex-1 min-w-0 text-left">
                  <span className="block truncate">{opt.label}</span>
                  {opt.hint ? (
                    <span className={`block truncate text-[11px] font-normal ${isHighlighted ? 'text-accent-ink opacity-80' : 'text-muted'}`}>
                      {opt.hint}
                    </span>
                  ) : null}
                </span>
                {isSelected ? (
                  <Check
                    className={`w-4 h-4 shrink-0 ${isHighlighted ? 'text-accent-ink' : 'text-accent'}`}
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            );
          })}
        </m.div>
      )}
    </AnimatePresence>
  );

  // `is-inline` / `is-compact` are legacy modifier tokens passed via
  // buttonClassName (OversightTab, AdminDashboardPage, DevChartsPage).
  // Translate them here: inline = shrink to content, compact = short.
  const isInline = /\bis-inline\b/.test(buttonClassName);
  const isCompact = /\bis-compact\b/.test(buttonClassName);
  const extraButtonClass = buttonClassName
    .replace(/\bis-inline\b/g, '')
    .replace(/\bis-compact\b/g, '')
    .trim();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={baseId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-controls={`${baseId}-listbox`}
        aria-activedescendant={open && highlight >= 0 ? `${baseId}-option-${highlight}` : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? closePanel() : openPanel())}
        onKeyDown={onTriggerKeyDown}
        className={`inline-flex items-center gap-2 rounded-sm border-2 border-line-strong bg-surface font-semibold text-text transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 disabled:cursor-not-allowed ${
          isInline ? 'w-auto shrink-0' : 'w-full'
        } ${
          isCompact ? 'min-h-[30px] px-2.5 py-1 text-xs' : 'min-h-[42px] px-3 py-2 text-sm'
        } ${invalid ? 'input-hard-error' : ''} ${extraButtonClass}`}
      >
        {selected?.icon ? (
          <span className="shrink-0 text-base leading-none" aria-hidden="true">
            {selected.icon}
          </span>
        ) : null}
        <span className="flex-1 min-w-0 truncate text-left">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {typeof document !== 'undefined' ? createPortal(panel, document.body) : null}
    </>
  );
}
