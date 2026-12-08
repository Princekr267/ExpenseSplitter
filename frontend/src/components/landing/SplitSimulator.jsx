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
   mauve. Theme-aware via --decor-* so they read on the dark ground too. */
const PEOPLE = [
  { id: 'aarav', name: 'Aarav', color: 'var(--decor-blue)' },
  { id: 'diya', name: 'Diya', color: 'var(--decor-ochre)' },
  { id: 'rohan', name: 'Rohan', color: 'var(--decor-slate)' },
  { id: 'meera', name: 'Meera', color: 'var(--decor-mauve)' },
];

const STATUS_ORDER = ['Pending', 'Half Paid', 'Paid', 'Cleared'];

/* Seeds match the hero ledger excerpt, so the page tells one story. */
const SEED_BILLS = [
  { id: 'rent', title: 'Rent', person: 'Aarav', amount: 12000, icon: Home, status: 'Paid' },
  { id: 'electricity', title: 'Electricity', person: 'Diya', amount: 1800, icon: Zap, status: 'Half Paid' },
  { id: 'goa-cab', title: 'Goa Cab', person: 'Rohan', amount: 900, icon: Car, status: 'Pending' },
];

// Rotating icons for bills the visitor adds.
const ADDED_ICONS = [ShoppingBag, Coffee, Plane, Utensils, Car, Film];

/* Status pills use the shared .status inset wells (no borders, no
   tinted fills): inset = state/display, raised = actionable. */
const statusPillClass = (status) => {
  switch (status) {
    case 'Paid':
      return 'status paid';
    case 'Half Paid':
      return 'status half-paid';
    case 'Cleared':
      return 'status settled';
    default:
      return 'status pending';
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
    <div className="neu-raised-lg rounded-[20px] p-4 sm:p-6 text-left">
      {/* Ledger header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-accent inline-block" />
            Live Split Simulator
          </span>
          <h2 className="text-base sm:text-lg font-medium text-text mt-0.5">
            Flat 402 • Try a real split
          </h2>
        </div>
        <span className="text-xs font-medium text-text-muted">No signup</span>
      </div>

      {/* Simulator controls */}
      <div className="pt-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr] gap-3">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Bill amount
            </span>
            <div className="neu-input mt-1 flex items-center gap-1.5 px-3 focus-within:ring-2 focus-within:ring-ring transition">
              <span className="text-lg font-semibold text-text">₹</span>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, '').slice(0, 7))}
                aria-label="Bill amount in rupees"
                className="w-full bg-transparent text-base sm:text-lg font-semibold text-text tabular-nums py-2.5 min-h-[44px] placeholder:text-text-muted/50"
                placeholder="1200"
              />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              What&rsquo;s it for?
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 40))}
              aria-label="Bill title"
              className="neu-input mt-1 w-full px-4 py-2.5 min-h-[44px] text-base font-medium text-text placeholder:text-text-muted/50"
              placeholder="Airport Cab"
            />
          </label>
        </div>

        {/* People chips */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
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
                  className={`neu-chip min-h-[44px] px-3.5 text-sm flex items-center gap-2 ${
                    active ? 'is-active' : ''
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full grid place-items-center text-[11px] font-extrabold text-[var(--avatar-text)] shrink-0"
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
        <div className="neu-inset rounded-[16px] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-text-muted font-medium">
            Each of the {selected.length} pays
          </span>
          <span className="text-2xl font-medium text-text tabular-nums">
            <AnimatedNumber value={Math.round(share)} prefix="₹" />
            <span className="text-sm font-medium text-text-muted"> / person</span>
          </span>
        </div>

        <m.button
          type="button"
          whileTap={{ scale: 0.98 }}
          transition={springs.calm}
          onClick={addBill}
          disabled={amountNum <= 0}
          className="neu-btn neu-btn-primary w-full min-h-[48px] font-semibold text-sm gap-2 cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4" />
          Add &ldquo;{title.trim() || 'Shared Bill'}&rdquo; to the ledger
        </m.button>
      </div>

      {/* Totals */}
      <div className="receipt-tear mt-5 pt-4">
        {/* Totals: three columns from 360px up. Below that the amounts
            (₹14,700.00 = 10 mono chars) cannot fit three-across at any
            readable size, so the stats stack full-width instead of
            overflowing or clipping. */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-2 sm:gap-3 text-left">
          {[
            { label: 'Total', value: totals.total, tone: 'text-text' },
            { label: 'Paid', value: totals.paid, tone: 'text-success' },
            { label: 'Left', value: left, tone: left > 0 ? 'text-warning' : 'text-success' },
          ].map((stat) => (
            <div key={stat.label} className="neu-raised-sm p-2 sm:p-3 rounded-[16px]">
              <span className="text-xs font-medium uppercase tracking-wider text-text-muted block">
                {stat.label}
              </span>
              <strong className={`text-xs sm:text-lg font-semibold mt-0.5 block ${stat.tone}`}>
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
        <div className="relative divide-y divide-border rounded-[16px] overflow-hidden neu-inset">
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
                  className="neu-pressable px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="neu-icon-well neu-icon-well-round text-accent shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="text-left min-w-0">
                      <strong className="text-xs sm:text-sm font-medium text-text flex items-center gap-2 truncate">
                        {bill.title}
                        {bill.fresh && (
                          <span className="text-[11px] font-bold uppercase tracking-wider bg-accent/10 text-accent px-1.5 py-0.5 rounded-full shrink-0">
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
                      className={`sim-status-btn cursor-pointer transition-colors ${statusPillClass(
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
        <p className="text-xs text-text-muted mt-3 flex items-center gap-1.5">
          <Receipt className="w-3.5 h-3.5 shrink-0" />
          Tap a status pill to cycle it — totals and progress update live.
        </p>
      </div>
    </div>
  );
}
