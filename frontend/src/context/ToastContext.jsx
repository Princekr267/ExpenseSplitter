import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { durations, easings } from '../motion/tokens.js';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 3500, action = null) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type, action, duration }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Listen for global toast events emitted outside the React render tree (e.g. stability handlers)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleGlobalToast = (e) => {
      const { message, type = 'info', duration = 4000, action = null } = e.detail || {};
      if (message) {
        addToast(message, type, duration, action);
      }
    };
    window.addEventListener('expensesplitter:toast', handleGlobalToast);
    return () => window.removeEventListener('expensesplitter:toast', handleGlobalToast);
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-5 left-0 right-0 sm:left-auto sm:right-5 z-50 flex flex-col items-center sm:items-end gap-2 sm:max-w-sm sm:w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const isSuccess = toast.type === 'success';
            const isError = toast.type === 'error';

            return (
              <m.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.9,
                  y: 10,
                  transition: { duration: durations.fast, ease: easings.easeIn },
                }}
                transition={{
                  type: 'spring',
                  damping: 25,
                  stiffness: 340,
                  mass: 0.85,
                }}
                className={`pointer-events-auto relative overflow-hidden w-full max-w-sm flex items-center justify-between gap-3 p-3.5 rounded-xl shadow-med border backdrop-blur-md transition-colors ${
                  isSuccess
                    ? 'bg-surface/95 text-text border-emerald-500/40'
                    : isError
                    ? 'bg-surface/95 text-text border-rose-500/40'
                    : 'bg-surface/95 text-text border-border'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <m.span
                    initial={{ scale: 0.5, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                    className="shrink-0 flex items-center"
                  >
                    {isSuccess && <CheckCircle2 className="w-5 h-5 text-success" />}
                    {isError && <AlertCircle className="w-5 h-5 text-danger" />}
                    {!isSuccess && !isError && <Info className="w-5 h-5 text-info" />}
                  </m.span>
                  <p className="text-sm font-medium leading-tight break-words">{toast.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {toast.action && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          toast.action.onClick();
                        } catch {}
                        removeToast(toast.id);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-surface-raised hover:bg-surface text-text border border-border transition cursor-pointer"
                    >
                      {toast.action.label || 'Action'}
                    </button>
                  )}
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => removeToast(toast.id)}
                    className="text-text-muted hover:text-text p-1 rounded-lg shrink-0 transition cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-4 h-4" />
                  </m.button>
                </div>
                {toast.duration > 0 && (
                  <m.div
                    aria-hidden="true"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: toast.duration / 1000, ease: 'linear' }}
                    className={`absolute bottom-0 left-0 right-0 h-[2.5px] origin-left ${
                      isSuccess ? 'bg-success' : isError ? 'bg-danger' : 'bg-info'
                    }`}
                  />
                )}
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
