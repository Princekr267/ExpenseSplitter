import React from 'react';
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
  Users,
  Split,
} from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import Button from '../components/common/Button.jsx';
import { emitShardBurst } from '../components/effects/ParticleCanvas.jsx';
import SplitSimulator from '../components/landing/SplitSimulator.jsx';
import ActivityTicker from '../components/landing/ActivityTicker.jsx';
import ChaosToggle from '../components/landing/ChaosToggle.jsx';
import {
  m,
  useScroll,
  useTransform,
  ScrollProgressBar,
  SpotlightCard,
  TiltCard,
  CountUp,
  springs,
  easings,
} from '../motion/index.js';

const STEPS = [
  {
    n: '1',
    eyebrow: 'Create Space',
    title: 'Create a room, add people',
    body: 'Start a group for your flat, house or trip. Add roommates by name — they don\u2019t need an account to be included.',
    foot: 'Zero signup barrier for roommates',
    icon: Users,
  },
  {
    n: '2',
    eyebrow: 'Add Bills',
    title: 'Assign bills, split the math',
    body: 'Log rent, electricity, groceries or Wi-Fi. Assign each bill to a person or split it equally — the ledger does the arithmetic.',
    foot: 'Exact splits, zero rounding error',
    icon: Receipt,
  },
  {
    n: '3',
    eyebrow: 'Track & Share',
    title: 'Watch it settle, share the proof',
    body: 'Paid, Half Paid, Pending, Cleared — every bill wears its status on its sleeve. Send anyone their own read-only statement in one tap.',
    foot: 'One-tap WhatsApp statements',
    icon: Share2,
  },
];

const STATS = [
  { value: 0, prefix: '₹', label: 'lost to rounding errors' },
  { value: 4, label: 'bill statuses, always visible' },
  { value: 1, suffix: ' tap', label: 'to share a statement' },
  { value: 100, suffix: '%', label: 'read-only friend links' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const orbOffset = useTransform(scrollY, [0, 500], [0, 90]);
  const previewScale = useTransform(scrollY, [0, 420], [1, 0.975]);
  const previewY = useTransform(scrollY, [0, 420], [0, 18]);

  return (
    <div className="min-h-screen bg-background text-text flex flex-col transition-colors relative">
      <ScrollProgressBar />
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-14 sm:pt-20 pb-10 overflow-hidden px-4 sm:px-6">
          {/* Single soft teal wash — ink-and-paper, no rainbow gradients. */}
          <m.div
            style={{ y: orbOffset }}
            className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] bg-primary/10 rounded-full blur-[140px] pointer-events-none animate-float-slow"
          />

          <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
            <m.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: easings.premium }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border text-xs text-primary font-semibold shadow-low"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>The living ledger for roommates, groups &amp; trips</span>
              <span className="live-dot w-1.5 h-1.5 rounded-full bg-primary text-primary" />
            </m.div>

            <m.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: easings.premium }}
              className="text-4xl sm:text-6xl font-black tracking-tight text-text leading-[1.12]"
            >
              Every rupee,
              <br className="hidden sm:inline" />{' '}
              <span className="headline-accent">accounted for.</span>
            </m.h1>

            <m.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: easings.premium }}
              className="text-sm sm:text-lg text-text-muted max-w-2xl mx-auto leading-relaxed"
            >
              Rent, electricity, trips, dinners — split them the moment they happen and
              never argue about who owes what again. Your group&rsquo;s money, written
              down in one place everyone can see.
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.18, ease: easings.premium }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
            >
              <Link to={user ? '/dashboard' : '/register'} className="w-full sm:w-auto">
                <Button size="lg" variant="primary" fullWidth iconRight={<ArrowRight className="w-4 h-4" />}>
                  {user ? 'Go to Dashboard' : 'Start Your First Ledger'}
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

          {/* Working split simulator (scroll-reactive depth) */}
          <m.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            style={{ y: previewY, scale: previewScale }}
            transition={{ duration: 0.55, delay: 0.24, ease: easings.premium }}
            className="max-w-3xl mx-auto mt-12 relative z-10"
          >
            <SplitSimulator />
          </m.div>
        </section>

        {/* Live activity ticker */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-4">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.4, ease: easings.premium }}
          >
            <ActivityTicker />
          </m.div>
        </section>

        {/* Before / after + how it works */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="text-center space-y-2 mb-8"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              From chaos to ledger
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              Stop settling up in the group chat
            </h2>
            <p className="text-xs sm:text-sm text-text-muted max-w-xl mx-auto">
              Flip the toggle. Same trip, same bills — one version lives in 47 unread
              messages, the other in a ledger.
            </p>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: easings.premium }}
          >
            <ChaosToggle />
          </m.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <m.div
                  key={step.n}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: 0.06 * i, ease: easings.premium }}
                >
                  <TiltCard className="h-full">
                    <div className="h-full rounded-2xl bg-surface border border-border shadow-low p-6 flex flex-col justify-between space-y-4 transition-colors hover:border-primary/40">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary font-black text-sm">
                            {step.n}
                          </div>
                          <span className="text-xs font-bold text-text-muted uppercase tracking-wider">
                            {step.eyebrow}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-text">{step.title}</h3>
                        <p className="text-xs text-text-muted leading-relaxed">{step.body}</p>
                      </div>
                      <div className="pt-3 border-t border-border text-xs text-text-muted flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>{step.foot}</span>
                      </div>
                    </div>
                  </TiltCard>
                </m.div>
              );
            })}
          </div>
        </section>

        {/* Count-up stats band */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {STATS.map((stat, i) => (
              <m.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.4, delay: 0.06 * i, ease: easings.premium }}
                className="rounded-2xl border border-border bg-surface shadow-low p-5 text-center"
              >
                <div className="text-3xl sm:text-4xl font-black text-text tabular-nums tracking-tight">
                  <CountUp
                    value={stat.value}
                    prefix={stat.prefix || ''}
                    suffix={stat.suffix || ''}
                  />
                </div>
                <p className="text-xs text-text-muted font-semibold mt-1.5">{stat.label}</p>
              </m.div>
            ))}
          </div>
        </section>

        {/* Feature strip — three honest promises, tilt on hover */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: CreditCard,
                title: 'Full breakdown per person',
                body: 'Total share, amount paid and what\u2019s left — for every roommate, at a glance, with progress bars that actually move.',
              },
              {
                icon: Calculator,
                title: 'Charts that draw themselves in',
                body: 'Spending over time and category breakdowns, so the household can see where the money went — not just that it went.',
              },
              {
                icon: Lock,
                title: 'Private, but verifiable',
                body: 'Each friend gets their own read-only statement link. They can check their bills without seeing anyone else\u2019s.',
              },
            ].map((feature, i) => {
              const Icon = feature.icon;
              return (
                <m.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: 0.06 * i, ease: easings.premium }}
                >
                  <TiltCard className="h-full">
                    <div className="h-full rounded-2xl bg-surface border border-border shadow-low p-5 space-y-3 transition-colors hover:border-primary/40">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-bold text-text">{feature.title}</h3>
                      <p className="text-xs text-text-muted leading-relaxed">{feature.body}</p>
                    </div>
                  </TiltCard>
                </m.div>
              );
            })}
          </div>
        </section>

        {/* Ready to Start CTA — receipt motif */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 pt-6">
          <m.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="rounded-3xl bg-surface border border-border p-8 sm:p-12 text-center space-y-5 shadow-low relative overflow-hidden"
          >
            <div className="receipt-tear absolute top-0 inset-x-0" aria-hidden="true" />
            <div className="max-w-xl mx-auto space-y-2 pt-2">
              <span className="stamp text-primary mx-auto">
                <Split className="w-3 h-3" /> Open ledger
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-text tracking-tight pt-2">
                Your next shared bill deserves a ledger, not a chat thread.
              </h2>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Start tracking rent, utilities and shared expenses cleanly today.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              {user ? (
                <Link to="/dashboard">
                  <Button
                    size="lg"
                    variant="primary"
                    iconRight={<ArrowRight className="w-4 h-4" />}
                    onClick={(e) => emitShardBurst(e.clientX, e.clientY, { count: 22 })}
                  >
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/register">
                    <Button
                      size="lg"
                      variant="primary"
                      iconRight={<ArrowRight className="w-4 h-4" />}
                      onClick={(e) => emitShardBurst(e.clientX, e.clientY, { count: 22 })}
                    >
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
          </m.div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-xs text-text-muted">
        Expense Splitter © {new Date().getFullYear()} — Shared Household &amp; Expense Billing System
      </footer>
    </div>
  );
}
