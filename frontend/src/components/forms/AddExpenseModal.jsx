import React, { useState, useEffect, useMemo } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import Dropdown from '../common/Dropdown.jsx';
import FieldError from '../common/FieldError.jsx';
import CalculatorPanel from '../calculator/CalculatorPanel.jsx';
import { m, AnimatePresence } from 'motion/react';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { rupeesToPaise, formatINR } from '../../utils/currency.js';
import { isValidDateString, parsePositiveAmount } from '../../utils/validation.js';
import { Calculator as CalcIcon } from 'lucide-react';

export default function AddExpenseModal({
  isOpen,
  onClose,
  groupId,
  people = [],
  defaultPayerId = null,
  onExpenseAdded,
}) {
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [paidByPersonId, setPaidByPersonId] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('food');
  const [paymentStatus, setPaymentStatus] = useState('Pending');
  const [splitType, setSplitType] = useState('equal');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  // Equal split: selected person IDs
  const [selectedPersonIds, setSelectedPersonIds] = useState([]);

  // Exact split: { [personId]: rupeeInputString }
  const [exactInputs, setExactInputs] = useState({});

  // Percentage split: { [personId]: percentInputString }
  const [percentInputs, setPercentInputs] = useState({});

  // Embedded calculator: shown as a section inside this modal (below the
  // amount field) when the Calc button is tapped. It fills the amount
  // field directly — the floating calculator never opens on top of a modal.
  const [showCalculator, setShowCalculator] = useState(false);

  // Custom inline errors (the form is `noValidate`: the browser never
  // shows its own bubbles). A field's error clears as soon as the user
  // edits it, so a failed submit shakes the field again on retry.
  const [errors, setErrors] = useState({});
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  // Reset or initialize on modal open
  useEffect(() => {
    if (isOpen && people.length > 0) {
      setShowCalculator(false);
      setErrors({});
      if (!paidByPersonId || !people.some((p) => p.id === paidByPersonId)) {
        setPaidByPersonId(defaultPayerId || people[0].id);
      }
      setSelectedPersonIds(people.map((p) => p.id));

      const initialExact = {};
      const initialPercent = {};
      const equalSharePercent = (100 / people.length).toFixed(2);
      people.forEach((p) => {
        initialExact[p.id] = '';
        initialPercent[p.id] = equalSharePercent;
      });
      setExactInputs(initialExact);
      setPercentInputs(initialPercent);
    }
  }, [isOpen, people, defaultPayerId]);

  const totalPaise = useMemo(() => {
    return rupeesToPaise(amountRupees);
  }, [amountRupees]);

  // Equal split computed share per person
  const equalPerPersonPaise = useMemo(() => {
    if (selectedPersonIds.length === 0 || totalPaise <= 0) return 0;
    return Math.floor(totalPaise / selectedPersonIds.length);
  }, [totalPaise, selectedPersonIds]);

  // Exact split validation
  const exactSumPaise = useMemo(() => {
    let sum = 0;
    Object.values(exactInputs).forEach((val) => {
      sum += rupeesToPaise(val);
    });
    return sum;
  }, [exactInputs]);

  // Percentage split sum
  const percentSum = useMemo(() => {
    let sum = 0;
    Object.values(percentInputs).forEach((val) => {
      sum += parseFloat(val) || 0;
    });
    return Math.round(sum * 100) / 100;
  }, [percentInputs]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Custom validation — every failure is shown inline under its field.
    const nextErrors = {};
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      nextErrors.title = 'Give this expense a title.';
    } else if (cleanTitle.length > 100) {
      nextErrors.title = 'Keep the title to 100 characters or less.';
    }
    if (parsePositiveAmount(amountRupees) === null) {
      nextErrors.amount = 'Enter an amount greater than ₹0.';
    }
    if (!paidByPersonId) {
      nextErrors.paidBy = 'Choose who paid for this expense.';
    }
    if (!date) {
      nextErrors.date = 'Choose a date for this expense.';
    } else if (!isValidDateString(date)) {
      nextErrors.date = 'That date is not valid.';
    }

    if (splitType === 'equal') {
      if (selectedPersonIds.length === 0) {
        nextErrors.split = 'Select at least one person to split with.';
      }
    } else if (splitType === 'exact') {
      const shares = Object.values(exactInputs).map((val) => rupeesToPaise(val));
      if (shares.some((paise) => paise < 0)) {
        nextErrors.split = 'Split amounts cannot be negative.';
      } else if (exactSumPaise !== totalPaise) {
        nextErrors.split = `Exact splits (${formatINR(exactSumPaise)}) must add up to the total (${formatINR(totalPaise)}).`;
      }
    } else if (splitType === 'percentage') {
      const percents = Object.values(percentInputs).map((val) => parseFloat(val) || 0);
      if (percents.some((pct) => pct < 0)) {
        nextErrors.split = 'Percentages cannot be negative.';
      } else if (Math.abs(percentSum - 100) > 0.05) {
        nextErrors.split = `Percentages must total 100%. Current total: ${percentSum}%.`;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    let payloadSplits = [];

    if (splitType === 'exact') {
      payloadSplits = Object.entries(exactInputs)
        .filter(([_, val]) => rupeesToPaise(val) > 0)
        .map(([personId, val]) => ({
          personId,
          amount: rupeesToPaise(val),
        }));
    } else if (splitType === 'percentage') {
      payloadSplits = Object.entries(percentInputs)
        .filter(([_, val]) => parseFloat(val) > 0)
        .map(([personId, val]) => ({
          personId,
          basisPoints: Math.round(parseFloat(val) * 100),
        }));
    }

    try {
      setLoading(true);
      const res = await api.post(`/groups/${groupId}/expenses`, {
        title: title.trim(),
        totalAmount: totalPaise,
        date: new Date(date).toISOString(),
        paidByPersonId,
        category,
        paymentStatus,
        status: paymentStatus,
        description: description.trim()
          ? `${description.trim()} [cat:${category}] [status:${paymentStatus}]`
          : `[cat:${category}] [status:${paymentStatus}]`,
        splitType,
        selectedPersonIds: splitType === 'equal' ? selectedPersonIds : [],
        splits: payloadSplits,
      });

      addToast('Expense recorded successfully! 💸', 'success');
      setTitle('');
      setAmountRupees('');
      setDescription('');
      setCategory('food');
      setPaymentStatus('Pending');
      onClose();
      if (onExpenseAdded) onExpenseAdded(res.data);
    } catch (err) {
      addToast(err.message || 'Failed to record expense', 'error');
    } finally {
      setLoading(false);
    }
  };

  const togglePersonSelection = (id) => {
    clearError('split');
    setSelectedPersonIds((prev) =>
      prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id]
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Bill" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Title & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Expense Title *
            </label>
            <Input
              placeholder="e.g. Dinner, Fuel, Airbnb"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearError('title');
              }}
              error={errors.title}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Total (₹) *
              </label>
              <button
                type="button"
                aria-expanded={showCalculator}
                onClick={() => setShowCalculator((prev) => !prev)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold !text-success rounded-sm px-1.5 py-0.5 cursor-pointer ${
                  showCalculator ? 'btn btn-primary' : 'btn btn-ghost'
                }`}
                title="Show calculator to compute amount"
              >
                <CalcIcon className="w-3 h-3" />
                Calc
              </button>
            </div>
            <Input
              type="number"
              placeholder="0.00"
              data-amount-input="true"
              value={amountRupees}
              onChange={(e) => {
                setAmountRupees(e.target.value);
                clearError('amount');
                clearError('split');
              }}
              error={errors.amount}
              className="font-semibold font-mono tabular-nums"
            />
          </div>
        </div>

        {/* Embedded Calculator — fills the Total amount above. Lives inside
            this modal so nothing floats above it. */}
        <AnimatePresence>
          {showCalculator && (
            <CalculatorPanel
              key="calculator-embedded-panel"
              embedded
              hasTargetInput
              onUseResult={(rupeesFormatted) => {
                setAmountRupees(rupeesFormatted);
                setShowCalculator(false);
                addToast(`Filled ₹${rupeesFormatted} into amount field!`, 'success');
              }}
              onClose={() => setShowCalculator(false)}
              rootClassName="w-full bg-surface rounded-sm border border-line shadow-hard overflow-hidden flex flex-col max-h-[420px] text-text"
            />
          )}
        </AnimatePresence>

        {/* Payer and Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Paid By *
            </label>
            <Dropdown
              value={paidByPersonId}
              onChange={(v) => {
                setPaidByPersonId(v);
                clearError('paidBy');
              }}
              options={people.map((p) => ({
                value: p.id,
                label: `${p.name}${p.isHost ? ' (Host)' : ''}`,
              }))}
              ariaLabel="Paid by"
              invalid={Boolean(errors.paidBy)}
            />
            <FieldError id="paid-by-error">{errors.paidBy}</FieldError>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Date
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clearError('date');
              }}
              error={errors.date}
              className=""
            />
          </div>
        </div>

        {/* Category Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Category *
          </label>
          <div className="grid grid-cols-5 gap-1.5 p-1 rounded-sm border border-line bg-surface-2">
            {[
              { id: 'cab', label: 'Cab', icon: '🚕' },
              { id: 'bus', label: 'Bus', icon: '🚌' },
              { id: 'food', label: 'Food', icon: '🍔' },
              { id: 'movie', label: 'Movie', icon: '🎬' },
              { id: 'others', label: 'Others', icon: '📦' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring py-2 px-1 min-h-11 sm:min-h-0 text-xs flex flex-col items-center gap-1 ${
                  category === cat.id ? '!bg-accent !text-accent-ink' : ''
                }`}
              >
                <span className="text-base">{cat.icon}</span>
                <span className="capitalize text-[11px]">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Payment Status Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Initial Payment Status
          </label>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-sm border border-line bg-surface-2">
            {[
              { id: 'Pending', label: 'Pending', color: 'rose' },
              { id: 'Half Paid', label: 'Half Paid', color: 'amber' },
              { id: 'Paid', label: 'Paid', color: 'emerald' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setPaymentStatus(st.id)}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring py-1.5 min-h-11 sm:min-h-0 text-xs ${
                  paymentStatus === st.id ? '!bg-accent !text-accent-ink' : ''
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split Type Selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Split Method
          </label>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-sm border border-line bg-surface-2">
            {['equal', 'exact', 'percentage'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setSplitType(type);
                  clearError('split');
                }}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring py-1.5 min-h-11 sm:min-h-0 text-xs capitalize ${
                  splitType === type ? '!bg-accent !text-accent-ink' : ''
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Split Breakdown */}
        <m.div
          animate={errors.split ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className={`border border-line bg-surface-2 p-3.5 rounded-sm space-y-2.5 ${
            errors.split ? 'input-hard-error' : ''
          }`}
          role="group"
          aria-describedby={errors.split ? 'split-error' : undefined}
        >
          <div className="flex items-center justify-between text-xs text-muted pb-1.5 border-b border-line">
            <span className="font-semibold uppercase tracking-wider">Split Breakdown</span>
            {splitType === 'equal' && (
              <span className="text-success font-medium font-mono tabular-nums">
                {selectedPersonIds.length > 0
                  ? `~${formatINR(equalPerPersonPaise)} / person`
                  : 'Select participants'}
              </span>
            )}
            {splitType === 'exact' && (
              <span
                className={`font-medium font-mono tabular-nums ${
                  exactSumPaise === totalPaise ? 'text-success' : 'text-warning'
                }`}
              >
                {formatINR(exactSumPaise)} / {formatINR(totalPaise)}
              </span>
            )}
            {splitType === 'percentage' && (
              <span
                className={`font-medium font-mono tabular-nums ${
                  Math.abs(percentSum - 100) < 0.05 ? 'text-success' : 'text-warning'
                }`}
              >
                {percentSum}% / 100%
              </span>
            )}
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {people.map((p) => {
              const isSelected = selectedPersonIds.includes(p.id);

              if (splitType === 'equal') {
                return (
                  <label
                    key={p.id}
                    className="border border-line bg-surface transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none flex items-center justify-between p-2 rounded-sm cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="relative grid h-5 w-5 shrink-0 place-items-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => togglePersonSelection(p.id)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className="border border-line bg-surface-2 absolute inset-0 rounded-sm peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2"
                        />
                        <span
                          aria-hidden="true"
                          className="relative h-2 w-2 rounded-full bg-accent opacity-0 transition-opacity peer-checked:opacity-100"
                        />
                      </span>
                      <span className={isSelected ? 'text-text font-medium' : 'text-muted'}>
                        {p.name} {p.isHost ? '(Host)' : ''}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="text-text font-semibold font-mono tabular-nums">
                        {formatINR(equalPerPersonPaise)}
                      </span>
                    )}
                  </label>
                );
              }

              if (splitType === 'exact') {
                return (
                  <div
                    key={p.id}
                    className="border border-line bg-surface flex items-center justify-between gap-3 p-2 rounded-sm text-xs"
                  >
                    <span className="text-text truncate">
                      {p.name} {p.isHost ? '(Host)' : ''}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-muted text-[11px]">₹</span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        data-amount-input="true"
                        value={exactInputs[p.id] || ''}
                        onChange={(e) => {
                          setExactInputs((prev) => ({ ...prev, [p.id]: e.target.value }));
                          clearError('split');
                        }}
                        className="input-hard w-24 px-2.5 py-1 text-text text-right text-base sm:text-xs font-mono tabular-nums"
                      />
                    </div>
                  </div>
                );
              }

              if (splitType === 'percentage') {
                const currPercent = parseFloat(percentInputs[p.id]) || 0;
                const estimatedPaise = Math.round((totalPaise * currPercent) / 100);

                return (
                  <div
                    key={p.id}
                    className="border border-line bg-surface flex items-center justify-between gap-3 p-2 rounded-sm text-xs"
                  >
                    <div className="min-w-0">
                      <span className="text-text block truncate">
                        {p.name} {p.isHost ? '(Host)' : ''}
                      </span>
                      <span className="text-[10px] text-muted font-mono tabular-nums">
                        {formatINR(estimatedPaise)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0"
                        value={percentInputs[p.id] || ''}
                        onChange={(e) => {
                          setPercentInputs((prev) => ({ ...prev, [p.id]: e.target.value }));
                          clearError('split');
                        }}
                        className="input-hard w-20 px-2.5 py-1 text-text text-right text-base sm:text-xs font-mono tabular-nums"
                      />
                      <span className="text-muted text-xs">%</span>
                    </div>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </m.div>
        <FieldError id="split-error">{errors.split}</FieldError>

        {/* Optional Description */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Note (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Paid via card, receipts on desk"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-hard w-full px-3.5 py-2.5 text-text placeholder:text-faint text-sm"
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost px-4 py-2 min-h-11 sm:min-h-0 text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary px-5 py-2 min-h-11 sm:min-h-0 text-xs"
          >
            {loading ? 'Saving...' : 'Record Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
