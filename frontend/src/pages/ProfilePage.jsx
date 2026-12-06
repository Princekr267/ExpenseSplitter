import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import api from '../api/client.js';
import Navbar from '../components/common/Navbar.jsx';
import AnimatedAmount from '../components/common/AnimatedAmount.jsx';
import Button from '../components/common/Button.jsx';
import { SkeletonStat, SkeletonCard } from '../components/common/Skeleton.jsx';
import { emitShardBurst } from '../components/effects/ParticleCanvas.jsx';
import {
  m,
  AnimatePresence,
  Stagger,
  AnimatedNumber,
  AnimatedProgressBar,
  SpotlightCard,
  ScrollProgressBar,
  springs,
  easings,
} from '../motion/index.js';
import { listItem } from '../motion/variants.js';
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

const AVATAR_COLORS = [
  { id: 'indigo', name: 'Indigo', bg: 'bg-indigo-500', hex: '#6366f1' },
  { id: 'emerald', name: 'Emerald', bg: 'bg-emerald-500', hex: '#10b981' },
  { id: 'violet', name: 'Violet', bg: 'bg-violet-500', hex: '#8b5cf6' },
  { id: 'rose', name: 'Rose', bg: 'bg-rose-500', hex: '#f43f5e' },
  { id: 'amber', name: 'Amber', bg: 'bg-amber-500', hex: '#f59e0b' },
  { id: 'cyan', name: 'Cyan', bg: 'bg-cyan-500', hex: '#06b6d4' },
  { id: 'blue', name: 'Blue', bg: 'bg-blue-500', hex: '#3b82f6' },
  { id: 'teal', name: 'Teal', bg: 'bg-teal-500', hex: '#14b8a6' },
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
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Export & Interactive UI states
  const [exporting, setExporting] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [activeQuickSection, setActiveQuickSection] = useState('all'); // 'all' | 'personal' | 'upi' | 'security' | 'groups'

  const getPasswordStrengthInfo = (pwd) => {
    if (!pwd) return { label: '', percent: 0, toneClass: 'bg-border' };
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

  const handleCopyUsername = async (e) => {
    if (!profileData?.user?.username) return;
    try {
      await navigator.clipboard.writeText(`@${profileData.user.username}`);
      setCopiedUsername(true);
      if (e?.clientX) emitShardBurst(e.clientX, e.clientY, { count: 14 });
      setTimeout(() => setCopiedUsername(false), 2000);
      addToast('Copied username to clipboard!', 'success');
    } catch {
      addToast('Failed to copy', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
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
        if (typeof window !== 'undefined') {
          emitShardBurst(window.innerWidth / 2, window.innerHeight * 0.35, {
            count: 22,
            colors: [selectedColorObj.hex, '#10b981', '#20d6a8'],
          });
        }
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
    if (!currentPassword) {
      addToast('Please enter your current password', 'error');
      return;
    }
    if (newPassword.length < 8) {
      addToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('New passwords do not match', 'error');
      return;
    }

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
    <div className="min-h-screen bg-background text-text flex flex-col relative">
      <ScrollProgressBar />
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {loading && !profileData ? (
          <div className="space-y-6">
            <div className="h-28 rounded-2xl skeleton-shimmer border border-border" />
            <SkeletonStat count={4} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SkeletonCard count={2} />
            </div>
          </div>
        ) : (
          <>
        {/* Profile Header Banner */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.smooth}
        >
          <SpotlightCard
            spotlightColor={`${selectedColorObj.hex}24`}
            hoverLift={false}
            className="p-6 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute -right-12 -top-12 w-48 h-48 rounded-full blur-3xl opacity-25 pointer-events-none transition-colors duration-500"
              style={{ background: selectedColorObj.hex }}
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
              <div className="flex items-center gap-4">
                {/* Dynamic Initials Avatar */}
                <m.div
                  key={`${avatarColor}-${initials}`}
                  initial={{ scale: 0.9, rotate: -4 }}
                  animate={{ scale: 1, rotate: 0 }}
                  whileHover={{ scale: 1.07, rotate: 2 }}
                  whileTap={{ scale: 0.94 }}
                  transition={springs.snappy}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-med ${selectedColorObj.bg} shrink-0 ring-4 ring-surface select-none cursor-pointer`}
                  style={{ boxShadow: `0 10px 26px ${selectedColorObj.hex}40` }}
                >
                  {initials}
                </m.div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight truncate">
                      {name || user.name || 'User Profile'}
                    </h1>
                    {user.role === 'admin' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                        <Shield className="w-3 h-3" /> Admin
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={handleCopyUsername}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-surface-raised hover:bg-surface text-text-muted hover:text-text border border-border transition-colors cursor-pointer"
                      title="Click to copy username"
                    >
                      <span>@{user.username}</span>
                      <AnimatePresence mode="wait" initial={false}>
                        {copiedUsername ? (
                          <m.span
                            key="check"
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.5, opacity: 0 }}
                          >
                            <Check className="w-3 h-3 text-emerald-500" />
                          </m.span>
                        ) : (
                          <m.span
                            key="copy"
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                          >
                            <Copy className="w-3 h-3 text-text-muted" />
                          </m.span>
                        )}
                      </AnimatePresence>
                    </m.button>
                    <span className="text-xs text-text-muted">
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

            {/* Live Section Quick-Filter Pills */}
            <div className="mt-5 pt-4 border-t border-border flex items-center gap-2 overflow-x-auto no-scrollbar">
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
                    className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                      isActive ? 'text-text' : 'text-text-muted hover:text-text hover:bg-surface-raised/60'
                    }`}
                  >
                    {isActive && (
                      <m.span
                        layoutId="profile-section-tab"
                        transition={springs.smooth}
                        className="absolute inset-0 rounded-lg bg-surface-raised border border-border -z-10"
                      />
                    )}
                    <span className="relative z-10">{sec.label}</span>
                  </button>
                );
              })}
            </div>
          </SpotlightCard>
        </m.div>

        {/* Payments Stats + Live Cashflow Bar */}
        <Stagger className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <m.div variants={listItem} whileHover={{ y: -2 }} transition={springs.snappy}>
            <SpotlightCard className="p-4 space-y-1 h-full" hoverLift={false}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-success block">
                You Receive
              </span>
              <div className="text-xl sm:text-2xl font-black text-success block font-mono">
                <AnimatedAmount amount={stats.totalOwedToMe} />
              </div>
              <span className="text-[11px] text-text-muted block">Across hosted groups</span>
            </SpotlightCard>
          </m.div>

          <m.div variants={listItem} whileHover={{ y: -2 }} transition={springs.snappy}>
            <SpotlightCard spotlightColor="rgba(244, 63, 94, 0.14)" className="p-4 space-y-1 h-full" hoverLift={false}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-danger block">
                You Pay
              </span>
              <div className="text-xl sm:text-2xl font-black text-danger block font-mono">
                <AnimatedAmount amount={stats.totalIOwe} />
              </div>
              <span className="text-[11px] text-text-muted block">Across friend groups</span>
            </SpotlightCard>
          </m.div>

          <m.div variants={listItem} whileHover={{ y: -2 }} transition={springs.snappy}>
            <SpotlightCard spotlightColor="rgba(139, 92, 246, 0.14)" className="p-4 space-y-1 h-full" hoverLift={false}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
                Pending Approvals
              </span>
              <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 block font-mono">
                <AnimatedAmount amount={stats.pendingApprovals} />
              </div>
              <span className="text-[11px] text-text-muted block">Waiting on host</span>
            </SpotlightCard>
          </m.div>

          <m.div variants={listItem} whileHover={{ y: -2 }} transition={springs.snappy}>
            <SpotlightCard className="p-4 space-y-1 h-full" hoverLift={false}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                Groups Active
              </span>
              <div className="text-xl sm:text-2xl font-black text-text block font-mono">
                <AnimatedNumber value={stats.groupsHosted + stats.linkedProfiles} />
              </div>
              <span className="text-[11px] text-text-muted block">
                {stats.groupsHosted} hosted • {stats.linkedProfiles} friend
              </span>
            </SpotlightCard>
          </m.div>
        </Stagger>

        {/* Live Net Cashflow Meter */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={springs.smooth}
          className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-low space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-text">
              <span
                className={`w-2 h-2 rounded-full animate-pulse ${
                  netFlow > 0 ? 'bg-success' : netFlow < 0 ? 'bg-danger' : 'bg-primary'
                }`}
              />
              <span>Net Ledger Standing</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold">
              <span className={netFlow > 0 ? 'text-success' : netFlow < 0 ? 'text-danger' : 'text-text-muted'}>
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
          <div className="flex items-center justify-between text-[11px] text-text-muted">
            <span>Receivable share: {receiveRatio}%</span>
            <span>Payable share: {100 - receiveRatio}%</span>
          </div>
        </m.div>

        {/* Settings Sections Grid */}
        {(activeQuickSection === 'all' || activeQuickSection === 'personal' || activeQuickSection === 'upi') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Personal Info & Preferences */}
          {(activeQuickSection === 'all' || activeQuickSection === 'personal') && (
          <m.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, ease: easings.premium }}
            className={activeQuickSection === 'personal' ? 'lg:col-span-2' : ''}
          >
          <SpotlightCard hoverLift={false} className="p-5 sm:p-6 space-y-5 h-full">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <User className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-text uppercase tracking-wider">
                Personal Information
              </h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Username (Locked & Immutable) */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Username <span className="text-text-muted font-normal">(Permanent identity)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-text-muted font-mono font-medium">
                    @
                  </span>
                  <input
                    type="text"
                    value={user.username || ''}
                    disabled
                    className="w-full bg-surface-raised/70 border border-border rounded-xl pl-7 pr-9 py-2 text-base sm:text-xs font-mono text-text-muted cursor-not-allowed"
                  />
                  <Lock className="w-3.5 h-3.5 text-text-muted absolute right-3 top-3" />
                </div>
                <p className="text-[11px] text-text-muted mt-1">
                  Usernames cannot be changed once chosen.
                </p>
              </div>

              {/* Display Name */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl px-3 py-2 text-base sm:text-xs text-text transition outline-none"
                  placeholder="Your full name"
                />
              </div>

              {/* Phone & Email (Optional for account recovery) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Phone <span className="text-text-muted font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Smartphone className="w-3.5 h-3.5 text-text-muted absolute left-3 top-3" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-text transition outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Email <span className="text-text-muted font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-text-muted absolute left-3 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. you@example.com"
                      className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-text transition outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Avatar Color Swatches */}
              <div>
                <label className="block text-xs font-semibold text-text mb-1.5">
                  Avatar Accent Color
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {AVATAR_COLORS.map((col) => (
                    <m.button
                      key={col.id}
                      type="button"
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.88 }}
                      transition={springs.snappy}
                      onClick={(e) => {
                        setAvatarColor(col.id);
                        emitShardBurst(e.clientX, e.clientY, {
                          count: 14,
                          colors: [col.hex, '#ffffff'],
                        });
                      }}
                      title={col.name}
                      className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full ${col.bg} flex items-center justify-center cursor-pointer transition-shadow ${
                        avatarColor === col.id
                          ? 'ring-2 ring-offset-2 ring-ring ring-offset-surface scale-110 shadow-low'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {avatarColor === col.id && <Check className="w-3.5 h-3.5 text-white" />}
                    </m.button>
                  ))}
                </div>
              </div>

              {/* Preferences */}
              <div className="pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Default Payment Mode
                  </label>
                  <select
                    value={defaultPaymentMode}
                    onChange={(e) => setDefaultPaymentMode(e.target.value)}
                    className="w-full bg-surface-raised border border-border rounded-xl px-3 py-2 text-base sm:text-xs text-text outline-none cursor-pointer"
                  >
                    <option value="online">Online (UPI / Bank)</option>
                    <option value="cash">Cash In-Person</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text mb-1">
                    Default Split Type
                  </label>
                  <select
                    value={defaultSplitType}
                    onChange={(e) => setDefaultSplitType(e.target.value)}
                    className="w-full bg-surface-raised border border-border rounded-xl px-3 py-2 text-base sm:text-xs text-text outline-none cursor-pointer"
                  >
                    <option value="equal">Equal Split</option>
                    <option value="exact">Exact Amount</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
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
          </SpotlightCard>
          </m.div>
          )}

          {/* 2. UPI Payment Integration & Privacy */}
          {(activeQuickSection === 'all' || activeQuickSection === 'upi') && (
          <m.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, delay: 0.06, ease: easings.premium }}
            className={activeQuickSection === 'upi' ? 'lg:col-span-2' : ''}
          >
          <SpotlightCard hoverLift={false} className="p-5 sm:p-6 space-y-5 h-full">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <CreditCard className="w-4 h-4 text-success" />
              <h2 className="text-sm font-bold text-text uppercase tracking-wider">
                UPI & Repayment Settings
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Host UPI ID <span className="text-text-muted font-normal">(VPA address)</span>
                </label>
                <div className="relative">
                  <QrCode className="w-3.5 h-3.5 text-text-muted absolute left-3 top-3" />
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. rahul@okhdfcbank or 9876543210@paytm"
                    className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs text-text transition outline-none font-mono"
                  />
                </div>
                <p className="text-[11px] text-text-muted mt-1">
                  Enables friends to pay you directly via GPay, PhonePe, or Paytm with 1 click.
                </p>
              </div>

              {/* Show UPI Spring Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-raised border border-border">
                <div className="space-y-0.5 pr-4">
                  <span className="text-xs font-bold text-text block">
                    Show UPI to Friends in Groups
                  </span>
                  <span className="text-[11px] text-text-muted block leading-tight">
                    When enabled, friends see your UPI button & WhatsApp copy reminders.
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={showUpi}
                  aria-label="Show UPI to Friends in Groups"
                  onClick={() => setShowUpi((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    showUpi ? 'bg-emerald-500 justify-end' : 'bg-border justify-start'
                  }`}
                >
                  <m.span
                    layout
                    transition={springs.snappy}
                    className="h-5 w-5 rounded-full bg-white shadow-low block"
                  />
                </button>
              </div>

              {/* Live Preview of UPI Card */}
              <div className="p-4 rounded-xl border border-dashed border-border bg-surface-raised/40 space-y-2.5 overflow-hidden">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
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
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface border border-emerald-500/30 text-xs shadow-low">
                        <div className="flex items-center gap-2 min-w-0">
                          <CreditCard className="w-4 h-4 text-success shrink-0" />
                          <div className="min-w-0">
                            <span className="font-semibold text-text block">Pay Host via UPI</span>
                            <span className="text-[11px] font-mono text-success truncate block">
                              {upiId}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded bg-emerald-500/10 text-success font-bold text-[10px] shrink-0">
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
                      className="p-3 rounded-lg bg-surface border border-border text-xs text-text-muted flex items-center gap-2"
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
          </SpotlightCard>
          </m.div>
          )}
        </div>
        )}

        {/* 3. Security, Password & Session Management */}
        {(activeQuickSection === 'all' || activeQuickSection === 'security') && (
        <m.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.3, ease: easings.premium }}
        >
        <SpotlightCard spotlightColor="rgba(245, 158, 11, 0.12)" hoverLift={false} className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-warning" />
              <h2 className="text-sm font-bold text-text uppercase tracking-wider">
                Security & Credentials
              </h2>
            </div>

            {/* Recovery Code Remaining Count */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface-raised border border-border">
              <Shield className="w-3.5 h-3.5 text-primary" />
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
            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text">Change Password</span>
                <button
                  type="button"
                  onClick={() => setShowPasswords(!showPasswords)}
                  className="text-xs text-text-muted hover:text-text inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPasswords ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPasswords ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <div>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current Password"
                  className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl px-3 py-2 text-base sm:text-xs text-text transition outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (min 8 chars)"
                  className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl px-3 py-2 text-base sm:text-xs text-text transition outline-none"
                />

                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm New Password"
                  className="w-full bg-surface-raised border border-border focus:border-ring rounded-xl px-3 py-2 text-base sm:text-xs text-text transition outline-none"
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
                          <span className="text-text-muted">Password strength</span>
                          <span className="font-bold text-text">{pwdStrength.label}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-raised overflow-hidden border border-border/50">
                          <m.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pwdStrength.percent}%` }}
                            transition={{ duration: 0.25 }}
                            className={`h-full rounded-full ${pwdStrength.toneClass}`}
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

              <p className="text-[11px] text-text-muted">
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
            <div className="space-y-4 lg:pl-6 lg:border-l lg:border-border">
              <div>
                <span className="text-xs font-bold text-text block mb-1">
                  Active Sessions & Devices
                </span>
                <p className="text-xs text-text-muted leading-relaxed">
                  If you suspect unauthorized access or logged in from a shared computer, you can invalidate all existing tokens.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-2.5">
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
        </SpotlightCard>
        </m.div>
        )}

        {/* 4. My Linked Groups List */}
        {(activeQuickSection === 'all' || activeQuickSection === 'groups') &&
          profileData?.groups &&
          profileData.groups.length > 0 && (
          <m.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3, ease: easings.premium }}
          >
          <SpotlightCard spotlightColor="rgba(14, 165, 233, 0.14)" hoverLift={false} className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Users className="w-4 h-4 text-sky-500" />
              <h2 className="text-sm font-bold text-text uppercase tracking-wider">
                My Linked Groups ({profileData.groups.length})
              </h2>
            </div>

            <Stagger className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {profileData.groups.map((g) => (
                <m.div
                  key={g.personId}
                  variants={listItem}
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  transition={springs.snappy}
                >
                  <Link
                    to={`/groups/${g.groupId}`}
                    className="p-3.5 rounded-xl bg-surface-raised hover:bg-surface border border-border hover:border-primary/40 flex items-center justify-between gap-3 transition-colors group shadow-none hover:shadow-low"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-xs text-text block truncate group-hover:text-primary transition-colors">
                        {g.groupName}
                      </span>
                      <span className="text-[11px] text-text-muted block">
                        {g.isHost ? 'Host' : g.canViewAllBills ? 'Member (Full View)' : 'Member (Own Bills)'}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary group-hover:translate-x-1 transition-all shrink-0" />
                  </Link>
                </m.div>
              ))}
            </Stagger>
          </SpotlightCard>
          </m.div>
        )}
          </>
        )}
      </main>
    </div>
  );
}
