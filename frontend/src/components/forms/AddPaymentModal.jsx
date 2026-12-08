import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import Dropdown from '../common/Dropdown.jsx';
import FieldError from '../common/FieldError.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { paiseToRupees, formatINR } from '../../utils/currency.js';
import { formatDate } from '../../utils/date.js';
import { isValidDateString, parsePositiveAmount } from '../../utils/validation.js';
import CalculatorPanel from '../calculator/CalculatorPanel.jsx';
import {
  Calculator as CalcIcon,
  Coins,
  Receipt,
  ChevronDown,
  ChevronUp,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations, easings } from '../../motion/tokens.js';
import { Stagger } from '../../motion/components.jsx';

export default function AddPaymentModal({
  isOpen,
  onClose,
  groupId,
  people = [],
  expenses = [],
  defaultFromPersonId = null,
  defaultToPersonId = null,
  isHost = true,
  currentPerson = null,
  onPaymentAdded,
}) {
  const { addToast } = useToast();

  const hostPerson = people.find((p) => p.isHost) || people[0];
  const friends = people.filter((p) => !p.isHost);

  const [fromPersonId, setFromPersonId] = useState('');
  const [toPersonId, setToPersonId] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [mode, setMode] = useState('online');
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  // Expandable Bills Card state
  const [isBillsExpanded, setIsBillsExpanded] = useState(false);

  // Embedded calculator: shown as a section inside this modal (below the
  // amount field) when the Calc button is tapped. It fills the amount
  // field directly — the floating calculator never opens on top of a modal.
  const [showCalculator, setShowCalculator] = useState(false);

  // Custom inline errors (the form is `noValidate`: the browser never
  // shows its own bubbles).
  const [errors, setErrors] = useState({});
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const totalExpensesPaise = expenses.reduce((sum, e) => sum + (e.totalAmount || 0), 0);

  useEffect(() => {
    if (isOpen && people.length > 0) {
      setShowCalculator(false);
      setErrors({});
      if (!isHost && currentPerson) {
        // Friend is locked as sender
        setFromPersonId(currentPerson.id);
        const target = defaultToPersonId || hostPerson?.id || people.find((p) => p.id !== currentPerson.id)?.id || '';
        setToPersonId(target);
        if (currentPerson.remainingToPay > 0 && !amountRupees) {
          setAmountRupees(paiseToRupees(currentPerson.remainingToPay));
        }
      } else {
        // Host can pick anyone
        const defaultPayer =
          defaultFromPersonId || (friends.length > 0 ? friends[0].id : people[0].id);
        setFromPersonId(defaultPayer);
        const defaultRecipient =
          defaultToPersonId || (defaultPayer === hostPerson?.id && friends.length > 0 ? friends[0].id : hostPerson?.id || people[0].id);
        setToPersonId(defaultRecipient);

        // Autofill amount if default payer still has to pay
        const payerObj = people.find((p) => p.id === defaultPayer);
        if (payerObj && payerObj.remainingToPay > 0 && !amountRupees) {
          setAmountRupees(paiseToRupees(payerObj.remainingToPay));
        }
      }
    }
  }, [isOpen, people, defaultFromPersonId, defaultToPersonId, isHost, currentPerson]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Custom validation — every failure is shown inline under its field.
    const nextErrors = {};
    const paise = parsePositiveAmount(amountRupees);
    if (paise === null) {
      nextErrors.amount = 'Enter an amount greater than ₹0.';
    }

    const effectiveFromId = !isHost && currentPerson ? currentPerson.id : fromPersonId;
    if (!effectiveFromId || !toPersonId) {
      nextErrors.parties = 'Choose both a sender and a receiver.';
    } else if (effectiveFromId === toPersonId) {
      nextErrors.parties = 'Sender and receiver must be different members.';
    }

    if (!date) {
      nextErrors.date = 'Choose a date for this payment.';
    } else if (!isValidDateString(date)) {
      nextErrors.date = 'That date is not valid.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    try {
      setLoading(true);
      const res = await api.post(`/groups/${groupId}/payments`, {
        fromPersonId: effectiveFromId,
        toPersonId,
        amount: paise,
        mode,
        date: new Date(date).toISOString(),
        reference: reference.trim(),
        description: description.trim(),
      });

      addToast(
        isHost
          ? 'Payment recorded successfully! 🤝'
          : 'Payment submitted to host for approval! ⏳',
        'success'
      );
      setAmountRupees('');
      setReference('');
      setDescription('');
      onClose();
      if (onPaymentAdded) onPaymentAdded(res.data);
    } catch (err) {
      addToast(err.message || 'Failed to record payment', 'error');
    } finally {
      setLoading(false);
    }
  };

  const effectiveSenderId = !isHost && currentPerson ? currentPerson.id : fromPersonId;
  const selectedPayer = people.find((p) => p.id === effectiveSenderId);
  const selectedRecipient = people.find((p) => p.id === toPersonId);

  const recipientOptions = people.filter((p) => p.id !== effectiveSenderId);

  const getPayShortLabel = (p) => {
    if (p.remainingToPay > 0) return `To pay ${formatINR(p.remainingToPay)}`;
    if (p.groupOwesYou > 0) return `To receive ${formatINR(p.groupOwesYou)}`;
    return 'All clear (₹0)';
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isHost ? 'Record Payment / Repayment' : 'Submit Payment for Approval'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Expandable Bills & Member Payments Card */}
        <m.div
          layout="position"
          transition={springs.smooth}
          style={{ borderRadius: 20 }}
          className="border border-line bg-surface rounded-sm overflow-hidden"
        >
          {/* Card Header Toggle Button */}
          <m.button
            type="button"
            whileTap={{ scale: 0.99, transition: springs.snappy }}
            onClick={() => setIsBillsExpanded((prev) => !prev)}
            aria-expanded={isBillsExpanded}
            className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left transition cursor-pointer select-none group focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-muted !text-accent shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-text">
                    Bills & Member Payments Breakdown
                  </span>
                  <span className="border border-line bg-surface-2 text-[10px] px-2 py-0.5 rounded-sm font-bold text-accent">
                    {expenses.length} {expenses.length === 1 ? 'Bill' : 'Bills'} • {formatINR(totalExpensesPaise)}
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-0.5 truncate">
                  {isBillsExpanded
                    ? 'Tap to hide bill details'
                    : 'Tap to reveal all bills and split shares'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-2">
              <span className="text-xs font-semibold text-accent hidden sm:inline">
                {isBillsExpanded ? 'Hide' : 'Reveal'}
              </span>
              <m.div
                animate={{ rotate: isBillsExpanded ? 180 : 0 }}
                transition={springs.smooth}
                className={`border border-line bg-surface p-1.5 rounded-sm ${
                  isBillsExpanded ? 'border border-line bg-surface-2' : ''
                }`}
              >
                <ChevronDown className="w-4 h-4 text-muted" />
              </m.div>
            </div>
          </m.button>

          {/* Expandable Card Body with Layout-safe height & Stagger */}
          <AnimatePresence initial={false}>
            {isBillsExpanded && (
              <m.div
                key="bills-expanded-body"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{
                  height: springs.smooth,
                  opacity: { duration: durations.fast, ease: easings.easeOut },
                }}
                className="overflow-hidden border-t border-line"
              >
                <div className="p-3.5 sm:p-4 bg-surface space-y-4 max-h-80 overflow-y-auto">
                  {/* Member Payments Overview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-muted">
                        <Users className="w-3.5 h-3.5 text-accent" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-text">
                          Member Payments
                        </span>
                      </div>
                      <span className="text-[10px] text-muted">
                        Click any member to autofill
                      </span>
                    </div>

                    <Stagger staggerChildren={0.03} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {people.map((p) => {
                        const owes = p.remainingToPay > 0;
                        const isOwed = p.groupOwesYou > 0;
                        const isSelected = p.id === effectiveSenderId || p.id === toPersonId;

                        return (
                          <div
                            key={p.id}
                            onClick={() => {
                              if (isHost && owes) {
                                setFromPersonId(p.id);
                                setToPersonId(hostPerson?.id || '');
                                setAmountRupees(paiseToRupees(p.remainingToPay));
                              } else if (!isHost && currentPerson && p.id !== currentPerson.id) {
                                setToPersonId(p.id);
                              }
                            }}
                            className={`p-2.5 rounded-sm text-xs flex items-center justify-between gap-2 cursor-pointer transition ${
                              isSelected
                                ? 'border border-line bg-surface-2'
                                : 'border border-line bg-surface transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                            }`}
                            title={`Click to autofill from ${p.name}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="border border-line bg-surface w-6 h-6 rounded-sm flex items-center justify-center font-bold text-[10px] text-muted shrink-0">
                                {p.name.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-text truncate">{p.name}</span>
                                  {p.isHost && (
                                    <span className="border border-line bg-surface-2 text-[9px] px-1 py-0.2 rounded-sm text-warning font-bold uppercase">
                                      Host
                                    </span>
                                  )}
                                  {currentPerson && p.id === currentPerson.id && (
                                    <span className="border border-line bg-surface-2 text-[9px] px-1 py-0.2 rounded-sm text-accent font-bold uppercase">
                                      You
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              {owes ? (
                                <span className="font-bold text-danger font-mono text-[11px] tabular-nums block">
                                  To pay {formatINR(p.remainingToPay)}
                                </span>
                              ) : isOwed ? (
                                <span className="font-bold text-success font-mono text-[11px] tabular-nums block">
                                  To receive {formatINR(p.groupOwesYou)}
                                </span>
                              ) : (
                                <span className="text-muted font-mono text-[10px] block">
                                  All clear (₹0)
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </Stagger>
                  </div>

                  {/* All Group Bills with Itemized Details */}
                  <div className="space-y-2.5 pt-3 border-t border-line">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-muted">
                        <Receipt className="w-3.5 h-3.5 text-accent" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-text">
                          All Group Bills ({expenses.length})
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-semibold text-muted">
                        Total: {formatINR(totalExpensesPaise)}
                      </span>
                    </div>

                    {expenses.length === 0 ? (
                      <div className="border border-line bg-surface-2 p-4 rounded-sm text-center">
                        <p className="text-xs text-muted italic">
                          No expenses recorded yet in this group.
                        </p>
                      </div>
                    ) : (
                      <Stagger staggerChildren={0.04} className="space-y-2.5">
                        {expenses.map((exp) => (
                          <div
                            key={exp.id}
                            className="border border-line bg-surface p-3 rounded-sm text-xs space-y-2"
                          >
                            {/* Bill Top Bar */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h5 className="font-bold text-text text-xs sm:text-sm truncate">
                                    {exp.title}
                                  </h5>
                                  {exp.splitType && (
                                    <span className="border border-line bg-surface-2 text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-sm text-muted">
                                      {exp.splitType}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-muted">
                                  {formatDate(exp.date)} • Paid by{' '}
                                  <strong className="text-text font-medium">
                                    {exp.paidByPerson?.name || 'Unknown'}
                                  </strong>
                                </p>
                                {exp.description && (
                                  <p className="text-[10px] text-muted line-clamp-1">
                                    {exp.description}
                                  </p>
                                )}
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-semibold text-text font-mono tabular-nums text-sm">
                                  {formatINR(exp.totalAmount)}
                                </span>
                              </div>
                            </div>

                            {/* Member Split Breakdown for this Bill */}
                            {exp.splits && exp.splits.length > 0 && (
                              <div className="pt-2 border-t border-line space-y-1">
                                <span className="text-[9px] font-bold uppercase tracking-wider text-muted block">
                                  Split Shares ({exp.splits.length} members)
                                </span>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                  {exp.splits.map((s, idx) => {
                                    const isSender = s.personId === effectiveSenderId;
                                    const isReceiver = s.personId === toPersonId;
                                    const isSelf = currentPerson && s.personId === currentPerson.id;

                                    return (
                                      <div
                                        key={idx}
                                        className={`border border-line bg-surface-2 p-1.5 rounded-sm text-[11px] flex items-center justify-between gap-1 transition ${
                                          isSender || isSelf
                                            ? 'font-semibold'
                                            : isReceiver
                                            ? ''
                                            : 'text-muted'
                                        }`}
                                      >
                                        <span className="truncate">
                                          {s.person?.name || 'Member'}
                                          {isSelf ? ' (You)' : ''}
                                        </span>
                                        <span className="font-mono text-text tabular-nums shrink-0 font-bold">
                                          {formatINR(s.amount)}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </Stagger>
                    )}
                  </div>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </m.div>

        {/* From -> To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Who Paid (Sender) *
            </label>
            {!isHost && currentPerson ? (
              <div className="border border-line bg-surface-2 w-full px-3.5 py-2.5 rounded-sm text-text text-sm flex items-center justify-between">
                <span className="font-semibold">{currentPerson.name}</span>
                <span className="border border-line bg-surface-2 text-[10px] px-2 py-0.5 rounded-sm text-accent font-bold uppercase">
                  You
                </span>
              </div>
            ) : (
              <Dropdown
                value={fromPersonId}
                onChange={(v) => {
                  setFromPersonId(v);
                  clearError('parties');
                  const payer = people.find((p) => p.id === v);
                  if (payer && payer.remainingToPay > 0) {
                    setAmountRupees(paiseToRupees(payer.remainingToPay));
                  }
                }}
                options={people.map((p) => ({
                  value: p.id,
                  label: `${p.name}${p.isHost ? ' (Host)' : ''}`,
                  hint: getPayShortLabel(p),
                }))}
                ariaLabel="Who paid (sender)"
                invalid={Boolean(errors.parties)}
              />
            )}

            {/* Sender Summary line */}
            {selectedPayer && (
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="text-muted">
                  To settle:{' '}
                  <strong
                    className={
                      selectedPayer.remainingToPay > 0
                        ? 'text-danger font-mono'
                        : selectedPayer.groupOwesYou > 0
                        ? 'text-success font-mono'
                        : 'text-muted font-mono'
                    }
                  >
                    {selectedPayer.remainingToPay > 0
                      ? `To pay ${formatINR(selectedPayer.remainingToPay)}`
                      : selectedPayer.groupOwesYou > 0
                      ? `To receive ${formatINR(selectedPayer.groupOwesYou)}`
                      : 'All clear (₹0.00)'}
                  </strong>
                </span>
                {selectedPayer.remainingToPay > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountRupees(paiseToRupees(selectedPayer.remainingToPay))}
                    className="text-[10px] font-bold text-accent hover:underline cursor-pointer"
                  >
                    Fill ₹{(selectedPayer.remainingToPay / 100).toFixed(2)}
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Received By (Recipient) *
            </label>
            <Dropdown
              value={toPersonId}
              onChange={(v) => {
                setToPersonId(v);
                clearError('parties');
              }}
              options={recipientOptions.map((p) => ({
                value: p.id,
                label: `${p.name}${p.isHost ? ' (Host)' : ''}`,
                hint: getPayShortLabel(p),
              }))}
              ariaLabel="Received by (recipient)"
              invalid={Boolean(errors.parties)}
            />
            <FieldError id="parties-error">{errors.parties}</FieldError>

            {/* Recipient Summary line */}
            {selectedRecipient && (
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="text-muted">
                  To settle:{' '}
                  <strong
                    className={
                      selectedRecipient.remainingToPay > 0
                        ? 'text-danger font-mono'
                        : selectedRecipient.groupOwesYou > 0
                        ? 'text-success font-mono'
                        : 'text-muted font-mono'
                    }
                  >
                    {selectedRecipient.remainingToPay > 0
                      ? `To pay ${formatINR(selectedRecipient.remainingToPay)}`
                      : selectedRecipient.groupOwesYou > 0
                      ? `To receive ${formatINR(selectedRecipient.groupOwesYou)}`
                      : 'All clear (₹0.00)'}
                  </strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Amount & Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Amount (₹) *
              </label>
              <button
                type="button"
                aria-expanded={showCalculator}
                onClick={() => setShowCalculator((prev) => !prev)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold !text-success rounded-sm px-1.5 py-0.5 cursor-pointer ${
                  showCalculator ? 'btn btn-primary' : 'btn btn-ghost'
                }`}
                title="Show calculator to compute repayment"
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
              }}
              error={errors.amount}
              className="font-semibold font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Payment Mode *
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-sm border border-line bg-surface-2">
              <button
                type="button"
                onClick={() => setMode('online')}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                  mode === 'online' ? '!bg-accent !text-accent-ink' : 'text-muted hover:text-text'
                }`}
              >
                Online / UPI
              </button>
              <button
                type="button"
                onClick={() => setMode('cash')}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                  mode === 'cash' ? '!bg-accent !text-accent-ink' : 'text-muted hover:text-text'
                }`}
              >
                Cash
              </button>
            </div>
          </div>
        </div>

        {/* Embedded Calculator — fills the Amount above. Lives inside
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

        {/* Reference and Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              {mode === 'online' ? 'UPI / Ref No (Optional)' : 'Location / Note'}
            </label>
            <input
              type="text"
              placeholder={mode === 'online' ? 'e.g. UPI/1283912903' : 'Handed cash in person'}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="input-hard w-full px-3.5 py-2.5 text-text placeholder:text-faint text-sm"
            />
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
            />
          </div>
        </div>

        {/* Optional Description */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Note (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Settle dinner split, Part payment"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-hard w-full px-3.5 py-2.5 text-text placeholder:text-faint text-sm"
          />
        </div>

        {isHost ? (
          <p className="border border-line bg-surface-2 text-[11px] text-success p-2.5 rounded-sm">
            ✓ Recorded by you as host. This payment is automatically accepted and immediately updates everyone's payments.
          </p>
        ) : (
          <p className="border border-line bg-surface-2 text-[11px] text-warning p-2.5 rounded-sm">
            ⏳ Submitted for approval. This payment will be pending until reviewed and accepted by the host.
          </p>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost px-4 py-2 text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary px-5 py-2 text-xs cursor-pointer"
          >
            {loading
              ? isHost
                ? 'Recording...'
                : 'Submitting...'
              : isHost
              ? 'Record Payment'
              : 'Submit for Approval'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
