import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Split,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Clock,
  ShieldAlert,
  User,
  LogOut,
  Sparkles,
} from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../utils/date.js';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import BrandedAuthSkeleton from '../components/common/BrandedAuthSkeleton.jsx';

export default function InviteAcceptPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user, status: authStatus, logout, bootstrapAuth } = useAuth();
  const { addToast } = useToast();

  const [inviteData, setInviteData] = useState(null);
  const [invalidReason, setInvalidReason] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState(null);
  const [claimedSuccess, setClaimedSuccess] = useState(false);
  const [claimedResult, setClaimedResult] = useState(null);

  const hasAutoClaimedRef = useRef(false);

  // 1. Fetch preview on mount
  useEffect(() => {
    let isMounted = true;

    async function fetchInvite() {
      if (!code) {
        setInvalidReason('invalid');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setClaimError(null);
        const res = await api.get(`/invites/${encodeURIComponent(code)}/preview`);
        if (!isMounted) return;

        if (res.data?.valid) {
          setInviteData(res.data);
          setInvalidReason(null);
        } else {
          setInvalidReason(res.data?.reason || 'invalid');
          setInviteData(null);
        }
      } catch (err) {
        if (!isMounted) return;
        setInvalidReason('invalid');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchInvite();

    return () => {
      isMounted = false;
    };
  }, [code]);

  // 2. Claim execution handler
  const handleClaim = async (isAuto = false) => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/invite/${code}`)}`);
      return;
    }

    try {
      setClaiming(true);
      setClaimError(null);

      const res = await api.post(`/invites/${encodeURIComponent(code)}/claim`);

      if (res.success) {
        setClaimedSuccess(true);
        setClaimedResult(res.data);

        // Sanitize the URL to prevent sharing or re-clicking single-use code
        if (typeof window !== 'undefined' && window.history) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }

        // Re-bootstrap user session state
        if (bootstrapAuth) {
          await bootstrapAuth();
        }

        addToast(
          res.data?.alreadyClaimed
            ? 'Profile already claimed! Redirecting to statement...'
            : 'Profile claimed! Linked to your account 🎉',
          'success'
        );
      }
    } catch (err) {
      const errCode = err.code || err.response?.data?.error?.code;
      const errMsg = err.message || err.response?.data?.error?.message;

      if (errCode === 'ALREADY_IN_GROUP') {
        setClaimError('You already belong to this group under another profile.');
        addToast('You already belong to this group under another profile.', 'warning');
      } else if (errCode === 'HOST_CANNOT_CLAIM') {
        setClaimError('You are the host of this group and already have full access.');
        addToast('You are the host of this group and already have full access.', 'info');
      } else if (errCode === 'INVITE_USED') {
        setInvalidReason('used');
        addToast('This invite link has already been claimed.', 'error');
      } else if (errCode === 'INVITE_EXPIRED') {
        setInvalidReason('expired');
        addToast('This invite link has expired.', 'error');
      } else {
        setClaimError(errMsg || 'Failed to claim profile. Please try again.');
        addToast(errMsg || 'Failed to claim profile', 'error');
      }
    } finally {
      setClaiming(false);
    }
  };

  // Switch account handler: sign out and navigate to login with invite preserved
  const handleSwitchAccount = async () => {
    try {
      await logout();
      addToast('Signed out. Please sign in with your other account.', 'info');
      navigate(`/login?next=${encodeURIComponent(`/invite/${code}`)}`);
    } catch {
      // ignore
    }
  };

  // Loading Skeleton
  if (loading || authStatus === 'loading') {
    return <BrandedAuthSkeleton message="Verifying invite link..." />;
  }

  // Invalid Reason / Error State
  if (invalidReason) {
    const errorDetails = {
      expired: {
        icon: Clock,
        title: 'Invite Link Expired',
        color: 'text-warning border border-line bg-surface-2',
        description:
          'This single-use invite code was valid for 7 days and has expired. Please ask your group host to generate a new invite link.',
        action: (
          <Link
            to="/"
            className="btn inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 text-xs font-semibold text-text"
          >
            Go to Expense Splitter
          </Link>
        ),
      },
      used: {
        icon: AlertTriangle,
        title: 'Invite Already Claimed',
        color: 'text-danger border border-line bg-surface-2',
        description:
          'This invite link has already been claimed by an account. Member invite links are single-use only.',
        action: (
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-sm text-xs font-bold btn btn-primary"
            >
              Sign In to Your Account
            </Link>
            <Link
              to="/"
              className="btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-11 text-xs font-semibold text-text"
            >
              Go to Home
            </Link>
          </div>
        ),
      },
      revoked: {
        icon: ShieldAlert,
        title: 'Invite Revoked',
        color: 'text-danger border border-line bg-surface-2',
        description:
          'This invite link was revoked by the group host or administrator, or the associated group has been removed.',
        action: (
          <Link
            to="/"
            className="btn inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 text-xs font-semibold text-text"
          >
            Return to Expense Splitter
          </Link>
        ),
      },
      invalid: {
        icon: AlertTriangle,
        title: 'Invalid Invite Link',
        color: 'text-danger border border-line bg-surface-2',
        description:
          'We could not find an active invite matching this link. Please check the URL or request a new invite link from your host.',
        action: (
          <Link
            to="/"
            className="btn inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 text-xs font-semibold text-text"
          >
            Go to Home
          </Link>
        ),
      },
    };

    const currentError = errorDetails[invalidReason] || errorDetails.invalid;
    const IconComponent = currentError.icon;

    return (
      <div className="min-h-screen bg-bg text-text flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle />
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div
            className={`w-14 h-14 rounded-sm border border-line bg-surface flex items-center justify-center mx-auto mb-4 ${currentError.color}`}
          >
            <IconComponent className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-text">{currentError.title}</h2>
          <p className="text-xs text-muted max-w-sm mx-auto mt-2 mb-6 leading-relaxed">
            {currentError.description}
          </p>
          <div className="flex justify-center">{currentError.action}</div>
        </div>
      </div>
    );
  }

  // Claimed Success State
  if (claimedSuccess) {
    const targetGroupId = claimedResult?.groupId;
    const targetPersonId = claimedResult?.personId;
    const groupName = claimedResult?.groupName || inviteData?.groupName || 'Expense Group';
    const profileLabel = inviteData?.profileLabel || 'Member Profile';

    return (
      <div className="min-h-screen bg-bg text-text flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggle />
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-6">
          <div className="w-16 h-16 rounded-sm border border-line bg-surface flex items-center justify-center text-success mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-[11px] font-semibold border border-line bg-surface text-success">
              <Sparkles className="w-3 h-3" />
              Profile Connected
            </span>
            <h2 className="text-2xl font-display uppercase tracking-wide text-text">You're All Set! 🎉</h2>
            <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
              You are now connected to <strong className="text-text font-bold">{groupName}</strong> as{' '}
              <strong className="text-accent font-bold">{profileLabel}</strong>.
            </p>
          </div>

          <div className="p-4 rounded-sm border border-line bg-surface space-y-3 text-left">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Connected Account</span>
              <span className="font-semibold text-text">@{user?.username}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Group</span>
              <span className="font-semibold text-text">{groupName}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Member Profile</span>
              <span className="font-semibold text-success">
                {profileLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to={
                targetGroupId
                  ? `/friend?groupId=${targetGroupId}&personId=${targetPersonId || ''}`
                  : '/friend'
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-11 rounded-sm text-xs font-bold btn btn-primary"
            >
              <span>View My Itemized Statement</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/dashboard"
              className="btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 text-xs font-semibold text-text"
            >
              Go to Home Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Active Invite Card
  return (
    <div className="min-h-screen bg-bg text-text flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative transition-colors">
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-4 group">
          <div className="w-10 h-10 rounded-sm border border-line bg-surface flex items-center justify-center text-accent">
            <Split className="w-6 h-6 font-bold" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-text">Expense Splitter</span>
        </Link>
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-sm text-[11px] font-semibold border border-line bg-surface text-success">
            <UserCheck className="w-3 h-3" />
            Member Invite
          </span>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card-hard p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              You are invited to join
            </span>
            <h1 className="text-2xl font-display uppercase tracking-wide text-text leading-tight">
              {inviteData?.groupName}
            </h1>
            {inviteData?.hostName && (
              <p className="text-xs text-muted mt-0.5">
                Invited by <span className="font-medium text-text">{inviteData.hostName}</span>
              </p>
            )}
          </div>

          {/* Profile To Claim Box */}
          <div className="p-4 rounded-sm border border-line bg-surface-2 space-y-2 text-center">
            <span className="text-[10px] uppercase font-semibold text-muted tracking-wider">
              Profile to Claim
            </span>
            <div className="text-lg font-bold text-success">
              {inviteData?.profileLabel}
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              Claiming links this member profile to your Expense Splitter account so you can view personal statements, track pooled balances, and submit payments.
            </p>
          </div>

          {inviteData?.expiresAt && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
              <Calendar className="w-3.5 h-3.5 text-muted" />
              <span>Valid until {formatDate(inviteData.expiresAt)}</span>
            </div>
          )}

          {claimError && (
            <div className="p-3 rounded-sm border border-line bg-surface text-danger text-xs font-medium text-center">
              {claimError}
            </div>
          )}

          {/* Actions based on auth status */}
          {user ? (
            <div className="space-y-3">
              <div className="p-3 rounded-sm border border-line bg-surface-2 text-xs text-text flex items-center justify-between">
                <div className="flex items-center gap-2 truncate">
                  <div className="w-6 h-6 rounded-sm border border-line bg-surface-2 text-accent flex items-center justify-center text-[10px] font-bold shrink-0">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="truncate">
                    Signed in as <span className="font-bold">{user.name}</span>{' '}
                    <span className="text-muted font-normal">(@{user.username})</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="text-[11px] font-semibold text-muted hover:text-accent transition ml-2 shrink-0 flex items-center gap-1"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Switch</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleClaim(false)}
                disabled={claiming}
                className="w-full py-3 px-4 rounded-sm text-xs font-bold btn btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {claiming ? (
                  <div className="w-4 h-4 rounded-full border-2 border-accent-ink border-t-transparent animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Claim Profile & Link to @{user?.username}</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <p className="text-xs text-muted text-center">
                Please create an account or sign in to claim your member profile:
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to={`/register?invite=${encodeURIComponent(code)}`}
                  className="py-2.5 px-3 min-h-11 rounded-sm text-xs font-bold text-center btn btn-primary"
                >
                  Create Account & Join
                </Link>
                <Link
                  to={`/login?next=${encodeURIComponent(`/invite/${code}`)}`}
                  className="btn py-2.5 px-3 min-h-11 text-xs font-semibold text-center text-text"
                >
                  I Have an Account
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
