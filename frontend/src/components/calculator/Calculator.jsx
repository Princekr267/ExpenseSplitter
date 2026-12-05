import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calculator as CalcIcon } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../../motion/tokens.js';
import { useToast } from '../../context/ToastContext.jsx';
import CalculatorPanel from './CalculatorPanel.jsx';

/**
 * The floating calculator: FAB + floating panel, available on every page.
 * The panel UI itself lives in CalculatorPanel.jsx, which is also rendered
 * embedded inside the Add Expense / Add Payment modals (their Calc buttons
 * toggle an in-modal section instead of this floating panel).
 *
 * Modal rules (mobile fix): while any modal is open the FAB hides and the
 * panel cannot open on top of it. The panel closes if a modal opens while
 * it is showing. In-modal amount fields are filled by the embedded panel
 * instead, so this floating fill path is only for non-modal inputs
 * (e.g. the FriendDashboard inline forms).
 */
export default function Calculator() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasTargetInput, setHasTargetInput] = useState(false);

  const { addToast } = useToast();
  const panelRef = useRef(null);
  const toggleBtnRef = useRef(null);
  const lastFocusedInputRef = useRef(null);
  const prevBodyOverflowRef = useRef('');

  // Whether a modal is open. While one is, the floating button hides and
  // the panel cannot open on top of it: the FAB would sit on the modal's
  // bottom sheet and the panel would cover it. The panel closes if a
  // modal opens while it is showing.
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isModalOpenRef = useRef(false);

  useEffect(() => {
    isModalOpenRef.current = isModalOpen;
    if (isModalOpen) setIsOpen(false);
  }, [isModalOpen]);

  useEffect(() => {
    const compute = () => {
      setIsModalOpen(document.body.getAttribute('data-modal-open') === 'true');
    };
    compute();
    const observer = new MutationObserver(compute);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-modal-open'],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, []);

  // 1. Track last focused amount input at document level
  useEffect(() => {
    const handleFocusIn = (e) => {
      const target = e.target;
      if (
        target &&
        typeof target.matches === 'function' &&
        target.matches('input[data-amount-input], textarea[data-amount-input]')
      ) {
        lastFocusedInputRef.current = target;
        setHasTargetInput(true);
      }
    };

    document.addEventListener('focusin', handleFocusIn, true);
    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
    };
  }, []);

  // Check if tracked target is still connected whenever calculator opens
  useEffect(() => {
    if (isOpen) {
      if (lastFocusedInputRef.current && document.body.contains(lastFocusedInputRef.current)) {
        setHasTargetInput(true);
      } else {
        lastFocusedInputRef.current = null;
        setHasTargetInput(false);
      }
      // Lock scroll on mobile screens when panel is open.
      // NOTE: intentionally not using lockBodyScroll() here — it sets
      // data-modal-open on <body>, which this component's own
      // MutationObserver reads as "another modal opened" and would
      // instantly close the calculator on mobile.
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        prevBodyOverflowRef.current = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }
    } else if (typeof window !== 'undefined' && window.innerWidth < 640) {
      document.body.style.overflow = prevBodyOverflowRef.current;
    }
    return () => {
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        document.body.style.overflow = prevBodyOverflowRef.current;
      }
    };
  }, [isOpen]);

  // NOTE: the calculator stays out of the way of modals — the button
  // hides and the panel cannot open while any modal is open (see the
  // isModalOpen effect above). The z-60 / z-70 layers only matter when
  // no modal is open.

  // Global custom event triggers so other components can toggle or open
  // the floating calculator (Navbar used to; the modals now embed the
  // panel instead — see CalculatorPanel.jsx).
  useEffect(() => {
    // Never open on top of an open modal (see the note above).
    const handleOpen = () => {
      if (!isModalOpenRef.current) setIsOpen(true);
    };
    const handleToggle = () => {
      if (!isModalOpenRef.current) setIsOpen((prev) => !prev);
    };
    const handleClose = () => setIsOpen(false);

    window.addEventListener('expensesplitter:open-calculator', handleOpen);
    window.addEventListener('expensesplitter:toggle-calculator', handleToggle);
    window.addEventListener('expensesplitter:close-calculator', handleClose);
    window.addEventListener('splittrack:open-calculator', handleOpen);
    window.addEventListener('splittrack:toggle-calculator', handleToggle);
    window.addEventListener('splittrack:close-calculator', handleClose);

    return () => {
      window.removeEventListener('expensesplitter:open-calculator', handleOpen);
      window.removeEventListener('expensesplitter:toggle-calculator', handleToggle);
      window.removeEventListener('expensesplitter:close-calculator', handleClose);
      window.removeEventListener('splittrack:open-calculator', handleOpen);
      window.removeEventListener('splittrack:toggle-calculator', handleToggle);
      window.removeEventListener('splittrack:close-calculator', handleClose);
    };
  }, []);

  // 2. Outside click listener — closes the floating panel. Clicking an
  // amount field must NOT close it: focusing it is what arms the Insert
  // button, so the panel has to stay open.
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e) => {
      if (
        (panelRef.current && panelRef.current.contains(e.target)) ||
        (toggleBtnRef.current && toggleBtnRef.current.contains(e.target)) ||
        (e.target && typeof e.target.closest === 'function' && e.target.closest('[data-calculator-trigger]'))
      ) {
        return;
      }
      if (
        e.target &&
        typeof e.target.closest === 'function' &&
        e.target.closest('[data-amount-input]')
      ) {
        return;
      }
      setIsOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpen]);

  // Fill the last focused amount input with the calculator result. Uses
  // the native input value setter so React controlled inputs pick up the
  // change. Falls back to copying to the clipboard when no input was
  // focused. This is the floating panel's fill path only; the embedded
  // panel fills its modal's amount state directly via its own callback.
  const fillTargetInput = (rupeesFormatted) => {
    const targetInput = lastFocusedInputRef.current;
    if (targetInput && document.body.contains(targetInput)) {
      // Native HTMLInputElement value setter to trigger React controlled input updates
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;

      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(targetInput, rupeesFormatted);
      } else {
        targetInput.value = rupeesFormatted;
      }

      // Dispatch bubbling input and change events
      targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      targetInput.dispatchEvent(new Event('change', { bubbles: true }));

      addToast(`Filled ₹${rupeesFormatted} into amount input!`, 'success');
      setIsOpen(false);
      return;
    }

    // Fallback: Copy to clipboard if no input was targeted
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(rupeesFormatted);
      addToast(`Copied ₹${rupeesFormatted} to clipboard!`, 'info');
    }
  };

  const portalContent = (
    <div className="expensesplitter-calculator-root">
      {/* Floating Action Button (FAB). Hidden while any modal is open so
          it never sits on top of a modal sheet. */}
      {!isModalOpen && (
      <m.button
        ref={toggleBtnRef}
        type="button"
        whileTap={{ scale: 0.92 }}
        whileHover={{ scale: 1.05 }}
        transition={springs.snappy}
        data-calculator-trigger="true"
        onClick={() => setIsOpen((prev) => !prev)}
        title={isOpen ? "Close Calculator" : "Open Calculator"}
        aria-label="Open financial calculator"
        aria-expanded={isOpen}
        className={`fixed bottom-6 left-4 sm:left-6 z-[60] w-12 h-12 sm:w-14 sm:h-14 rounded-2xl shadow-2xl transition-all duration-200 flex items-center justify-center border focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
          'opacity-100'
        } ${
          isOpen
            ? 'bg-slate-800 text-white border-slate-700 rotate-90 shadow-slate-900/40'
            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400 shadow-emerald-500/25'
        }`}
      >
        <CalcIcon className="w-6 h-6 stroke-[2.2]" />
      </m.button>
      )}

      {/* Floating Calculator Panel */}
      <AnimatePresence>
        {isOpen && (
          <CalculatorPanel
            key="calculator-floating-panel"
            panelRef={panelRef}
            hasTargetInput={hasTargetInput}
            onUseResult={fillTargetInput}
            onClose={() => setIsOpen(false)}
            rootClassName="fixed inset-x-0 bottom-0 sm:inset-auto sm:bottom-24 sm:left-6 z-[70] w-full sm:w-[360px] bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl flex flex-col max-h-[88vh] sm:max-h-[640px] text-slate-900 dark:text-slate-100 transition-colors ring-1 ring-border/50"
          />
        )}
      </AnimatePresence>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(portalContent, document.body) : null;
}
