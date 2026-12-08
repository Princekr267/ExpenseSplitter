import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations, easings } from '../motion/tokens.js';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  // Desktop (sm breakpoint and up) toasts slide in from the side;
  // mobile toasts slide up from below.
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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
                initial={
                  isDesktop
                    ? { opacity: 0, x: 24, scale: 0.97 }
                    : { opacity: 0, y: 12, scale: 0.97 }
                }
                animate={
                  isDesktop
                    ? { opacity: 1, x: 0, scale: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  isDesktop
                    ? {
                        opacity: 0,
                        scale: 0.97,
                        x: 24,
                        transition: { duration: durations.base, ease: easings.easeIn },
                      }
                    : {
                        opacity: 0,
                        scale: 0.97,
                        y: 12,
                        transition: { duration: durations.base, ease: easings.easeIn },
                      }
                }
                transition={{
                  type: 'spring',
                  damping: 28,
                  stiffness: 200,
                  mass: 1,
                }}
                className="card-hard pointer-events-auto relative overflow-hidden w-full max-w-sm flex items-center justify-between gap-3 p-3.5 pl-5 text-text"
              >
                {/* Type-colour left bar: success / error / info */}
                <span
                  className={`absolute left-0 top-0 bottom-0 w-1 ${
                    isSuccess ? 'bg-success' : isError ? 'bg-danger' : 'bg-info'
                  }`}
                  aria-hidden="true"
                />
                <m.div
                  animate={isError ? { x: [0, -3, 3, -2, 0] } : undefined}
                  transition={isError ? { duration: 0.3 } : undefined}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  {isSuccess && (
                    <m.span
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={springs.snappy}
                      className="flex shrink-0"
                    >
                      <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                    </m.span>
                  )}
                  {isError && <AlertCircle className="w-5 h-5 text-danger shrink-0" />}
                  {!isSuccess && !isError && <Info className="w-5 h-5 text-info shrink-0" />}
                  <p className="text-sm font-medium leading-tight break-words">{toast.message}</p>
                </m.div>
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
                      className="btn px-2.5 py-1 rounded-sm text-xs font-bold text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {toast.action.label || 'Action'}
                    </button>
                  )}
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => removeToast(toast.id)}
                    className="btn btn-ghost h-8 w-8 min-w-8 p-0 text-muted hover:text-text shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-4 h-4" />
                  </m.button>
                </div>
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
