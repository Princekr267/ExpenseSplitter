import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Split, ArrowRight, Eye, EyeOff, AlertCircle, KeyRound } from 'lucide-react';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import { Card } from '../components/common/Card.jsx';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../motion/tokens.js';

import { isValidNextUrl } from '../utils/url.js';
import { disableDemoMode } from '../api/client.js';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Custom inline errors (the form is `noValidate`: the browser never
  // shows its own bubbles).
  const [errors, setErrors] = useState({});
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next') || searchParams.get('returnUrl');
  const validNext = isValidNextUrl(rawNext) ? rawNext : null;

  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [disabledDetails, setDisabledDetails] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setDisabledDetails(null);
    const cleanUsername = username.trim().toLowerCase();
    const nextErrors = {};
    if (!cleanUsername) nextErrors.username = 'Enter your username.';
    if (!password) nextErrors.password = 'Enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    // Clear any previous demo mode flag so real credentials query the real backend
    disableDemoMode();

    try {
      setLoading(true);
      const user = await login(cleanUsername, password);
      addToast('Welcome back!', 'success');
      const destination = validNext || (user?.role === 'admin' ? '/admin' : '/dashboard');
      navigate(destination, { replace: true });
    } catch (err) {
      if (err.code === 'ACCOUNT_DISABLED') {
        const reason = err.details?.reason || 'Administrative action';
        setDisabledDetails({ reason });
        setErrorMessage('This account has been deactivated by an administrator.');
        addToast('This account has been deactivated.', 'error');
      } else if (err.code === 'ECONNREFUSED' || err.message?.includes('refused') || err.message?.includes('Database offline')) {
        setErrorMessage('Cannot reach database. Please ensure Docker Desktop is running.');
        addToast('Database offline. Launch Docker Desktop to connect to your real account.', 'error');
      } else {
        setDisabledDetails(null);
        const msg = err.message || 'Invalid username or password';
        setErrorMessage(msg);
        addToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
      {/* Top right Theme Toggle */}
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
        <h2 className="text-xl font-display uppercase tracking-wide text-text">Sign in to your account</h2>
        <p className="mt-1 text-xs text-muted">
          Or{' '}
          <Link
            to={
              validNext
                ? `/register?next=${encodeURIComponent(validNext)}`
                : '/register'
            }
            className="text-success hover:underline font-semibold"
          >
            create a new account
          </Link>
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <Card elevation="med" className="space-y-5">
          <AnimatePresence>
            {disabledDetails ? (
              <m.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={springs.snappy}
                className="border border-line bg-surface-2 rounded-sm p-4 text-danger text-xs space-y-2.5"
                role="alert"
              >
                <div className="flex items-center gap-2 font-bold text-danger">
                  <AlertCircle className="w-4 h-4 shrink-0 text-danger" />
                  <span>Account Deactivated</span>
                </div>
                <p>Your account has been deactivated by an administrator.</p>
                <div className="border border-line bg-surface-2 rounded-sm p-2.5 text-[11px]">
                  <span className="font-semibold text-text block mb-0.5">Reason:</span>
                  <p className="italic text-danger">&ldquo;{disabledDetails.reason}&rdquo;</p>
                </div>
                <p className="text-[11px] text-muted">
                  If you believe this was done in error, please contact your workspace administrator.
                </p>
              </m.div>
            ) : errorMessage ? (
              <m.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={springs.snappy}
                className="border border-line bg-surface-2 rounded-sm p-3 text-danger text-xs flex items-center gap-2"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </m.div>
            ) : null}
          </AnimatePresence>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Username"
              type="text"
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              required
              placeholder="e.g. vikram"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value.toLowerCase());
                clearError('username');
              }}
              error={errors.username}
              hint="Enter your unique Expense Splitter username"
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-text">Password</label>
                <Link
                  to={
                    validNext
                      ? `/forgot-password?next=${encodeURIComponent(validNext)}`
                      : '/forgot-password'
                  }
                  className="text-xs text-accent hover:underline flex items-center gap-1 font-medium"
                >
                  <KeyRound className="w-3 h-3" />
                  Forgot password?
                </Link>
              </div>
              <Input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearError('password');
                }}
                error={errors.password}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="btn h-8 w-8 min-w-8 p-0 btn-ghost"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                }
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              iconRight={<ArrowRight className="w-3.5 h-3.5" />}
            >
              Sign In
            </Button>
          </form>

        </Card>
      </div>
    </div>
  );
}
