import React, { useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import {
  Car,
  Utensils,
  Film,
  Plus,
  Users,
  Receipt,
  ShoppingBag,
  Coffee,
  Plane,
  Home,
  Zap,
} from 'lucide-react';
import { emitShardBurst } from '../effects/ParticleCanvas.jsx';
import AnimatedAmount from '../common/AnimatedAmount.jsx';
import {
  AnimatedNumber,
  AnimatedProgressBar,
  SpotlightCard,
  springs,
  easings,
} from '../../motion/index.js';

const PEOPLE = [
  { id: 'aarav', name: 'Aarav', color: '#08b98d' },
  { id: 'diya', name: 'Diya', color: '#d97706' },
  { id: 'rohan', name: 'Rohan', color: '#0284c7' },
  { id: 'meera', name: 'Meera', color: '#db2777' },
];

const STATUS_ORDER = ['Pending', 'Half Paid', 'Paid', 'Cleared'];

/* Seeds match the hero ledger excerpt, so the page tells one story. */
const SEED_BILLS = [
  { id: 'rent', title: 'Rent', person: 'Aarav', amount: 12000, icon: Home, status: 'Paid' },
  { id: 'electricity', title: 'Electricity', person: 'Diya', amount: 1850, icon: Zap, status: 'Half Paid' },
  { id: 'goa-cab', title: 'Goa Cab', person: 'Rohan', amount: 900, icon: Car, status: 'Pending' },
];

// Rotating icons for bills the visitor adds.
const ADDED_ICONS = [ShoppingBag, Coffee, Plane, Utensils, Car, Film];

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

const statusBurstColors = {
  Paid: ['#10b981', '#20d6a8', '#34d399'],
  'Half Paid': ['#f59e0b', '#fbbf24'],
  Cleared: ['#8b5cf6', '#a78bfa'],
  Pending: ['#f43f5e', '#fb7185'],
};

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * Working mini split simulator: type an amount, pick who shares it, see
 * the per-person share animate live, then add it to the demo ledger.
 * Everything here is local demo state — no API calls.
 */
export default function SplitSimulator() {
  const [bills, setBills] = useState(SEED_BILLS);
  const [amount, setAmount] = useState('1200');
  const [title, setTitle] = useState('Airport Cab');
  const [selected, setSelected] = useState(['aarav', 'diya', 'rohan']);
  const [addedCount, setAddedCount] = useState(0);
  const addBtnRef = useRef(null);

  const amountNum = Math.max(0, parseInt(String(amount).replace(/[^0-9]/g, ''), 10) || 0);
  const share = selected.length > 0 ? amountNum / selected.length : 0;

  const togglePerson = (id) => {
    setSelected((prev) => {
      if (prev.includes(id)) {
        // Keep at least 2 people in a split.
        if (prev.length <= 2) return prev;
        return prev.filter((p) => p !== id);
      }
      return [...prev, id];
    });
  };

  const totals = useMemo(() => {
    return bills.reduce(
      (acc, bill) => {
        acc.total += bill.amount;
        if (bill.status === 'Paid' || bill.status === 'Cleared') acc.paid += bill.amount;
        else if (bill.status === 'Half Paid') acc.paid += Math.round(bill.amount / 2);
        return acc;
      },
      { total: 0, paid: 0 }
    );
  }, [bills]);
  const left = Math.max(0, totals.total - totals.paid);
  const percent = totals.total > 0 ? Math.round((totals.paid / totals.total) * 100) : 0;

  const cycleBillStatus = (id, event) => {
    let nextStatus = 'Pending';
    setBills((prev) =>
      prev.map((bill) => {
        if (bill.id !== id) return bill;
        const nextIdx = (STATUS_ORDER.indexOf(bill.status) + 1) % STATUS_ORDER.length;
        nextStatus = STATUS_ORDER[nextIdx];
        return { ...bill, status: nextStatus };
      })
    );
    if (event) {
      emitShardBurst(event.clientX, event.clientY, {
        count: 20,
        colors: statusBurstColors[nextStatus],
      });
    }
  };

  const addBill = (event) => {
    if (amountNum <= 0) return;
    const Icon = ADDED_ICONS[addedCount % ADDED_ICONS.length];
    const trimmedTitle = title.trim() || 'Shared Bill';
    const newBill = {
      id: `added-${Date.now()}`,
      title: trimmedTitle,
      person: `${selected.length} people • ${inr(Math.round(share))} each`,
      amount: amountNum,
      icon: Icon,
      status: 'Pending',
      fresh: true,
    };
    setBills((prev) => [newBill, ...prev]);
    setAddedCount((c) => c + 1);
    const rect = addBtnRef.current?.getBoundingClientRect();
    const x = event?.clientX ?? (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
    const y = event?.clientY ?? (rect ? rect.top + rect.height / 2 : 200);
    emitShardBurst(x, y, { count: 26, colors: ['#08b98d', '#20d6a8', '#34d399', '#fbbf24'] });
  };

  return (
    <SpotlightCard className="p-5 sm:p-6 shadow-med text-left" hoverLift={false}>
      {/* Ledger header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <span className="live-dot w-2 h-2 rounded-full bg-primary text-primary inline-block" />
            Live Split Simulator
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-text mt-0.5">
            Flat 402 • Try a real split
          </h2>
        </div>
        <span className="stamp text-primary">No signup</span>
      </div>

      {/* Simulator controls */}
      <div className="pt-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr] gap-3">
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Bill amount
            </span>
            <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 transition">
              <span className="text-lg font-extrabold text-text">₹</span>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))}
                aria-label="Bill amount in rupees"
                className="w-full bg-transparent text-base sm:text-lg font-extrabold text-text tabular-nums py-2.5 min-h-[44px] placeholder:text-text-muted/50"
                placeholder="1200"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              What&rsquo;s it for?
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 40))}
              aria-label="Bill title"
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 min-h-[44px] text-base font-semibold text-text focus:border-primary focus:ring-2 focus:ring-primary/30 transition placeholder:text-text-muted/50"
              placeholder="Airport Cab"
            />
          </label>
        </div>

        {/* People chips */}
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Split between
          </span>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="People sharing this bill">
            {PEOPLE.map((person) => {
              const active = selected.includes(person.id);
              return (
                <m.button
                  key={person.id}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={springs.snappy}
                  onClick={() => togglePerson(person.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 rounded-full border text-sm font-bold cursor-pointer transition-colors flex items-center gap-2 ${
                    active
                      ? 'bg-primary text-white border-primary shadow-low'
                      : 'bg-surface text-text-muted border-border hover:border-primary/50 hover:text-text'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full grid place-items-center text-[11px] font-extrabold text-white shrink-0"
                    style={{ backgroundColor: person.color }}
                    aria-hidden="true"
                  >
                    {person.name.charAt(0)}
                  </span>
                  {person.name}
                  {active && <span className="text-xs" aria-hidden="true">✓</span>}
                </m.button>
              );
            })}
          </div>
        </div>

        {/* Live per-person share */}
        <div className="rounded-xl bg-surface-raised border border-border px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-text-muted font-semibold">
            Each of the {selected.length} pays
          </span>
          <span className="text-2xl font-black text-text tabular-nums">
            <AnimatedNumber value={Math.round(share)} prefix="₹" />
            <span className="text-sm font-bold text-text-muted"> / person</span>
          </span>
        </div>

        <m.button
          ref={addBtnRef}
          type="button"
          data-no-pointer-burst
          whileTap={{ scale: 0.97 }}
          whileHover={{ scale: 1.01 }}
          transition={springs.snappy}
          onClick={addBill}
          disabled={amountNum <= 0}
          className="w-full min-h-[48px] rounded-xl bg-primary text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-low hover:shadow-med transition-shadow cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4" />
          Add &ldquo;{title.trim() || 'Shared Bill'}&rdquo; to the ledger
        </m.button>
      </div>

      {/* Totals */}
      <div className="receipt-tear mt-5 pt-4">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-left">
          {[
            { label: 'Total', value: totals.total, tone: 'text-text' },
            { label: 'Paid', value: totals.paid, tone: 'text-success' },
            { label: 'Left', value: left, tone: left > 0 ? 'text-warning' : 'text-success' },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-xl bg-surface-raised border border-border">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted block">
                {stat.label}
              </span>
              <strong className={`text-sm sm:text-lg font-extrabold mt-0.5 block ${stat.tone}`}>
                <AnimatedAmount amount={stat.value * 100} />
              </strong>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 mt-4 mb-4">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>Collection progress</span>
            <span className="font-mono font-bold text-text tabular-nums">{percent}%</span>
          </div>
          <AnimatedProgressBar percent={percent} className="!mt-0" />
        </div>

        {/* Bill list with layout animation */}
        <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-background/40">
          <AnimatePresence initial={false}>
            {bills.map((bill) => {
              const Icon = bill.icon;
              return (
                <m.div
                  key={bill.id}
                  layout
                  initial={{ opacity: 0, y: -12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={springs.smooth}
                  className="hover-lift-row touch-pressable px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-surface-raised border border-border flex items-center justify-center text-primary shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="text-left min-w-0">
                      <strong className="text-xs sm:text-sm font-bold text-text flex items-center gap-2 truncate">
                        {bill.title}
                        {bill.fresh && (
                          <span className="text-[9px] font-extrabold uppercase tracking-wider bg-primary/10 text-primary px-1.5 py-0.5 rounded-full shrink-0">
                            New
                          </span>
                        )}
                      </strong>
                      <span className="text-xs text-text-muted">{bill.person}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-bold text-xs sm:text-sm text-text tabular-nums">
                      {inr(bill.amount)}
                    </span>
                    <m.button
                      type="button"
                      data-no-pointer-burst
                      whileTap={{ scale: 0.92 }}
                      whileHover={{ scale: 1.04 }}
                      transition={springs.snappy}
                      onClick={(e) => cycleBillStatus(bill.id, e)}
                      aria-label={`Change status of ${bill.title}, currently ${bill.status}`}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${statusPillClass(
                        bill.status
                      )}`}
                    >
                      {bill.status}
                    </m.button>
                  </div>
                </m.div>
              );
            })}
          </AnimatePresence>
        </div>
        <p className="text-[11px] text-text-muted mt-3 flex items-center gap-1.5">
          <Receipt className="w-3.5 h-3.5 shrink-0" />
          Tap a status pill to cycle it — totals and progress update live.
        </p>
      </div>
    </SpotlightCard>
  );
}
