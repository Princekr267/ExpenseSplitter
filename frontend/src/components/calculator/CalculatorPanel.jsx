import React, { useState, useEffect, useRef } from 'react';
import { X, History, Users, Check, Delete, Info } from 'lucide-react';
import { m } from 'motion/react';
import { durations, easings } from '../../motion/tokens.js';
import { safeEvaluate, calculateSplitBreakdown } from '../../utils/mathParser.js';

/**
 * The calculator panel itself: display, keypad, "Use result" CTA and the
 * Split tab. It knows nothing about floating vs embedded — the parent
 * decides where it renders via `rootClassName` and how a result is used
 * via `onUseResult`.
 *
 * - Floating use (Calculator.jsx): the parent passes a DOM-fill callback
 *   that writes the result into the last focused `input[data-amount-input]`.
 * - Embedded use (AddExpenseModal / AddPaymentModal): the parent passes a
 *   callback that sets its own amount state, and `embedded` so the panel
 *   does not trap focus (the modal owns focus) and Escape closes the
 *   panel instead of the whole modal.
 */
export default function CalculatorPanel({
  rootClassName,
  panelRef,
  hasTargetInput = false,
  onUseResult,
  onClose,
  embedded = false,
}) {
  const [activeTab, setActiveTab] = useState('calc'); // 'calc' | 'split'
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // Split mode state
  const [splitTotal, setSplitTotal] = useState('');
  const [splitCount, setSplitCount] = useState('3');
  const [splitBreakdown, setSplitBreakdown] = useState(null);

  // Latest callbacks via refs so the global listeners below don't need to
  // re-subscribe on every parent render.
  const onUseResultRef = useRef(onUseResult);
  onUseResultRef.current = onUseResult;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // 1. Live evaluation of expression as user types
  useEffect(() => {
    if (!expression.trim()) {
      setResult(null);
      setError(null);
      return;
    }

    const evalRes = safeEvaluate(expression);
    if (evalRes.success) {
      setResult(evalRes.result);
      setError(null);
    } else {
      // Don't show premature errors while typing (e.g., trailing operator)
      if (!/[+\-*/%]$/.test(expression.trim())) {
        setError(evalRes.error);
      }
    }
  }, [expression]);

  // 2. Recalculate split mode
  useEffect(() => {
    if (activeTab === 'split') {
      try {
        const bd = calculateSplitBreakdown(splitTotal, splitCount);
        setSplitBreakdown(bd);
      } catch (err) {
        setSplitBreakdown(null);
      }
    }
  }, [splitTotal, splitCount, activeTab]);

  // 3. Keyboard support (digits, operators, Enter, Backspace, Escape).
  // The panel is only rendered when visible, so this runs while it is open.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (activeTab !== 'calc') return;

      // Don't intercept typing if user focuses an actual input inside the calculator
      if (e.target && e.target.tagName === 'INPUT') {
        return;
      }

      const key = e.key;
      if ('0123456789.()'.includes(key)) {
        e.preventDefault();
        setExpression((prev) => prev + key);
      } else if (['+', '-', '*', '/', '%'].includes(key)) {
        e.preventDefault();
        const opMap = { '*': '×', '/': '÷', '-': '−' };
        setExpression((prev) => prev + (opMap[key] || key));
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (key.toLowerCase() === 'c') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, expression, result]);

  // 4. Escape inside a modal must close the calculator, not the modal.
  // The modal's own Escape handler listens on window (bubble), so this
  // capture-phase listener on document stops the event first. Floating
  // use does not need it: no modal is open when the panel is floating.
  useEffect(() => {
    if (!embedded) return;
    const handleEscapeCapture = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener('keydown', handleEscapeCapture, true);
    return () => {
      document.removeEventListener('keydown', handleEscapeCapture, true);
    };
  }, [embedded]);

  // 5. Accessible Focus Trap inside the panel — floating use only. When
  // embedded, the modal owns focus and Tab must be able to leave the
  // calculator for the modal's other fields.
  useEffect(() => {
    if (embedded || !panelRef?.current) return;

    const focusableSelectors =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    const handleTabTrap = (e) => {
      if (e.key !== 'Tab') return;

      const focusable = panelRef.current.querySelectorAll(focusableSelectors);
      if (focusable.length === 0) return;

      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    const el = panelRef.current;
    el.addEventListener('keydown', handleTabTrap);
    return () => {
      el.removeEventListener('keydown', handleTabTrap);
    };
  }, [embedded, panelRef, activeTab, showHistory]);

  const handleAppend = (char) => {
    setExpression((prev) => prev + char);
  };

  const handleClear = () => {
    setExpression('');
    setResult(null);
    setError(null);
  };

  const handleBackspace = () => {
    setExpression((prev) => prev.slice(0, -1));
  };

  const handleEquals = () => {
    if (!expression.trim()) return;

    const evalRes = safeEvaluate(expression);
    if (evalRes.success) {
      const finalRes = evalRes.result;
      setResult(finalRes);
      setError(null);

      // Save to session history (max 10 items)
      if (finalRes !== null && !isNaN(finalRes)) {
        setHistory((prev) => [
          { expression, result: finalRes, timestamp: new Date() },
          ...prev.slice(0, 9),
        ]);
      }
      setExpression(String(finalRes));
    } else {
      setError(evalRes.error || 'Syntax error');
    }
  };

  const handleUseResult = (valueToUse) => {
    const rawVal = valueToUse !== undefined ? valueToUse : result;
    if (rawVal === null || rawVal === undefined || isNaN(Number(rawVal))) return;

    const num = Number(rawVal);
    // Convert to paise correctly: Math.round(result * 100)
    const paise = Math.round(num * 100);
    const rupeesFormatted = (paise / 100).toFixed(2);

    // The parent decides what happens with the value (fill a DOM input,
    // or set a modal's amount state) and whether the panel closes.
    onUseResultRef.current?.(rupeesFormatted);
  };

  return (
    <m.div
      ref={panelRef}
      role="dialog"
      aria-label="Financial Calculator"
      aria-modal={!embedded}
      initial={{ opacity: 0, scale: 0.92, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{
        opacity: 0,
        scale: 0.94,
        y: 12,
        transition: { duration: durations.fast, ease: easings.easeIn },
      }}
      transition={{
        type: 'spring',
        damping: 26,
        stiffness: 340,
        mass: 0.9,
      }}
      className={rootClassName}
    >
      {/* Top Header & Tabs */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 shrink-0">
        {/* Mode switch */}
        <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setActiveTab('calc');
              setShowHistory(false);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              activeTab === 'calc'
                ? 'bg-brand-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Standard
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setActiveTab('split');
              setShowHistory(false);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              activeTab === 'split'
                ? 'bg-brand-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Split
          </button>
        </div>

        <div className="flex items-center gap-1">
          {activeTab === 'calc' && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShowHistory((prev) => !prev)}
              title="Session History"
              aria-label="View calculation history"
              className={`min-h-[36px] min-w-[36px] p-2 rounded-xl transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                showHistory
                  ? 'text-emerald-600 dark:text-brand-400 bg-slate-100 dark:bg-slate-800'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <History className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onCloseRef.current?.()}
            title="Close Calculator (Esc)"
            aria-label="Close calculator"
            className="min-h-[36px] min-w-[36px] p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TAB 1: Standard Calculator */}
      {activeTab === 'calc' && (
        <div className="p-4 flex flex-col flex-1 space-y-3 overflow-y-auto">
          {/* History Drawer */}
          {showHistory ? (
            <div className="flex-1 min-h-[280px] max-h-[340px] overflow-y-auto space-y-2 pr-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-1.5 border-b border-slate-200 dark:border-slate-800">
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Recent Calculations (Session)
                </span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setHistory([])}
                    className="text-[11px] text-rose-500 dark:text-rose-400 hover:underline focus:outline-none"
                  >
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs">
                  No calculations recorded in this session.
                </div>
              ) : (
                history.map((h, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setExpression(String(h.result));
                      setShowHistory(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 transition group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <span className="text-xs text-slate-500 dark:text-slate-400 block truncate font-mono tabular-nums">
                      {h.expression}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-brand-400 font-mono tabular-nums">
                      = {h.result}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <>
              {/* Digital Display: 2 lines (Expression + Result Preview) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/90 text-right space-y-1">
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 h-5 overflow-x-auto whitespace-nowrap">
                  {expression || '0'}
                </div>
                <div className="text-2xl font-black font-mono tabular-nums text-slate-900 dark:text-white tracking-tight h-8 overflow-x-auto whitespace-nowrap flex items-center justify-end">
                  {result !== null ? (
                    <span>= {result}</span>
                  ) : error ? (
                    <span className="text-rose-500 dark:text-rose-400 text-xs font-sans font-medium">{error}</span>
                  ) : (
                    ''
                  )}
                </div>
              </div>

              {/* "Use Result" CTA */}
              <button
                type="button"
                disabled={result === null || !hasTargetInput}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleUseResult()}
                title={
                  hasTargetInput
                    ? `Fill ₹${result !== null ? result : ''} into focused field`
                    : 'Focus an amount field on the page to insert'
                }
                className={`w-full min-h-[44px] py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  result !== null && hasTargetInput
                    ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 shadow-sm cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/60 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  {result !== null
                    ? hasTargetInput
                      ? `Use result in amount field (₹${result})`
                      : `Focus an amount field to insert (₹${result})`
                    : 'Enter calculation'}
                </span>
              </button>

              {/* Keypad Grid */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {/* Row 1 */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleClear}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-xs bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                >
                  C
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('(')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-semibold text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  (
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend(')')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-semibold text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  )
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('÷')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  ÷
                </button>

                {/* Row 2 */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('7')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  7
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('8')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  8
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('9')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  9
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('×')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  ×
                </button>

                {/* Row 3 */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('4')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  4
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('5')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  5
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('6')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  6
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('−')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  −
                </button>

                {/* Row 4 */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('1')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  1
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('2')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  2
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('3')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  3
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('+')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  +
                </button>

                {/* Row 5: 0, ., %, Backspace */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('0')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-sm bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('.')}
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 text-slate-900 dark:text-white transition border border-slate-200 dark:border-slate-800/80 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 font-mono tabular-nums cursor-pointer"
                >
                  .
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleAppend('%')}
                  aria-label="Percentage"
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-brand-400 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  %
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="min-h-[44px] min-w-[44px] rounded-xl font-bold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/70 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-rose-500 dark:hover:text-rose-400 active:scale-95 transition flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>

              {/* Equal Action Button */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleEquals}
                className="w-full min-h-[44px] rounded-xl font-black text-lg bg-brand-500 hover:bg-brand-400 text-slate-950 transition shadow-lg shadow-brand-500/25 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                =
              </button>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Split Mode */}
      {activeTab === 'split' && (
        <div className="p-4 flex flex-col flex-1 space-y-4 overflow-y-auto">
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Total Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="e.g. 100.00"
                value={splitTotal}
                onChange={(e) => setSplitTotal(e.target.value)}
                onKeyDown={(e) => {
                  // Inside a modal form, Enter here must not submit the
                  // modal — it is a calculator field, not the modal's own.
                  if (e.key === 'Enter') e.preventDefault();
                }}
                data-amount-input="true"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-semibold text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Number of People
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 3"
                value={splitCount}
                onChange={(e) => setSplitCount(e.target.value)}
                onKeyDown={(e) => {
                  // Inside a modal form, Enter here must not submit the
                  // modal — it is a calculator field, not the modal's own.
                  if (e.key === 'Enter') e.preventDefault();
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-semibold text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Split Breakdown */}
          {splitBreakdown && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs pb-1.5 border-b border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-slate-500 dark:text-slate-400">Divided Parts:</span>
                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-bold">
                  ₹{splitBreakdown.perPersonRupees[0]} / person
                </span>
              </div>

              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {splitBreakdown.perPersonRupees.map((amt, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-mono tabular-nums"
                  >
                    <span className="font-sans text-xs">Person {idx + 1}</span>
                    <span className="font-bold text-slate-900 dark:text-white">₹{amt}</span>
                  </div>
                ))}
              </div>

              {splitBreakdown.remainderPaise > 0 && (
                <div className="text-[11px] text-amber-700 dark:text-amber-300/90 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg border border-amber-200 dark:border-amber-500/20 flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Remainder of {splitBreakdown.remainderPaise} paise distributed 1-by-1 to
                    guarantee exact sum of ₹
                    {(splitBreakdown.totalPaise / 100).toFixed(2)}.
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!hasTargetInput}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleUseResult(splitBreakdown.perPersonRupees[0])}
                className={`w-full min-h-[44px] py-2 px-3 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  hasTargetInput
                    ? 'bg-brand-500 text-slate-950 hover:bg-brand-400 shadow-md shadow-brand-500/20 cursor-pointer'
                    : 'bg-slate-100 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/60 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {hasTargetInput
                    ? `Use per-person amount (₹${splitBreakdown.perPersonRupees[0]})`
                    : `Focus an amount field to insert (₹${splitBreakdown.perPersonRupees[0]})`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </m.div>
  );
}
