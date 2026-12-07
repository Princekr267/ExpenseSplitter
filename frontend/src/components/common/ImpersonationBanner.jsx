import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ShieldAlert, ArrowRightLeft, Loader2, Sparkles } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../../motion/tokens.js';

export default function ImpersonationBanner() {
  const { user, exitImpersonation } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [exiting, setExiting] = useState(false);

  if (!user || !user.isImpersonated) {
    return null;
  }

  const handleExit = async () => {
    if (exiting) return;
    try {
      setExiting(true);
      await exitImpersonation();
      addToast({
        type: 'success',
        title: 'Returned to Admin Session',
        message: 'You have exited account impersonation mode.',
      });
      navigate('/admin');
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Failed to exit impersonation',
        message: err?.message || 'Unable to restore administrator session.',
      });
      setExiting(false);
    }
  };

  return (
    <AnimatePresence>
      <m.aside
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={springs.snappy}
        role="alert"
        aria-live="assertive"
        className="w-full bg-[#12202E] border-b border-info/30 text-[#DCE6EF] px-4 py-2.5 z-50 sticky top-0 backdrop-blur-md shadow-md shadow-[#0C141C]/20"
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          {/* Identity & Status */}
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap justify-center sm:justify-start">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-info/20 text-[#DCE6EF] border border-info/30 font-bold uppercase tracking-wider text-[10px] shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 text-info animate-pulse" />
              Impersonation Mode
            </span>

            <span className="text-[#DCE6EF] text-xs">
              Logged in as{' '}
              <strong className="text-white font-semibold">
                {user.name}
              </strong>{' '}
              <span className="font-mono text-info">(@{user.username})</span>
            </span>

            <span className="hidden md:inline-block text-info text-[11px]">
              • Full Host & Account Privileges Enabled
            </span>
          </div>

          {/* Action button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExit}
              disabled={exiting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/25 border border-white/20 text-white font-semibold text-xs transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-info"
              title="Return to your Administrator account"
            >
              {exiting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#DCE6EF]" />
                  <span>Restoring Admin...</span>
                </>
              ) : (
                <>
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#DCE6EF]" />
                  <span>Exit Impersonation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </m.aside>
    </AnimatePresence>
  );
}
