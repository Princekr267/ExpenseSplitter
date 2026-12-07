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
import { Card } from '../components/common/Card.jsx';
import AnimatedAmount from '../components/common/AnimatedAmount.jsx';
import { AnimatedProgressBar } from '../motion/index.js';

const DEMO_BILLS = [
  { id: 'cab', title: 'Airport Cab', person: 'Aarav', amount: 120000, icon: Car, status: 'Paid' },
  { id: 'food', title: 'Cafe & Dinner', person: 'Diya', amount: 180000, icon: Utensils, status: 'Half Paid' },
  { id: 'movie', title: 'IMAX Tickets', person: 'Rohan', amount: 90000, icon: Film, status: 'Pending' },
];

const STATUS_ORDER = ['Pending', 'Half Paid', 'Paid', 'Cleared'];

export default function LandingPage() {
  const { user } = useAuth();
  const [previewBills, setPreviewBills] = useState(DEMO_BILLS);

  const cycleBillStatus = (id) => {
    setPreviewBills((prev) =>
      prev.map((bill) => {
        if (bill.id !== id) return bill;
        const nextIdx = (STATUS_ORDER.indexOf(bill.status) + 1) % STATUS_ORDER.length;
        return { ...bill, status: STATUS_ORDER[nextIdx] };
      })
    );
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
    <div className="min-h-screen bg-background text-text flex flex-col transition-colors">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-14 sm:pt-20 pb-14 px-4 sm:px-6">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border text-xs text-primary font-semibold shadow-low">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Smart billing dashboard for roommates, groups & trips</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-text leading-[1.15]">
              Shared expenses, <br className="hidden sm:inline" />
              <span className="text-primary">crystal-clear repayments.</span>
            </h1>

            <p className="text-sm sm:text-base text-text-muted max-w-2xl mx-auto leading-relaxed">
              When roommates or friends share rent, electricity, and trip costs, tracking who paid what gets chaotic.
              Expense Splitter organizes bills by person, tracks real-time status (<strong>Paid</strong>, <strong>Half Paid</strong>, <strong>Pending</strong>),
              and lets you share private statements in one click.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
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
            </div>
          </div>

          {/* Interactive Live Preview Widget */}
          <div className="max-w-3xl mx-auto mt-12">
            <Card elevation="low" className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                <div className="text-left">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                    Interactive Preview
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-text mt-0.5">
                    Weekend Trip • Live Split Tracker
                  </h2>
                </div>
                <span className="text-xs text-text-muted">
                  Click any status pill to preview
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
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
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
                        <button
                          type="button"
                          onClick={() => cycleBillStatus(bill.id)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${statusPillClass(
                            bill.status
                          )}`}
                        >
                          {bill.status}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </section>

        {/* How It Works in 3 Quick Steps */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="text-center space-y-2 mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Simple & Fast
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
              How Expense Splitter Works in 3 Easy Steps
            </h2>
            <p className="text-xs sm:text-sm text-text-muted max-w-xl mx-auto">
              Everything you need to manage your household or outing bills without stress.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card elevation="low" className="h-full p-6 flex flex-col justify-between space-y-4">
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
            </Card>

            <Card elevation="low" className="h-full p-6 flex flex-col justify-between space-y-4">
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
            </Card>

            <Card elevation="low" className="h-full p-6 flex flex-col justify-between space-y-4">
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
            </Card>
          </div>
        </section>

        {/* Feature Highlights Grid */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Card className="h-full p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-text">Full Breakdown per Person</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                See Total Share, Amount Paid, and Remaining Left to pay for each roommate at a glance, with visual progress bars.
              </p>
            </Card>

            <Card className="h-full p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-500">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-text">Spending Charts & Insights</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Visual spending graphs over time and category donut breakdowns show where the household budget is going.
              </p>
            </Card>

            <Card className="h-full p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-center text-purple-500">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-text">Private & Transparent</h3>
              <p className="text-xs text-text-muted leading-relaxed">
                Send friends their individual read-only statement links so they can verify their bills without seeing sensitive details.
              </p>
            </Card>
          </div>
        </section>

        {/* Ready to Start CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 pt-6">
          <div className="rounded-3xl bg-surface border border-border p-8 sm:p-12 text-center space-y-5 shadow-low">
            <div className="max-w-xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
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
