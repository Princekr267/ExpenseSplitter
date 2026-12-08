import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { AlertTriangle, X } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../../motion/tokens.js';

export default function PasswordChangedBanner() {
  const { user, dismissPasswordNotice } = useAuth();

  if (!user || !user.passwordChangeNoticePending) {
    return null;
  }

  const methodMap = {
    reset_link: 'reset link',
    reset_code: 'reset code',
    recovery_code: 'recovery code',
  };

  const methodText = methodMap[user.passwordChangeMethod] || 'recovery method';

  const dateFormatted = user.passwordChangedAt
    ? new Date(user.passwordChangedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'recently';

  return (
    <AnimatePresence>
      <m.aside
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={springs.snappy}
        role="alert"
        aria-live="assertive"
        className="border border-line bg-surface w-full text-warning px-4 py-2.5 sm:py-2 z-40 relative overflow-hidden"
      >
        <div className="max-w-5xl mx-auto relative flex items-center justify-center px-7 sm:px-10 min-h-[1.75rem]">
          <p className="text-center text-xs sm:text-sm font-medium leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 inline-block align-text-bottom mr-1.5 -mt-0.5" />
            <span>
              Your password was changed on <span className="font-semibold">{dateFormatted}</span> via{' '}
              <span className="font-semibold">{methodText}</span>. If this wasn't you, reset it immediately or contact an admin.
            </span>
          </p>
          <button
            onClick={dismissPasswordNotice}
            className="btn h-8 w-8 min-w-8 p-0 btn-ghost absolute right-0 top-0 bottom-0 my-auto shrink-0 !text-warning"
            aria-label="Dismiss password change notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </m.aside>
    </AnimatePresence>
  );
}
