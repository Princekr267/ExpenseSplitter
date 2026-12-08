import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations, easings } from '../../motion/tokens.js';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/overlayManager.js';

export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      lockBodyScroll();
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      if (isOpen) {
        unlockBodyScroll();
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: easings.easeOut }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--overlay-backdrop)] transition-colors"
        >
          <m.div
            key="modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.98,
              y: 8,
              transition: { duration: 0.2, ease: easings.easeIn },
            }}
            transition={springs.smooth}
            style={{}}
            className={`w-full ${maxWidth} border-2 border-line-strong bg-surface shadow-hard overflow-hidden flex flex-col max-h-[90vh] text-text transition-colors`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Pull Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-surface shrink-0">
              <div className="w-10 h-1 rounded-sm bg-line" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-line bg-surface shrink-0">
              <h3 className="text-base font-display text-text tracking-wide">{title}</h3>
              <m.button
                whileTap={{ scale: 0.98 }}
                transition={springs.snappy}
                onClick={onClose}
                aria-label="Close dialog"
                className="btn btn-ghost h-10 w-10 min-w-10 p-0 text-muted hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="w-5 h-5" />
              </m.button>
            </div>

            {/* Content */}
            <div className="p-5 overflow-y-auto">{children}</div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
