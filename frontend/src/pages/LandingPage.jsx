import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ArrowRight,
  CheckCircle2,
  Receipt,
  CreditCard,
  Share2,
  Calculator,
  Lock,
  Sparkles,
  Car,
  Utensils,
  Film,
} from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import Button from '../components/common/Button.jsx';
import AnimatedAmount from '../components/common/AnimatedAmount.jsx';
import { emitShardBurst } from '../components/effects/ParticleCanvas.jsx';
import {
  m,
  useScroll,
  useTransform,
  ScrollProgressBar,
  SpotlightCard,
  AnimatedProgressBar,
  springs,
  easings,
} from '../motion/index.js';

const DEMO_BILLS = [
  { id: 'cab', title: 'Airport Cab', person: 'Aarav', amount: 120000, icon: Car, status: 'Paid' },
  { id: 'food', title: 'Cafe & Dinner', person: 'Diya', amount: 180000, icon: Utensils, status: 'Half Paid' },
  { id: 'movie', title: 'IMAX Tickets', person: 'Rohan', amount: 90000, icon: Film, status: 'Pending' },
];

const STATUS_ORDER = ['Pending', 'Half Paid', 'Paid', 'Cleared'];

export default function LandingPage() {
  const { user } = useAuth();
  const [previewBills, setPreviewBills] = useState(DEMO_BILLS);
  const { scrollY } = useScroll();
  const orbOffset = useTransform(scrollY, [0, 500], [0, 90]);
  const previewScale = useTransform(scrollY, [0, 420], [1, 0.975]);
  const previewY = useTransform(scrollY, [0, 420], [0, 18]);

  const cycleBillStatus = (id, event) => {
    let nextStatus = 'Pending';
    setPreviewBills((prev) =>
      prev.map((bill) => {
        if (bill.id !== id) return bill;
        const nextIdx = (STATUS_ORDER.indexOf(bill.status) + 1) % STATUS_ORDER.length;
        nextStatus = STATUS_ORDER[nextIdx];
        return { ...bill, status: nextStatus };
      })
    );
    if (event) {
      const colorMap = {
        Paid: ['#10b981', '#20d6a8', '#34d399'],
        'Half Paid': ['#f59e0b', '#fbbf24'],
        Cleared: ['#8b5cf6', '#a78bfa'],
        Pending: ['#f43f5e', '#fb7185'],
      };
      emitShardBurst(event.clientX, event.clientY, {
        count: 20,
        colors: colorMap[nextStatus],
      });
    }
  };

  const previewTotals = previewBills.reduce(
    (acc, bill) => {
      acc.total += bill.amount;
      if (bill.status === 'Paid' || bill.status === 'Cleared') {
        acc.paid += bill.amount;
      } else if (bill.status === 'Half Paid') {
        acc.paid += Math.round(bill.amount / 2);
      }
      return acc;
    },
    { total: 0, paid: 0 }
  );
  const previewLeft = Math.max(0, previewTotals.total - previewTotals.paid);
  const previewPercent =
    previewTotals.total > 0 ? Math.round((previewTotals.paid / previewTotals.total) * 100) : 0;

  const statusPillClass = (status) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'Half Paid':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30';
      case 'Cleared':
        return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30';
      default:
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-background text-text flex flex-col transition-colors relative">
      <ScrollProgressBar />
      {/* Top Floating Navbar with Theme Toggle & Sign In */}
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-14 sm:pt-20 pb-16 overflow-hidden px-4 sm:px-6">
          <m.div
            style={{ y: orbOffset }}
            className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] bg-primary/15 rounded-full blur-[140px] pointer-events-none animate-float-slow"
          />
          <m.div
            style={{ y: orbOffset }}
            className="hidden sm:block absolute bottom-0 right-1/4 w-[320px] h-[320px] bg-sky-500/10 rounded-full blur-[120px] pointer-events-none animate-float-slow"
          />

          <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: easings.premium }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border text-xs text-primary font-semibold shadow-low"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Smart billing dashboard for roommates, groups & trips</span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: easings.premium }}
              className="text-4xl sm:text-6xl font-black tracking-tight text-text leading-[1.12]"
            >
              Shared expenses, <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
                crystal-clear repayments.
              </span>
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: easings.premium }}
              className="text-sm sm:text-lg text-text-muted max-w-2xl mx-auto leading-relaxed"
            >
              When roommates or friends share rent, electricity, and trip costs, tracking who paid what gets chaotic.
              Expense Splitter organizes bills by person, tracks real-time status (<strong>Paid</strong>, <strong>Half Paid</strong>, <strong>Pending</strong>),
              and lets you share private statements in one click.
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18, ease: easings.premium }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
            >
              <Link to={user ? '/dashboard' : '/register'} className="w-full sm:w-auto">
                <Button size="lg" variant="primary" fullWidth iconRight={<ArrowRight className="w-4 h-4" />}>
                  {user ? 'Go to Dashboard' : 'Get Started Free'}
                </Button>
              </Link>
              {!user && (
                <Link to="/login" className="w-full sm:w-auto">
                  <Button size="lg" variant="secondary" fullWidth>
                    Sign In to Account
                  </Button>
                </Link>
              )}
            </m.div>
          </div>

          {/* Interactive Live Preview Widget (scroll-reactive depth) */}
          <m.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            style={{ y: previewY, scale: previewScale }}
            transition={{ duration: 0.55, delay: 0.24, ease: easings.premium }}
            className="max-w-3xl mx-auto mt-12 relative z-10"
          >
            <SpotlightCard className="p-5 sm:p-6 shadow-med" hoverLift={false}>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div className="text-left">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    Interactive Preview
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-text mt-0.5">
                    Weekend Trip • Live Split Tracker
                  </h2>
                </div>
                <span className="text-xs text-text-muted">
                  Click any status pill to test live updates
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 my-4 text-left">
                <div className="p-3 rounded-xl bg-surface-raised border border-border">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted block">
                    Total
                  </span>
                  <strong className="text-sm sm:text-lg font-extrabold text-text mt-0.5 block">
                    <AnimatedAmount amount={previewTotals.total} />
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-surface-raised border border-border">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted block">
                    Paid
                  </span>
                  <strong className="text-sm sm:text-lg font-extrabold text-success mt-0.5 block">
                    <AnimatedAmount amount={previewTotals.paid} />
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-surface-raised border border-border">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted block">
                    Left
                  </span>
                  <strong
                    className={`text-sm sm:text-lg font-extrabold mt-0.5 block ${
                      previewLeft > 0 ? 'text-warning' : 'text-success'
                    }`}
                  >
                    <AnimatedAmount amount={previewLeft} />
                  </strong>
                </div>
              </div>

              <div className="space-y-1.5 mb-4">
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>Collection progress</span>
                  <span className="font-mono font-bold text-text">{previewPercent}%</span>
                </div>
                <AnimatedProgressBar percent={previewPercent} className="!mt-0" />
              </div>

              <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-background/40">
                {previewBills.map((bill) => {
                  const Icon = bill.icon;
                  return (
                    <div
                      key={bill.id}
                      className="hover-lift-row touch-pressable px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-surface-raised border border-border flex items-center justify-center text-primary shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="text-left min-w-0">
                          <strong className="text-xs sm:text-sm font-bold text-text block truncate">
                            {bill.title}
                          </strong>
                          <span className="text-xs text-text-muted">{bill.person}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono font-bold text-xs sm:text-sm text-text">
                          ₹{(bill.amount / 100).toLocaleString('en-IN')}
                        </span>
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          whileHover={{ scale: 1.04 }}
                          transition={springs.snappy}
                          onClick={(e) => cycleBillStatus(bill.id, e)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${statusPillClass(
                            bill.status
                          )}`}
                        >
                          {bill.status}
                        </m.button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SpotlightCard>
          </m.div>
        </section>

        {/* How It Works in 3 Quick Steps */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="text-center space-y-2 mb-10"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple & Fast
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              How Expense Splitter Works in 3 Easy Steps
            </h2>
            <p className="text-xs sm:text-sm text-text-muted max-w-xl mx-auto">
              Everything you need to manage your household or outing bills without stress.
            </p>
          </m.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Step 1 */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.05, ease: easings.premium }}
            >
              <SpotlightCard className="h-full p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary font-black text-sm">
                      1
                    </div>
                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                      Create Space
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-text">Create Room & Add People</h3>
                  <p className="text-xs text-text-muted leading-relaxed">
                    Start a group for your apartment, house, or trip. Add roommates by name—they don't even need an account to be included.
                  </p>
                </div>
                <div className="pt-3 border-t border-border text-xs text-text-muted flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <span>Zero signup barrier for roommates</span>
                </div>
              </SpotlightCard>
            </m.div>

            {/* Step 2 */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.12, ease: easings.premium }}
            >
              <SpotlightCard
                spotlightColor="rgba(14, 165, 233, 0.14)"
                className="h-full p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-500 font-black text-sm">
                      2
                    </div>
                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                      Add Bills
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-text">Assign Bills Individually</h3>
                  <p className="text-xs text-text-muted leading-relaxed">
                    Log rent, electricity, groceries, or Wi-Fi. Assign expenses to individual persons or split equally with exact math.
                  </p>
                </div>
                <div className="pt-3 border-t border-border text-xs text-text-muted flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>Precise calculations with zero rounding errors</span>
                </div>
              </SpotlightCard>
            </m.div>

            {/* Step 3 */}
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: 0.19, ease: easings.premium }}
            >
              <SpotlightCard
                spotlightColor="rgba(245, 158, 11, 0.14)"
                className="h-full p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-warning font-black text-sm">
                      3
                    </div>
                    <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                      Track & Share
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-text">Track Status & Share Bills</h3>
                  <p className="text-xs text-text-muted leading-relaxed">
                    Monitor <strong>Paid</strong>, <strong>Half Paid</strong>, and <strong>Pending</strong> dues. Enter payments to see remaining balances update automatically, and share private WhatsApp links.
                  </p>
                </div>
                <div className="pt-3 border-t border-border text-xs text-text-muted flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-warning shrink-0" />
                  <span>One-click WhatsApp statements & invite links</span>
                </div>
              </SpotlightCard>
            </m.div>
          </div>
        </section>

        {/* Feature Highlights Grid */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <m.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.05, ease: easings.premium }}
            >
              <SpotlightCard className="h-full p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                  <CreditCard className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-text">Full Breakdown per Person</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  See Total Share, Amount Paid, and Remaining Left to pay for each roommate at a glance, with visual progress bars.
                </p>
              </SpotlightCard>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.12, ease: easings.premium }}
            >
              <SpotlightCard
                spotlightColor="rgba(14, 165, 233, 0.14)"
                className="h-full p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-500">
                  <Calculator className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-text">Spending Charts & Insights</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Visual spending graphs over time and category donut breakdowns show where the household budget is going.
                </p>
              </SpotlightCard>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.19, ease: easings.premium }}
            >
              <SpotlightCard
                spotlightColor="rgba(168, 85, 247, 0.14)"
                className="h-full p-5 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-purple-500">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-text">Private & Transparent</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Send friends their individual read-only statement links so they can verify their bills without seeing sensitive details.
                </p>
              </SpotlightCard>
            </m.div>
          </div>
        </section>

        {/* Ready to Start CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 pt-6">
          <div className="rounded-3xl bg-surface border border-border p-8 sm:p-12 text-center space-y-5 shadow-low relative overflow-hidden">
            <div className="max-w-xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-4xl font-black text-text tracking-tight">
                Ready to manage your household bills?
              </h2>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Start tracking rent, utilities, and shared expenses cleanly today.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              {user ? (
                <Link to="/dashboard">
                  <Button size="lg" variant="primary" iconRight={<ArrowRight className="w-4 h-4" />}>
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button size="lg" variant="primary" iconRight={<ArrowRight className="w-4 h-4" />}>
                      Create Free Account
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button size="lg" variant="secondary">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-text-muted">
        Expense Splitter © {new Date().getFullYear()} — Shared Household & Expense Billing System
      </footer>
    </div>
  );
}
