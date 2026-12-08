import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import { isValidEmail } from '../utils/validation.js';
import Navbar from '../components/common/Navbar.jsx';
import AnimatedAmount from '../components/common/AnimatedAmount.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import FieldError from '../components/common/FieldError.jsx';
import { Card } from '../components/common/Card.jsx';
import { SkeletonStat, SkeletonCard } from '../components/common/Skeleton.jsx';
import {
  m,
  AnimatePresence,
  AnimatedNumber,
  AnimatedProgressBar,
  springs,
} from '../motion/index.js';
import {
  User,
  Lock,
  Shield,
  CreditCard,
  KeyRound,
  Download,
  LogOut,
  Check,
  RefreshCw,
  QrCode,
  AlertCircle,
  Copy,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
  Smartphone,
  Mail,
  Sliders,
  Users,
  Building,
} from 'lucide-react';

/* Avatar colour ids are stored per user, so ids stay stable; names and
   hexes use the muted water palette. `darkText` is the initials/check
   colour in dark mode only: the theme-aware fills (bg-info/success/
   danger/warning/primary) lighten on the dark ground, so white on them
   drops to ~2.5:1 and they need dark ink; the two hardcoded dark fills
   (Mauve, Deep Water) keep white. Empty means "keep white". */
const AVATAR_COLORS = [
  { id: 'indigo', name: 'Indigo Slate', bg: 'bg-info', hex: '#5f7396', darkText: 'dark:text-[#0c141c]' },
  { id: 'emerald', name: 'Sage', bg: 'bg-success', hex: '#4e7d63', darkText: 'dark:text-[#0c141c]' },
  { id: 'violet', name: 'Mauve', bg: 'bg-[#8f5d70]', hex: '#8f5d70', darkText: '' },
  { id: 'rose', name: 'Dusty Rose', bg: 'bg-danger', hex: '#9e5656', darkText: 'dark:text-[#0c141c]' },
  { id: 'amber', name: 'Ochre', bg: 'bg-warning', hex: '#8f6f27', darkText: 'dark:text-[#0c141c]' },
  { id: 'cyan', name: 'Steel Blue', bg: 'bg-[#7a8ba0]', hex: '#7a8ba0', darkText: 'dark:text-[#0c141c]' },
  { id: 'blue', name: 'Slate Blue', bg: 'bg-accent', hex: '#5f7d99', darkText: 'dark:text-[#0c141c]' },
  { id: 'teal', name: 'Deep Water', bg: 'bg-[#34597a]', hex: '#34597a', darkText: '' },
];

export default function ProfilePage() {
  const { user: authUser, setUser: setAuthUser, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarColor, setAvatarColor] = useState('indigo');
  const [upiId, setUpiId] = useState('');
  const [showUpi, setShowUpi] = useState(false);
  const [defaultPaymentMode, setDefaultPaymentMode] = useState('online');
  const [defaultSplitType, setDefaultSplitType] = useState('equal');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Custom inline errors for the two profile forms (both are
  // `noValidate`: the browser never shows its own bubbles).
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const clearProfileError = (field) =>
    setProfileErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  const clearPasswordError = (field) =>
    setPasswordErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Export & Interactive UI states
  const [exporting, setExporting] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [activeQuickSection, setActiveQuickSection] = useState('all'); // 'all' | 'personal' | 'upi' | 'security' | 'groups'

  const getPasswordStrengthInfo = (pwd) => {
    if (!pwd) return { label: '', percent: 0, toneClass: 'bg-line' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: 'Weak', percent: 34, toneClass: 'bg-danger' };
    if (score === 2) return { label: 'Fair', percent: 68, toneClass: 'bg-warning' };
    return { label: 'Strong', percent: 100, toneClass: 'bg-success' };
  };
  const pwdStrength = getPasswordStrengthInfo(newPassword);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get('/me?includeStats=true');
      if (res.success && res.data) {
        setProfileData(res.data);
        const u = res.data.user;
        setName(u.name || '');
        setEmail(u.email || '');
        setPhone(u.phone || '');
        setAvatarColor(u.avatarColor || 'indigo');
        setUpiId(u.upiId || '');
        setShowUpi(!!u.showUpi);
        setDefaultPaymentMode(u.defaultPaymentMode || 'online');
        setDefaultSplitType(u.defaultSplitType || 'equal');
      }
    } catch (err) {
      addToast(err.message || 'Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleCopyUsername = async () => {
    if (!profileData?.user?.username) return;
    try {
      await navigator.clipboard.writeText(`@${profileData.user.username}`);
      setCopiedUsername(true);
      setTimeout(() => setCopiedUsername(false), 2000);
      addToast('Copied username to clipboard!', 'success');
    } catch {
      addToast('Failed to copy', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    // Custom validation — failures are shown inline under their field.
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Enter your full name.';
    if (email.trim() && !isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }
    setProfileErrors({});

    try {
      setSavingProfile(true);
      const payload = {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        avatarColor,
        upiId: upiId.trim() || null,
        showUpi,
        defaultPaymentMode,
        defaultSplitType,
      };

      const res = await api.patch('/me/profile', payload);
      if (res.success) {
        addToast('Profile updated successfully! ✨', 'success');
        setProfileData((prev) => ({
          ...prev,
          user: res.data,
        }));
        // Update auth context state as well
        if (setAuthUser) {
          setAuthUser((prev) => ({ ...prev, ...res.data }));
        }
      }
    } catch (err) {
      addToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.current = 'Enter your current password.';
    }
    if (!newPassword) {
      nextErrors.next = 'Choose a new password.';
    } else if (newPassword.length < 8) {
      nextErrors.next = 'New password must be at least 8 characters.';
    }
    if (!confirmPassword) {
      nextErrors.confirm = 'Repeat your new password.';
    } else if (newPassword && newPassword !== confirmPassword) {
      nextErrors.confirm = 'New passwords do not match.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      return;
    }
    setPasswordErrors({});

    try {
      setChangingPassword(true);
      const res = await api.post('/me/change-password', {
        currentPassword,
        newPassword,
      });
      if (res.success) {
        addToast('Password changed successfully! All other sessions were signed out.', 'success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      addToast(err.message || 'Failed to change password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOutAll = async () => {
    const confirm = window.confirm(
      'Are you sure you want to sign out of ALL devices? You will be signed out of this browser as well.'
    );
    if (!confirm) return;

    try {
      setSigningOutAll(true);
      await api.post('/me/sign-out-all');
      addToast('Signed out of all devices', 'success');
      await logout();
      navigate('/login');
    } catch (err) {
      addToast(err.message || 'Failed to sign out all sessions', 'error');
      setSigningOutAll(false);
    }
  };

  const handleExportData = async () => {
    try {
      setExporting(true);
      const res = await api.get('/me/export');
      if (res.success && res.data) {
        const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
          JSON.stringify(res.data, null, 2)
        )}`;
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', jsonString);
        downloadAnchor.setAttribute(
          'download',
          `expensesplitter-export-${profileData?.user?.username || 'user'}-${new Date().toISOString().slice(0, 10)}.json`
        );
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        addToast('Export downloaded successfully! 📁', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Export failed or rate limited (1 export per hour)', 'error');
    } finally {
      setExporting(false);
    }
  };

  const user = profileData?.user || authUser || {};
  const stats = profileData?.stats || {
    groupsHosted: 0,
    linkedProfiles: 0,
    totalOwedToMe: 0,
    totalIOwe: 0,
    pendingApprovals: 0,
  };

  const selectedColorObj =
    AVATAR_COLORS.find((c) => c.id === avatarColor) || AVATAR_COLORS[0];
  const initials = (name || user.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const netFlow = (stats.totalOwedToMe || 0) - (stats.totalIOwe || 0);
  const totalVolume = (stats.totalOwedToMe || 0) + (stats.totalIOwe || 0);
  const receiveRatio = totalVolume > 0 ? Math.round(((stats.totalOwedToMe || 0) / totalVolume) * 100) : 50;

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {loading && !profileData ? (
          <div className="space-y-6">
            <div className="h-28 rounded-sm skeleton-shimmer" />
            <SkeletonStat count={4} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SkeletonCard count={2} />
            </div>
          </div>
        ) : (
          <>
        {/* Profile Header Banner */}
        <Card elevation="low" className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                {/* Dynamic Initials Avatar */}
                <div
                  className={`w-16 h-16 rounded-sm flex items-center justify-center font-semibold text-xl text-white ${selectedColorObj.darkText} border border-line ${selectedColorObj.bg} shrink-0 select-none transition-colors duration-200`}
                >
                  {initials}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-semibold text-text tracking-tight truncate">
                      {name || user.name || 'User Profile'}
                    </h1>
                    {user.role === 'admin' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-bold border border-line bg-surface text-warning">
                        <Shield className="w-3 h-3" /> Admin
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCopyUsername}
                      className="btn inline-flex items-center gap-1.5 px-2.5 py-1 min-h-11 sm:min-h-[30px] text-xs font-mono font-semibold text-muted hover:text-text cursor-pointer"
                      title="Click to copy username"
                    >
                      <span>@{user.username}</span>
                      {copiedUsername ? (
                        <Check className="w-3 h-3 text-success" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted" />
                      )}
                    </button>
                    <span className="text-xs text-muted">
                      Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'recently'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={exporting}
                  onClick={handleExportData}
                  iconLeft={<Download className="w-3.5 h-3.5" />}
                >
                  {exporting ? 'Exporting...' : 'Export Data (JSON)'}
                </Button>
              </div>
            </div>

            {/* Section Filter Pills */}
            <div className="mt-5 pt-4 border-t border-line inline-flex items-center gap-1 rounded-sm border border-line bg-surface-2 p-1 overflow-x-auto no-scrollbar max-w-full">
              {[
                { id: 'all', label: 'All Sections' },
                { id: 'personal', label: 'Personal Info' },
                { id: 'upi', label: 'UPI & Repayments' },
                { id: 'security', label: 'Security' },
                ...(profileData?.groups?.length ? [{ id: 'groups', label: `Groups (${profileData.groups.length})` }] : []),
              ].map((sec) => {
                const isActive = activeQuickSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveQuickSection(sec.id)}
                    className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs shrink-0 cursor-pointer ${
                      isActive ? '!bg-accent !text-accent-ink' : ''
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
        </Card>

        {/* Payments Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="stat-card space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-success block">
              You Receive
            </span>
            <div className="text-xl sm:text-2xl font-semibold text-success block font-mono">
              <AnimatedAmount amount={stats.totalOwedToMe} />
            </div>
            <span className="text-[11px] text-muted block">Across hosted groups</span>
          </div>

          <div className="stat-card space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-danger block">
              You Pay
            </span>
            <div className="text-xl sm:text-2xl font-semibold text-danger block font-mono">
              <AnimatedAmount amount={stats.totalIOwe} />
            </div>
            <span className="text-[11px] text-muted block">Across friend groups</span>
          </div>

          <div className="stat-card space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-info block">
              Pending Approvals
            </span>
            <div className="text-xl sm:text-2xl font-semibold text-info block font-mono">
              <AnimatedAmount amount={stats.pendingApprovals} />
            </div>
            <span className="text-[11px] text-muted block">Waiting on host</span>
          </div>

          <div className="stat-card space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
              Groups Active
            </span>
            <div className="text-xl sm:text-2xl font-semibold text-text block font-mono">
              <AnimatedNumber value={stats.groupsHosted + stats.linkedProfiles} />
            </div>
            <span className="text-[11px] text-muted block">
              {stats.groupsHosted} hosted • {stats.linkedProfiles} friend
            </span>
          </div>
        </div>

        {/* Net Ledger Standing */}
        <Card elevation="low" className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-text">Net Ledger Standing</span>
            <div className="flex items-center gap-2 text-xs font-mono font-bold">
              <span className={netFlow > 0 ? 'text-success' : netFlow < 0 ? 'text-danger' : 'text-muted'}>
                {netFlow > 0 ? 'Net + ' : netFlow < 0 ? 'Net - ' : 'Balanced '}
                <AnimatedAmount amount={Math.abs(netFlow)} />
              </span>
            </div>
          </div>
          <AnimatedProgressBar
            percent={receiveRatio}
            tone={netFlow < 0 ? 'amber' : 'primary'}
            className="!mt-0"
          />
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>Receivable share: {receiveRatio}%</span>
            <span>Payable share: {100 - receiveRatio}%</span>
          </div>
        </Card>

        {/* Settings Sections Grid */}
        {(activeQuickSection === 'all' || activeQuickSection === 'personal' || activeQuickSection === 'upi') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Personal Info & Preferences */}
          {(activeQuickSection === 'all' || activeQuickSection === 'personal') && (
          <div className={activeQuickSection === 'personal' ? 'lg:col-span-2' : ''}>
          <Card elevation="low" className="p-5 sm:p-6 space-y-5 h-full">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <User className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-semibold text-text uppercase tracking-wider">
                Personal Information
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
              {/* Username (Locked & Immutable) */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Username <span className="text-muted font-normal">(Permanent identity)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-muted font-mono font-medium">
                    @
                  </span>
                  <input
                    type="text"
                    value={user.username || ''}
                    disabled
                    className="w-full input-hard pl-7 pr-9 py-2 text-base sm:text-xs font-mono text-muted cursor-not-allowed disabled:opacity-60"
                  />
                  <Lock className="w-3.5 h-3.5 text-muted absolute right-3 top-3" />
                </div>
                <p className="text-[11px] text-muted mt-1">
                  Usernames cannot be changed once chosen.
                </p>
              </div>

              {/* Display Name */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Full Name <span className="text-danger">*</span>
                </label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearProfileError('name');
                  }}
                  error={profileErrors.name}
                  placeholder="Your full name"
                />
              </div>

              {/* Phone & Email (Optional for account recovery) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Phone <span className="text-muted font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Smartphone className="w-3.5 h-3.5 text-muted absolute left-3 top-3" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full input-hard pl-9 pr-3 py-2 text-base sm:text-xs text-text font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Email <span className="text-muted font-normal">(Optional)</span>
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearProfileError('email');
                    }}
                    error={profileErrors.email}
                    leftIcon={<Mail className="w-3.5 h-3.5" />}
                    placeholder="e.g. you@example.com"
                  />
                </div>
              </div>

              {/* Avatar Color Swatches */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1.5">
                  Avatar Accent Color
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {AVATAR_COLORS.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setAvatarColor(col.id)}
                      title={col.name}
                      className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full ${col.bg} flex items-center justify-center cursor-pointer transition-transform ${
                        avatarColor === col.id
                          ? 'ring-2 ring-offset-2 ring-ring ring-offset-surface scale-110 border border-line'
                          : 'opacity-75 hover:opacity-100 hover:scale-105'
                      }`}
                    >
                      {avatarColor === col.id && <Check className={`w-3.5 h-3.5 text-white ${col.darkText}`} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preferences */}
              <div className="pt-3 border-t border-line grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Default Payment Mode
                  </label>
                  <Dropdown
                    value={defaultPaymentMode}
                    onChange={setDefaultPaymentMode}
                    options={[
                      { value: 'online', label: 'Online (UPI / Bank)' },
                      { value: 'cash', label: 'Cash In-Person' },
                    ]}
                    ariaLabel="Default payment mode"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Default Split Type
                  </label>
                  <Dropdown
                    value={defaultSplitType}
                    onChange={setDefaultSplitType}
                    options={[
                      { value: 'equal', label: 'Equal Split' },
                      { value: 'exact', label: 'Exact Amount' },
                      { value: 'percentage', label: 'Percentage (%)' },
                    ]}
                    ariaLabel="Default split type"
                  />
                </div>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </Card>
          </div>
          )}

          {/* 2. UPI Payment Integration & Privacy */}
          {(activeQuickSection === 'all' || activeQuickSection === 'upi') && (
          <div className={activeQuickSection === 'upi' ? 'lg:col-span-2' : ''}>
          <Card elevation="low" className="p-5 sm:p-6 space-y-5 h-full">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <CreditCard className="w-4 h-4 text-success" />
              <h2 className="text-sm font-semibold text-text uppercase tracking-wider">
                UPI & Repayment Settings
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Host UPI ID <span className="text-muted font-normal">(VPA address)</span>
                </label>
                <div className="relative">
                  <QrCode className="w-3.5 h-3.5 text-muted absolute left-3 top-3" />
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. rahul@okhdfcbank or 9876543210@paytm"
                    className="w-full input-hard pl-9 pr-3 py-2 text-base sm:text-xs text-text font-mono"
                  />
                </div>
                <p className="text-[11px] text-muted mt-1">
                  Enables friends to pay you directly via GPay, PhonePe, or Paytm with 1 click.
                </p>
              </div>

              {/* Show UPI Spring Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-sm border border-line bg-surface">
                <div className="space-y-0.5 pr-4">
                  <span className="text-xs font-bold text-text block">
                    Show UPI to Friends in Groups
                  </span>
                  <span className="text-[11px] text-muted block leading-tight">
                    When enabled, friends see your UPI button & WhatsApp copy reminders.
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={showUpi}
                  aria-label="Show UPI to Friends in Groups"
                  onClick={() => setShowUpi((prev) => !prev)}
                  className={`relative h-[30px] w-[52px] shrink-0 rounded-sm border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${showUpi ? 'bg-accent border-accent' : 'border-line bg-surface-2'}`}
                >
                  <span className={`absolute left-[3px] top-[3px] grid h-6 w-6 place-items-center rounded-sm border border-line bg-surface shadow-hard transition-transform duration-200 ${showUpi ? 'translate-x-[22px]' : 'translate-x-0'}`} />
                </button>
              </div>

              {/* Live Preview of UPI Card */}
              <div className="p-4 rounded-sm border border-line bg-surface-2 space-y-2.5 overflow-hidden">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
                  Friend View Live Preview
                </span>
                <AnimatePresence mode="wait">
                  {showUpi && upiId ? (
                    <m.div
                      key="upi-visible"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={springs.snappy}
                      className="space-y-2"
                    >
                      <div className="flex items-center justify-between p-2.5 rounded-sm border border-line bg-surface text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <CreditCard className="w-4 h-4 text-success shrink-0" />
                          <div className="min-w-0">
                            <span className="font-semibold text-text block">Pay Host via UPI</span>
                            <span className="text-[11px] font-mono text-success truncate block">
                              {upiId}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded border border-line bg-surface-2 text-success font-bold text-[10px] shrink-0">
                          Pay with UPI App
                        </span>
                      </div>
                      <p className="text-[11px] text-success flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" /> Visible to friends in their passbooks and copy messages
                      </p>
                    </m.div>
                  ) : (
                    <m.div
                      key="upi-hidden"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={springs.snappy}
                      className="p-3 rounded-sm border border-line bg-surface text-xs text-muted flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-warning shrink-0" />
                      <span>
                        UPI is currently <strong>hidden</strong>. Friends will only see cash or general repayment reminders.
                      </span>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleSaveProfile}
                loading={savingProfile}
              >
                {savingProfile ? 'Saving...' : 'Update Payment Settings'}
              </Button>
            </div>
          </Card>
          </div>
          )}
        </div>
        )}

        {/* 3. Security, Password & Session Management */}
        {(activeQuickSection === 'all' || activeQuickSection === 'security') && (
        <Card elevation="low" className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-line flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-warning" />
              <h2 className="text-sm font-semibold text-text uppercase tracking-wider">
                Security & Credentials
              </h2>
            </div>

            {/* Recovery Code Remaining Count */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-semibold border border-line bg-surface">
              <Shield className="w-3.5 h-3.5 text-accent" />
              <span>
                Recovery Codes:{' '}
                <strong className="text-text font-bold font-mono">
                  {profileData?.recoveryCodesRemaining ?? 'N/A'} remaining
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Change Password Form */}
            <form onSubmit={handleChangePassword} noValidate className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text">Change Password</span>
                <button
                  type="button"
                  onClick={() => setShowPasswords(!showPasswords)}
                  className="text-xs text-muted hover:text-text inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPasswords ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <div>
                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    clearPasswordError('current');
                  }}
                  error={passwordErrors.current}
                  placeholder="Current Password"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearPasswordError('next');
                    clearPasswordError('confirm');
                  }}
                  error={passwordErrors.next}
                  placeholder="New Password (min 8 chars)"
                />

                <Input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearPasswordError('confirm');
                  }}
                  error={passwordErrors.confirm}
                  placeholder="Confirm New Password"
                />
              </div>

              {/* Live Password Strength & Match Feedback */}
              <AnimatePresence>
                {(newPassword || confirmPassword) && (
                  <m.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5 overflow-hidden"
                  >
                    {newPassword && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted">Password strength</span>
                          <span className="font-bold text-text">{pwdStrength.label}</span>
                        </div>
                        <div className="h-1.5 rounded-sm border border-line bg-surface-2 overflow-hidden">
                          <m.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pwdStrength.percent}%` }}
                            transition={{ duration: 0.25 }}
                            className={`h-full rounded-sm ${pwdStrength.toneClass}`}
                          />
                        </div>
                      </div>
                    )}
                    {confirmPassword && (
                      <p
                        className={`text-[11px] font-medium flex items-center gap-1 ${
                          newPassword === confirmPassword ? 'text-success' : 'text-danger'
                        }`}
                      >
                        {newPassword === confirmPassword ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Passwords match
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3 h-3" /> Passwords do not match yet
                          </>
                        )}
                      </p>
                    )}
                  </m.div>
                )}
              </AnimatePresence>

              <p className="text-[11px] text-muted">
                Changing your password automatically terminates sessions on any other devices.
              </p>

              <Button
                type="submit"
                variant="secondary"
                size="sm"
                loading={changingPassword}
              >
                {changingPassword ? 'Updating...' : 'Change Password'}
              </Button>
            </form>

            {/* Session Management & Danger Actions */}
            <div className="space-y-4 lg:pl-6 lg:border-l lg:border-line">
              <div>
                <span className="text-xs font-bold text-text block mb-1">
                  Active Sessions & Devices
                </span>
                <p className="text-xs text-muted leading-relaxed">
                  If you suspect unauthorized access or logged in from a shared computer, you can invalidate all existing tokens.
                </p>
              </div>

              <div className="p-3.5 rounded-sm border border-line bg-surface-2 space-y-2.5">
                <div className="flex items-start gap-2 text-xs text-danger">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Signing out of all devices immediately invalidates all active session cookies.
                  </span>
                </div>

                <Button
                  type="button"
                  variant="danger"
                  size="xs"
                  onClick={handleSignOutAll}
                  loading={signingOutAll}
                  iconLeft={<LogOut className="w-3.5 h-3.5" />}
                >
                  {signingOutAll ? 'Signing out...' : 'Sign Out of All Devices'}
                </Button>
              </div>
            </div>
          </div>
        </Card>
        )}

        {/* 4. My Linked Groups List */}
        {(activeQuickSection === 'all' || activeQuickSection === 'groups') &&
          profileData?.groups &&
          profileData.groups.length > 0 && (
          <Card elevation="low" className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <Users className="w-4 h-4 text-info" />
              <h2 className="text-sm font-semibold text-text uppercase tracking-wider">
                My Linked Groups ({profileData.groups.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {profileData.groups.map((g) => (
                  <Link
                    key={g.personId}
                    to={`/groups/${g.groupId}`}
                    className="p-3.5 rounded-sm border border-line bg-surface transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-xs text-text block truncate group-hover:text-accent transition-colors">
                        {g.groupName}
                      </span>
                      <span className="text-[11px] text-muted block">
                        {g.isHost ? 'Host' : g.canViewAllBills ? 'Member (Full View)' : 'Member (Own Bills)'}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
              ))}
            </div>
          </Card>
        )}
          </>
        )}
      </main>
    </div>
  );
}
