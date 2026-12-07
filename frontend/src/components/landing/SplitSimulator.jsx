import React, { useMemo, useState } from 'react';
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
import AnimatedAmount from '../common/AnimatedAmount.jsx';
import RippleRings from '../common/RippleRings.jsx';
import {
  AnimatedNumber,
  AnimatedProgressBar,
  springs,
} from '../../motion/index.js';

/* Muted water-palette avatar colours: water blue, ochre, slate blue,
   mauve. All pass 4.5:1 for white initials. */
const PEOPLE = [
  { id: 'aarav', name: 'Aarav', color: '#3f6e93' },
  { id: 'diya', name: 'Diya', color: '#8f6f27' },
  { id: 'rohan', name: 'Rohan', color: '#5f7396' },
  { id: 'meera', name: 'Meera', color: '#8f5d70' },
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

/* Muted status pills: lower-saturation fills and text, still readable. */
const statusPillClass = (status) => {
  switch (status) {
    case 'Paid':
      return 'bg-success/[0.07] text-success border-success/20';
    case 'Half Paid':
      return 'bg-warning/[0.07] text-warning border-warning/20';
    case 'Cleared':
      return 'bg-info/[0.07] text-info border-info/20';
    default:
      return 'bg-danger/[0.07] text-danger border-danger/20';
  }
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
  // Ripple tick: increments on every add, so the expanding rings replay.
  const [rippleKey, setRippleKey] = useState(0);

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

  const cycleBillStatus = (id) => {
    setBills((prev) =>
      prev.map((bill) => {
        if (bill.id !== id) return bill;
        const nextIdx = (STATUS_ORDER.indexOf(bill.status) + 1) % STATUS_ORDER.length;
        return { ...bill, status: STATUS_ORDER[nextIdx] };
      })
    );
  };

  const addBill = () => {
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
    // One drop lands: rings spread once over the ledger, then go still.
    setRippleKey((k) => k + 1);
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-med text-left">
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
                  whileTap={{ scale: 0.96 }}
                  transition={springs.calm}
                  onClick={() => togglePerson(person.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-3.5 rounded-full border text-sm font-bold cursor-pointer transition-colors flex items-center gap-2 ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary shadow-low'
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
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={springs.calm}
          onClick={addBill}
          disabled={amountNum <= 0}
          className="w-full min-h-[48px] rounded-xl bg-primary text-primary-foreground font-extrabold text-sm flex items-center justify-center gap-2 shadow-low hover:shadow-med transition-shadow cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
        <div className="relative divide-y divide-border border border-border rounded-xl overflow-hidden bg-background/40">
          {rippleKey > 0 && (
            <RippleRings key={rippleKey} expanding size={280} />
          )}
          <AnimatePresence initial={false}>
            {bills.map((bill) => {
              const Icon = bill.icon;
              return (
                <m.div
                  key={bill.id}
                  layout
                  initial={{ opacity: 0, y: -8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={springs.calm}
                  className="touch-pressable px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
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
                      whileTap={{ scale: 0.96 }}
                      transition={springs.calm}
                      onClick={() => cycleBillStatus(bill.id)}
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
    </div>
  );
}
