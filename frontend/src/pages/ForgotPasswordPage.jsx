import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import api, { disableDemoMode } from '../api/client.js';
import { isValidNextUrl } from '../utils/url.js';
import {
  Split,
  KeyRound,
  Users,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import { Card } from '../components/common/Card.jsx';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../motion/tokens.js';

export default function ForgotPasswordPage() {
  const [activeTab, setActiveTab] = useState('hub'); // 'hub' | 'code' | 'request'
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next') || searchParams.get('returnUrl');
  const validNext = isValidNextUrl(rawNext) ? rawNext : null;

  // Recovery Code Form State
  const [codeUsername, setCodeUsername] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState('');

  // Request Admin Reset Form State
  const [reqUsername, setReqUsername] = useState('');
  const [reqContact, setReqContact] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [reqLoading, setReqLoading] = useState(false);
  const [reqSuccess, setReqSuccess] = useState(false);
  const [reqError, setReqError] = useState('');

  // Custom inline errors (both forms are `noValidate`: the browser
  // never shows its own bubbles).
  const [codeErrors, setCodeErrors] = useState({});
  const [reqErrors, setReqErrors] = useState({});
  const clearCodeError = (field) =>
    setCodeErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  const clearReqError = (field) =>
    setReqErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleRecoveryCodeSubmit = async (e) => {
    e.preventDefault();
    setCodeError('');

    // Custom validation — every failure is shown inline under its field.
    const nextErrors = {};
    const cleanUsername = codeUsername.trim().toLowerCase();
    if (!cleanUsername) nextErrors.username = 'Enter your username.';
    if (!recoveryCode.trim()) {
      nextErrors.code = 'Enter one of your recovery codes.';
    }
    if (!newPassword) {
      nextErrors.password = 'Choose a new password.';
    } else if (newPassword.length < 8) {
      nextErrors.password = 'New password must be at least 8 characters.';
    } else if (new TextEncoder().encode(newPassword).length > 72) {
      nextErrors.password = 'New password cannot exceed 72 bytes.';
    } else if (cleanUsername && newPassword.toLowerCase() === cleanUsername) {
      nextErrors.password = 'Password cannot be your username.';
    }
    if (!confirmPassword) {
      nextErrors.confirm = 'Repeat your new password.';
    } else if (newPassword && newPassword !== confirmPassword) {
      nextErrors.confirm = 'Passwords do not match.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setCodeErrors(nextErrors);
      return;
    }
    setCodeErrors({});

    try {
      setCodeLoading(true);
      // Recovery must reach the real backend: in demo mode this request
      // would be answered with a fake success and no password would change.
      disableDemoMode();
      await api.post('/auth/recover-with-code', {
        username: codeUsername.trim().toLowerCase(),
        recoveryCode: recoveryCode.trim().toUpperCase(),
        newPassword,
      });

      addToast('Password successfully reset with recovery code! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      const msg = err.message || 'Failed to reset password. Please check your recovery code.';
      setCodeError(msg);
      addToast(msg, 'error');
    } finally {
      setCodeLoading(false);
    }
  };

  const handleAdminRequestSubmit = async (e) => {
    e.preventDefault();
    setReqError('');

    if (!reqUsername.trim()) {
      setReqErrors({ username: 'Enter your username.' });
      return;
    }
    setReqErrors({});

    try {
      setReqLoading(true);
      // Same as above: a reset request must reach the real backend, never
      // be faked by the demo engine.
      disableDemoMode();
      await api.post('/auth/request-reset', {
        username: reqUsername.trim().toLowerCase(),
        contactChannel: reqContact.trim() || undefined,
        userNote: reqNote.trim() || undefined,
      });
      setReqSuccess(true);
      addToast('Password reset request submitted to admin.', 'success');
    } catch (err) {
      const msg = err.message || 'Failed to submit reset request.';
      setReqError(msg);
      addToast(msg, 'error');
    } finally {
      setReqLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-4 group">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-muted !text-accent">
            <Split className="w-6 h-6 font-bold" />
          </div>
          <span className="font-semibold text-2xl tracking-tight text-text">Expense Splitter</span>
        </Link>
        <h2 className="text-xl font-display uppercase tracking-wide text-text">Account Recovery</h2>
        <p className="mt-1 text-xs text-muted">
          Remember your password?{' '}
          <Link
            to={
              validNext
                ? `/login?next=${encodeURIComponent(validNext)}`
                : '/login'
            }
            className="text-success hover:underline font-semibold"
          >
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg">
        {activeTab === 'hub' && (
          <div className="space-y-4">
            <Card elevation="med" className="space-y-4 animate-scale-in">
              <div className="border-b border-line pb-3">
                <h3 className="text-sm font-semibold text-text">Choose a Recovery Option</h3>
                <p className="text-xs text-muted mt-0.5">
                  Expense Splitter does not send password resets by email. Pick the fastest option for you:
                </p>
              </div>

              {/* Option A */}
              <div
                onClick={() => setActiveTab('code')}
                className="border border-line bg-surface transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none p-3.5 rounded-sm cursor-pointer flex items-start gap-3 group"
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-muted !text-accent shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-text">Option A (Self-Serve)</span>
                    <span className="border border-line bg-surface-2 text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded-sm text-success">
                      Instant
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-text mt-0.5">Use a Recovery Code</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Enter one of the 8 recovery codes saved during account registration.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted group-hover:text-accent group-hover:translate-x-0.5 transition shrink-0 self-center" />
              </div>

              {/* Option B: Admin Reset Request */}
              <div
                onClick={() => setActiveTab('request')}
                className="border border-line bg-surface transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none p-3.5 rounded-sm cursor-pointer flex items-start gap-3 group"
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-muted !text-warning shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-text">Option B (Admin Assisted)</span>
                    <span className="border border-line bg-surface-2 text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded-sm text-warning">
                      Verified
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-text mt-0.5">Request an Admin Reset</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    Lost all recovery codes? Submit an identity verification ticket to the platform administrator to issue a single-use reset credential.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted group-hover:text-warning group-hover:translate-x-0.5 transition shrink-0 self-center" />
              </div>
            </Card>

            <div className="text-center pt-2">
              <Link
                to="/reset-password"
                className="text-xs text-muted hover:text-text underline font-medium"
              >
                Already have an admin reset link or 8-character reset code? Click here to set your new password
              </Link>
            </div>
          </div>
        )}

        {/* Option A Subview: Recovery Code */}
        {activeTab === 'code' && (
          <Card elevation="med" className="space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h3 className="text-sm font-semibold text-text">Reset with Recovery Code</h3>
                <p className="text-xs text-muted">Enter one of your 8-character recovery codes</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('hub')}
                className="text-xs text-accent hover:underline font-medium"
              >
                Back to options
              </button>
            </div>

            <AnimatePresence>
              {codeError && (
                <m.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="border border-line bg-surface-2 rounded-sm p-3 text-danger text-xs flex items-center gap-2"
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{codeError}</span>
                </m.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleRecoveryCodeSubmit} noValidate className="space-y-4">
              <Input
                label="Username"
                type="text"
                required
                placeholder="e.g. vikram"
                value={codeUsername}
                onChange={(e) => {
                  setCodeUsername(e.target.value.toLowerCase());
                  clearCodeError('username');
                }}
                error={codeErrors.username}
              />

              <Input
                label="Recovery Code (XXXX-XXXX)"
                type="text"
                required
                placeholder="ABCD-EFGH"
                value={recoveryCode}
                onChange={(e) => {
                  setRecoveryCode(e.target.value.toUpperCase());
                  clearCodeError('code');
                }}
                error={codeErrors.code}
                hint="Case-insensitive, letters & numbers (hyphen optional)"
              />

              <div>
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="At least 8 characters (max 72 bytes)"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearCodeError('password');
                    clearCodeError('confirm');
                  }}
                  error={codeErrors.password}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="btn h-8 w-8 min-w-8 p-0 btn-ghost"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>

              <Input
                label="Confirm New Password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  clearCodeError('confirm');
                }}
                error={codeErrors.confirm}
              />

              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={codeLoading}
                iconRight={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Reset Password & Continue
              </Button>
            </form>
          </Card>
        )}

        {/* Option C Subview: Admin Request */}
        {activeTab === 'request' && (
          <Card elevation="med" className="space-y-4 animate-scale-in">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h3 className="text-sm font-semibold text-text">Request Admin Reset</h3>
                <p className="text-xs text-muted">Contact the platform administrator for assistance</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('hub')}
                className="text-xs text-accent hover:underline font-medium"
              >
                Back to options
              </button>
            </div>

            {reqSuccess ? (
              <div className="border border-line bg-surface-2 rounded-sm p-4 text-success text-xs space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                  <p className="font-bold text-sm text-text">
                    Request Submitted Successfully
                  </p>
                </div>
                <p>
                  Your password reset request has been recorded. The platform administrator will review
                  it and reach out via your contact channel or provide a reset code.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => navigate('/login')}
                  >
                    Return to Sign In
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAdminRequestSubmit} noValidate className="space-y-4">
                <AnimatePresence>
                  {reqError && (
                    <m.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="border border-line bg-surface-2 rounded-sm p-3 text-danger text-xs flex items-center gap-2"
                      role="alert"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{reqError}</span>
                    </m.div>
                  )}
                </AnimatePresence>

                <Input
                  label="Username"
                  type="text"
                  required
                  placeholder="e.g. vikram"
                  value={reqUsername}
                  onChange={(e) => {
                    setReqUsername(e.target.value.toLowerCase());
                    clearReqError('username');
                  }}
                  error={reqErrors.username}
                  hint="Your registered Expense Splitter username"
                />

                <Input
                  label="Contact Information (optional)"
                  type="text"
                  placeholder="e.g. Phone number or email to reach you"
                  value={reqContact}
                  onChange={(e) => setReqContact(e.target.value)}
                  hint="Where the administrator can verify or send your reset code"
                />

                <div>
                  <label className="text-xs font-semibold text-text mb-1 block">
                    Note / Context (optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Lost recovery codes, member of Manali Road Trip group"
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    className="input-hard w-full px-3 py-2 text-xs text-text placeholder:text-faint"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  loading={reqLoading}
                  iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  Submit Reset Request
                </Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
