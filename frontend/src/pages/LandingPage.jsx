import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ArrowRight, MessageCircle, Rows3 } from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import Button from '../components/common/Button.jsx';
import SplitSimulator from '../components/landing/SplitSimulator.jsx';
import ActivityTicker from '../components/landing/ActivityTicker.jsx';
import ChaosToggle from '../components/landing/ChaosToggle.jsx';
import WhatsAppStatement from '../components/landing/WhatsAppStatement.jsx';
import PersonBreakdown from '../components/landing/PersonBreakdown.jsx';
import {
  m,
  useScroll,
  useTransform,
  ScrollProgressBar,
  CountUp,
  easings,
} from '../motion/index.js';

/* The three bills in the hero ledger excerpt match the simulator seeds,
   so the page tells one coherent story. */
const HERO_LEDGER = [
  { title: 'Rent', amount: '₹12,000', who: 'Aarav paid', share: '₹4,000 each', status: 'Paid', tone: 'text-success' },
  { title: 'Electricity', amount: '₹1,850', who: 'Diya paid half so far', share: '₹617 each', status: 'Half Paid', tone: 'text-warning' },
  { title: 'Goa cab', amount: '₹900', who: 'Rohan hasn’t paid yet', share: '₹300 each', status: 'Pending', tone: 'text-danger' },
];

const LEDGER_FACTS = [
  { value: 0, prefix: '₹', label: 'lost to rounding. Every split is exact to the paisa.' },
  { value: 4, label: 'statuses on every bill. Pending, Half Paid, Paid, Cleared.' },
  { value: 100, suffix: '%', label: 'read-only friend links. They see their numbers, nothing else.' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const previewScale = useTransform(scrollY, [0, 420], [1, 0.99]);
  const previewY = useTransform(scrollY, [0, 420], [0, 10]);

  return (
    <div className="landing-soft min-h-screen bg-background text-text flex flex-col transition-colors relative">
      <ScrollProgressBar />
      <Navbar />

      <main className="flex-1">
        {/* Hero — asymmetric: concrete copy left, working simulator right. */}
        <section className="section-wash relative pt-12 sm:pt-16 pb-10 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start relative z-10">
            {/* Copy column */}
            <div className="lg:col-span-5 space-y-6 pt-2 relative">
              {/* One quiet ripple: a drop lands, three thin rings spread.
                  The motif appears here and nowhere else on the page. */}
              <m.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.9, delay: 0.35, ease: easings.premium }}
                className="pointer-events-none absolute -top-6 -right-2 hidden sm:block text-primary"
              >
                <svg width="180" height="180" viewBox="0 0 180 180" fill="none">
                  <circle cx="90" cy="90" r="26" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
                  <circle cx="90" cy="90" r="54" stroke="currentColor" strokeOpacity="0.13" strokeWidth="1" />
                  <circle cx="90" cy="90" r="82" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
                  <circle cx="90" cy="90" r="4" fill="currentColor" fillOpacity="0.45" />
                </svg>
              </m.div>
              <m.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: easings.premium }}
                className="flex items-center gap-3"
              >
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Shared bills, written down
                </span>
                <span className="h-px w-12 bg-primary/50" aria-hidden="true" />
              </m.div>

              <m.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.06, ease: easings.premium }}
                className="text-4xl sm:text-5xl font-black tracking-tight text-text leading-[1.15]"
              >
                The cab was ₹1,200.
                <br />
                <span className="headline-accent">Diya paid.</span> Everyone else forgot.
              </m.h1>

              <m.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: easings.premium }}
                className="text-sm sm:text-base text-text-muted max-w-lg leading-relaxed"
              >
                Expense Splitter writes every shared bill down the moment it happens —
                who paid, who owes what, and how much is left. Then it sends each person
                their own statement on WhatsApp, so the group chat can go back to arguing
                about dinner.
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.18, ease: easings.premium }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
              >
                <Link to={user ? '/dashboard' : '/register'} className="w-full sm:w-auto">
                  <Button size="lg" variant="primary" fullWidth iconRight={<ArrowRight className="w-4 h-4" />}>
                    {user ? 'Go to Dashboard' : 'Start Your Ledger'}
                  </Button>
                </Link>
                {!user && (
                  <Link to="/login" className="w-full sm:w-auto">
                    <Button size="lg" variant="secondary" fullWidth>
                      Sign In
                    </Button>
                  </Link>
                )}
              </m.div>
              {!user && (
                <p className="text-xs text-text-muted">
                  Free to start. Your roommates don&rsquo;t need an account.
                </p>
              )}

              {/* Ledger excerpt — the same three bills the simulator holds. */}
              <m.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: easings.premium }}
                className="ledger-paper rounded-2xl border border-border px-4 py-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted pb-2">
                  Flat 402 — this month so far
                </p>
                <ul className="divide-y divide-border">
                  {HERO_LEDGER.map((row) => (
                    <li key={row.title} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0">
                        <strong className="font-bold text-text block truncate">{row.title} · {row.amount}</strong>
                        <span className="text-xs text-text-muted">{row.who} — {row.share}</span>
                      </span>
                      <span className={`text-xs font-bold shrink-0 ${row.tone}`}>{row.status}</span>
                    </li>
                  ))}
                </ul>
              </m.div>
            </div>

            {/* Simulator column */}
            <m.div
              id="try-it"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              style={{ y: previewY, scale: previewScale }}
              transition={{ duration: 0.5, delay: 0.24, ease: easings.premium }}
              className="lg:col-span-7 relative z-10 scroll-mt-24"
            >
              <SplitSimulator />
              <p className="text-xs text-text-muted mt-3 text-center">
                That&rsquo;s a real split, not a screenshot. Type an amount, tap the people, add it.
              </p>
            </m.div>
          </div>
        </section>

        {/* Live activity — full-bleed ledger strip. */}
        <section id="live" className="border-y border-border bg-surface/60 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <m.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, ease: easings.premium }}
            >
              <ActivityTicker />
            </m.div>
          </div>
        </section>

        {/* Before / after */}
        <section id="before-after" className="section-wash max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 scroll-mt-24">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="space-y-2 mb-8"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              The before and after
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              Stop settling up in the group chat
            </h2>
            <p className="text-sm text-text-muted max-w-xl leading-relaxed">
              Same trip, same bills. Flip the toggle and see the difference between
              47 unread messages and one ledger.
            </p>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: easings.premium }}
          >
            <ChaosToggle />
          </m.div>
        </section>

        {/* WhatsApp statement — copy left, phone mock right. */}
        <section id="statement" className="border-y border-border bg-surface/60 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <m.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: easings.premium }}
              className="space-y-4"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Statements
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight leading-tight">
                No one opens a spreadsheet to check what they owe.
              </h2>
              <p className="text-sm sm:text-base text-text-muted leading-relaxed max-w-lg">
                Diya doesn&rsquo;t log in anywhere. She gets a message with her numbers
                and nothing else. When a bill changes, the statement updates and goes
                out again.
              </p>
              <ul className="space-y-2.5 pt-1">
                {[
                  'Each person sees only their own share — never anyone else’s.',
                  'No account needed for roommates. The message is the whole thing.',
                  'Send it again any time a bill moves. The numbers are always current.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-text">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: easings.premium }}
            >
              <WhatsAppStatement />
            </m.div>
          </div>
        </section>

        {/* Per-person breakdown — ledger rows, not cards. */}
        <section id="breakdown" className="section-wash max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 scroll-mt-24">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="space-y-2 mb-8"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-2">
              <Rows3 className="w-4 h-4" />
              Per person
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              One row per person. The maths is already done.
            </h2>
            <p className="text-sm text-text-muted max-w-xl leading-relaxed">
              Flat 402, November. Four bills, three people, no calculator.
              Aarav paid the most, so the ledger says the others owe him — not the
              other way round.
            </p>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: easings.premium }}
          >
            <PersonBreakdown />
          </m.div>
        </section>

        {/* Ledger facts — a ruled strip, not four identical cards. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="border-y border-border divide-y sm:divide-y-0 sm:grid sm:grid-cols-3 sm:divide-x divide-border">
            {LEDGER_FACTS.map((fact, i) => (
              <m.div
                key={fact.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.4, delay: 0.06 * i, ease: easings.premium }}
                className="py-5 sm:px-6 first:pl-0 last:pr-0 text-center sm:text-left"
              >
                <div className="text-3xl sm:text-4xl font-black text-text tabular-nums tracking-tight">
                  <CountUp
                    value={fact.value}
                    prefix={fact.prefix || ''}
                    suffix={fact.suffix || ''}
                    duration={1.4}
                  />
                </div>
                <p className="text-xs text-text-muted font-semibold mt-1.5 max-w-[240px] mx-auto sm:mx-0">
                  {fact.label}
                </p>
              </m.div>
            ))}
          </div>
        </section>

        {/* Closing line — plain text, no card, no restated hero. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border pt-8">
            <p className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              Your next bill is coming. Write it down this time.
            </p>
            <Link to={user ? '/dashboard' : '/register'} className="shrink-0">
              <Button size="lg" variant="primary" iconRight={<ArrowRight className="w-4 h-4" />}>
                {user ? 'Go to Dashboard' : 'Start Your Ledger'}
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Real footer — only routes that exist, plus anchors to this page. */}
      <footer className="border-t border-border bg-surface/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2">
            <p className="text-base font-black text-text">Expense Splitter</p>
            <p className="text-xs text-text-muted leading-relaxed max-w-[260px]">
              The ledger for shared living — rent, trips, dinners, and everything
              your group splits.
            </p>
          </div>
          <nav aria-label="Product">
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">Product</p>
            <ul className="space-y-1">
              {[
                { label: 'Start your ledger', to: '/register' },
                { label: 'Sign in', to: '/login' },
                { label: 'Dashboard', to: '/dashboard' },
                { label: 'Your profile', to: '/profile' },
              ].map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="inline-flex items-center min-h-[44px] sm:min-h-0 text-sm text-text hover:text-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="On this page">
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">On this page</p>
            <ul className="space-y-1">
              {[
                { label: 'Try the simulator', href: '#try-it' },
                { label: 'Live activity', href: '#live' },
                { label: 'Before & after', href: '#before-after' },
                { label: 'WhatsApp statement', href: '#statement' },
                { label: 'Per-person breakdown', href: '#breakdown' },
              ].map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="inline-flex items-center min-h-[44px] sm:min-h-0 text-sm text-text hover:text-primary transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Help">
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">Help</p>
            <ul className="space-y-1">
              <li>
                <Link to="/forgot-password" className="inline-flex items-center min-h-[44px] sm:min-h-0 text-sm text-text hover:text-primary transition-colors">
                  Forgot password
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-muted">
            <span>Expense Splitter © {new Date().getFullYear()} — Made for roommates, flatmates and trip groups.</span>
            <span>No spreadsheets were harmed.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
