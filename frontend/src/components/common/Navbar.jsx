import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  LogOut,
  PlusCircle,
  Shield,
  Menu,
  X,
  Users,
  LayoutDashboard,
  User,
} from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';
import AnnouncementBanner from './AnnouncementBanner.jsx';
import { RippleMark } from './RippleRings.jsx';
import { m, AnimatePresence } from 'motion/react';
import { springs } from '../../motion/tokens.js';
import { isDemoModeActive, disableDemoMode } from '../../api/client.js';

export default function Navbar({ onOpenNewGroup }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    if (isMobileMenuOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const handleLogout = async () => {
    setIsMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  // Same behaviour as the desktop "Demo Mode • Exit" button: clear the
  // demo flag and send the visitor to the real login page.
  const handleExitDemo = () => {
    setIsMobileMenuOpen(false);
    disableDemoMode();
    window.location.href = '/login';
  };

  return (
    <header className="sticky top-0 z-40 w-full transition-all duration-200 neu-raised">
      {user && <AnnouncementBanner />}
      <div
        className={`mx-auto flex items-center justify-between max-w-6xl px-4 sm:px-6 transition-all duration-200 ${
          isScrolled ? 'h-14' : 'h-16'
        }`}
      >
        {/* Brand: small ripple mark + lowercase wordmark. */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <span className="text-ink shrink-0">
            <RippleMark size={26} />
          </span>
          <span className="font-semibold text-lg tracking-tight text-text lowercase">
            expense splitter
          </span>
        </Link>

        {/* Centre links — landing page only, small grey text. */}
        {location.pathname === '/' && (
          <nav aria-label="On this page" className="hidden lg:flex items-center gap-6">
            {[
              { label: 'Try it', href: '#try-it' },
              { label: 'Statements', href: '#statement' },
              { label: 'Per person', href: '#breakdown' },
              { label: 'Proof', href: '#proof' },
              { label: 'Features', href: '#features' },
            ].map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-xs font-medium text-text-muted hover:text-text transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}

        {/* Desktop Navigation (>= md screens) */}
        <div className="hidden md:flex items-center gap-2.5 lg:gap-3">
          {/* Theme Toggle */}
          <ThemeToggle id="theme-desktop" />

          {isDemoModeActive() && (
            <button
              type="button"
              onClick={() => {
                disableDemoMode();
                window.location.href = '/login';
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-warning/[0.1] text-warning hover:bg-warning/[0.15] transition cursor-pointer"
              title="Currently viewing offline mock data. Click to reconnect to your real database account."
            >
              <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
              Demo Mode • Exit
            </button>
          )}

          {user ? (
            <>
              {onOpenNewGroup && (
                <m.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={springs.snappy}
                  onClick={onOpenNewGroup}
                  className="neu-btn neu-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  New Group
                </m.button>
              )}

              <Link
                to="/dashboard"
                aria-current={location.pathname === '/dashboard' ? 'page' : undefined}
                className={`px-2.5 lg:px-3 py-1.5 text-xs font-medium transition-colors ${
                  location.pathname === '/dashboard' || location.pathname.startsWith('/groups/')
                    ? 'text-text'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Dashboard
              </Link>

              <Link
                to="/friend"
                aria-current={location.pathname === '/friend' ? 'page' : undefined}
                className={`px-2.5 lg:px-3 py-1.5 text-xs font-medium transition-colors ${
                  location.pathname === '/friend'
                    ? 'text-text'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                Friend Passbook
              </Link>

              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold text-warning bg-warning/[0.07] hover:bg-warning/[0.12] transition-colors"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Admin
                </Link>
              )}

              <div className="h-4 w-px bg-border mx-1" />

              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1 -m-1 rounded-full transition-colors group"
                  title={`View Profile (@${user.username})`}
                >
                  <div className="neu-raised-sm w-8 h-8 rounded-full flex items-center justify-center text-text text-xs font-bold shrink-0 transition-transform">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium text-text truncate max-w-[100px] leading-tight">
                      {user.name}
                    </span>
                    {user.username && (
                      <span className="text-[10px] text-text-muted font-mono leading-none truncate max-w-[100px]">
                        @{user.username}
                      </span>
                    )}
                  </div>
                </Link>

                <m.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={springs.snappy}
                  onClick={handleLogout}
                  title="Log out"
                  aria-label="Log out"
                  className="neu-btn neu-btn-icon-sm text-text-muted hover:text-danger dark:hover:text-danger transition-colors ml-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <LogOut className="w-4 h-4" />
                </m.button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="neu-btn neu-btn-primary px-4 py-2 text-xs font-semibold"
              >
                Get started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Action Controls (< md screens) */}
        <div className="flex md:hidden items-center gap-2">
          {/* Compact Theme Cycle Button */}
          <ThemeToggle compact />

          {/* Mobile Hamburger / Close Button */}
          <m.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={springs.snappy}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMobileMenuOpen}
            className="neu-btn neu-btn-icon min-h-11 min-w-11 text-text-muted hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isMobileMenuOpen ? (
                <m.span
                  key="close-icon"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex items-center justify-center text-text"
                >
                  <X className="w-5 h-5" />
                </m.span>
              ) : (
                <m.span
                  key="menu-icon"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-center text-text"
                >
                  <Menu className="w-5 h-5" />
                </m.span>
              )}
            </AnimatePresence>
          </m.button>
        </div>
      </div>

      {/* Mobile Animated Dropdown Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <m.div
            key="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 180 }}
            className="md:hidden neu-raised overflow-hidden transition-colors"
          >
            <div className="px-4 py-4 space-y-3">
              {/* Profile Card if Logged In */}
              {user && (
                <div className="flex items-center justify-between p-3 rounded-[20px] neu-raised-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="neu-raised-sm w-10 h-10 rounded-full text-text flex items-center justify-center font-bold text-sm shrink-0">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-text truncate">{user.name}</div>
                      <div className="text-xs text-text-muted truncate">{user.email}</div>
                    </div>
                  </div>
                  {user.role === 'admin' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning/[0.1] text-warning">
                      ADMIN
                    </span>
                  )}
                </div>
              )}

              {/* Demo exit (mobile): the desktop button is hidden below
                  md, so without this a phone user in demo mode has no
                  visible way out. Same behaviour as desktop. */}
              {isDemoModeActive() && (
                <button
                  type="button"
                  onClick={handleExitDemo}
                  className="neu-btn w-full justify-center gap-2 py-2.5 px-3 min-h-[44px] text-xs font-bold text-warning cursor-pointer"
                  title="Currently viewing offline mock data. Click to reconnect to your real database account."
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
                  Demo Mode • Exit
                </button>
              )}

              {/* Navigation Links */}
              <div className="space-y-1">
                {user ? (
                  <>
                    {onOpenNewGroup && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          onOpenNewGroup();
                        }}
                        className="neu-btn neu-btn-primary w-full gap-2 px-3 py-2.5 min-h-[44px] text-xs font-bold mb-2 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>Create New Group</span>
                      </button>
                    )}

                    <Link
                      to="/dashboard"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="neu-pressable flex items-center gap-3 px-3 py-2.5 rounded-[16px] text-sm font-medium text-text transition"
                    >
                      <LayoutDashboard className="w-4 h-4 text-success shrink-0" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      to="/friend"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="neu-pressable flex items-center gap-3 px-3 py-2.5 rounded-[16px] text-sm font-medium text-text transition"
                    >
                      <Users className="w-4 h-4 text-info shrink-0" />
                      <span>Friend Passbook</span>
                    </Link>

                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="neu-pressable flex items-center gap-3 px-3 py-2.5 rounded-[16px] text-sm font-bold text-warning transition"
                      >
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>Admin Console</span>
                      </Link>
                    )}

                    <Link
                      to="/profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="neu-pressable flex items-center gap-3 px-3 py-2.5 rounded-[16px] text-sm font-medium text-text transition"
                    >
                      <User className="w-4 h-4 text-accent shrink-0" />
                      <span>My Profile</span>
                    </Link>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-text-muted font-medium">Theme:</span>
                        <ThemeToggle id="theme-drawer" />
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="neu-btn neu-btn-danger flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2 pt-1">
                    {/* Demo exit (mobile, logged out): same as above. */}
                    {isDemoModeActive() && (
                      <button
                        type="button"
                        onClick={handleExitDemo}
                        className="neu-btn w-full justify-center gap-2 py-2.5 px-3 min-h-[44px] text-xs font-bold text-warning cursor-pointer"
                        title="Currently viewing offline mock data. Click to reconnect to your real database account."
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
                        Demo Mode • Exit
                      </button>
                    )}
                    <Link
                      to="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="neu-btn w-full justify-center py-2.5 px-4 min-h-[44px] text-sm font-semibold text-text transition"
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="neu-btn neu-btn-primary w-full justify-center py-2.5 px-4 min-h-[44px] text-sm font-bold transition"
                    >
                      Get started
                    </Link>
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                      <span className="text-xs text-text-muted font-medium">Appearance:</span>
                      <ThemeToggle id="theme-drawer" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
