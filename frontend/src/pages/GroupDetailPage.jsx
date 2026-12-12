import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar.jsx';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import Tabs from '../components/common/Tabs.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { SkeletonCard, Skeleton } from '../components/common/Skeleton.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Modal from '../components/common/Modal.jsx';
import Input from '../components/common/Input.jsx';
import Dropdown from '../components/common/Dropdown.jsx';
import FieldError from '../components/common/FieldError.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import AddPersonModal from '../components/forms/AddPersonModal.jsx';
import AddExpenseModal from '../components/forms/AddExpenseModal.jsx';
import AddPaymentModal from '../components/forms/AddPaymentModal.jsx';
import EditGroupModal from '../components/forms/EditGroupModal.jsx';
import EditExpenseDateModal from '../components/forms/EditExpenseDateModal.jsx';
import PersonCopyDropdown from '../components/common/PersonCopyDropdown.jsx';
import PersonName from '../components/common/PersonName.jsx';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatINR, rupeesToPaise, paiseToRupees } from '../utils/currency.js';
import { formatDate } from '../utils/date.js';
import { isValidDateString, parsePositiveAmount } from '../utils/validation.js';
import { getBillStatusKey, getBillStatusPillClass } from '../utils/billStatus.js';
import {
  Users,
  Receipt,
  ArrowLeft,
  Plus,
  CreditCard,
  BarChart3,
  Lock,
  Unlock,
  CheckCircle2,
  ChevronRight,
  AlertCircle,
  Share2,
  MessageCircle,
  Link2,
  Eye,
  EyeOff,
  Pencil,
  Calendar,
  Coins,
  Search,
  Filter,
  Home,
  Zap,
  List,
  LayoutGrid,
  Trash2,
} from 'lucide-react';
import {
  m,
  AnimatePresence,
  Stagger,
  AnimatedProgressBar,
  springs,
  easings,
} from '../motion/index.js';
import { listItem } from '../motion/variants.js';

/* Bill-icon category colours, muted water palette. Theme-aware via
   --decor-* so they read on the dark ground too. */
const CATEGORY_COLORS = {
  cab: 'var(--decor-ochre)',
  bus: 'var(--decor-slate)',
  food: 'var(--decor-sage)',
  movie: 'var(--decor-mauve)',
  others: 'var(--decor-steel)',
  Rent: 'var(--decor-blue)',
  Utilities: 'var(--decor-slate)',
  Food: 'var(--decor-sage)',
  Groceries: 'var(--decor-sage)',
  Other: 'var(--decor-steel)',
};

const getBillCategory = (bill) => {
  if (bill.category) return bill.category.toLowerCase();
  if (bill.description) {
    const match = bill.description.match(/\[cat:([^\]]+)\]/);
    if (match) return match[1].toLowerCase();
  }
  return 'others';
};

const getCategoryDetails = (catKey) => {
  const norm = (catKey || '').toLowerCase();
  switch (norm) {
    case 'cab':
      return { label: 'Cab', icon: '🚕', color: 'var(--decor-ochre)', badgeClass: 'neu-inset-sm text-warning' };
    case 'bus':
      return { label: 'Bus', icon: '🚌', color: 'var(--decor-slate)', badgeClass: 'neu-inset-sm text-info' };
    case 'food':
      return { label: 'Food', icon: '🍔', color: 'var(--decor-sage)', badgeClass: 'neu-inset-sm text-success' };
    case 'movie':
      return { label: 'Movie', icon: '🎬', color: 'var(--decor-mauve)', badgeClass: 'neu-inset-sm text-info' };
    default:
      return { label: 'Others', icon: '📦', color: 'var(--decor-steel)', badgeClass: 'neu-inset-sm text-text-muted' };
  }
};

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [people, setPeople] = useState([]);
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [expenseDateTarget, setExpenseDateTarget] = useState(null);
  const [payments, setPayments] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Tabs: 'people' | 'expenses' | 'payments'
  const [activeTab, setActiveTab] = useState('people');
  const [selectedPersonTab, setSelectedPersonTab] = useState('all'); // 'all' or personId
  const [searchQuery, setSearchQuery] = useState('');
  const [billCategoryFilter, setBillCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('expensesplitter_group_view_mode');
      return saved === 'cards' || saved === 'table' ? saved : 'table';
    } catch {
      return 'table';
    }
  }); // 'table' (referenced bill design) | 'cards'
  // Group-wide visibility is derived from the server data, not stored
  // locally: ON when every non-host member can view all bills (or there
  // are no non-host members yet), OFF otherwise. There is no separate
  // group-level flag in the DB; the bulk toggle below sets the per-person
  // flags, and this value follows them.
  const groupBillsVisible = useMemo(() => {
    const friends = people.filter((p) => !p.isHost);
    return friends.length === 0 || friends.every((p) => p.canViewAllBills !== false);
  }, [people]);

  useEffect(() => {
    try {
      localStorage.setItem('expensesplitter_group_view_mode', viewMode);
    } catch {}
  }, [viewMode]);

  // Graph state: 'spending' (Line chart) | 'category' (Donut chart)
  // Spending by Category is the default graph; the Spending Timeline
  // (Household Spending Overview) is one toggle away.
  const [chartMode, setChartMode] = useState('category');
  const [chartPeriod, setChartPeriod] = useState('This year');
  const [hoveredChartIdx, setHoveredChartIdx] = useState(null);
  const [hoveredCatName, setHoveredCatName] = useState(null);

  // Modals
  const [isPersonModalOpen, setIsPersonModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [isGroupShareModalOpen, setIsGroupShareModalOpen] = useState(false);
  const [paymentModalDefaults, setPaymentModalDefaults] = useState({
    fromPersonId: null,
    toPersonId: null,
  });

  // Dedicated Quick Payment Entry Modal (Requirement 3: Write amount paid)
  const [quickPayPerson, setQuickPayPerson] = useState(null);
  const [quickPayAmount, setQuickPayAmount] = useState('');
  const [quickPayMode, setQuickPayMode] = useState('online');
  const [quickPayLoading, setQuickPayLoading] = useState(false);
  // Which bill the quick payment settles (null = whole remaining balance).
  const [quickPayExpenseId, setQuickPayExpenseId] = useState(null);
  const [quickPayDate, setQuickPayDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Custom inline errors for the quick-pay form (it is `noValidate`:
  // the browser never shows its own bubbles).
  const [quickPayErrors, setQuickPayErrors] = useState({});
  const clearQuickPayError = (field) =>
    setQuickPayErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  // Payment accept/reject states
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetPayment, setRejectTargetPayment] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [rejectError, setRejectError] = useState('');
  const [acceptingId, setAcceptingId] = useState(null);

  // Undo payment states (host-only: remove an accepted payment record so
  // the bill goes back to Pending / Half Paid)
  const [undoDialogOpen, setUndoDialogOpen] = useState(false);
  const [undoTargetPayment, setUndoTargetPayment] = useState(null);
  const [undoingId, setUndoingId] = useState(null);

  // Clear bill states (host-only: mark a bill settled without a payment —
  // adjusted against an earlier payment, or forgiven)
  const [clearTarget, setClearTarget] = useState(null);
  const [clearReason, setClearReason] = useState('');
  const [clearing, setClearing] = useState(false);

  // Settle confirmation dialog states
  const [settleDialogOpen, setSettleDialogOpen] = useState(false);
  const [settling, setSettling] = useState(false);

  // Delete Space dialog states (Requirement 1: Host and Admin can delete)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);

  // Detail Person Drawer / Modal
  const [detailPerson, setDetailPerson] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(null);

      const [groupRes, expRes, payRes] = await Promise.all([
        api.get(`/groups/${groupId}`),
        api.get(`/groups/${groupId}/expenses`),
        api.get(`/groups/${groupId}/payments`),
      ]);

      if (groupRes.success) {
        setGroup(groupRes.data.group);
        setPeople(groupRes.data.people || []);
        setSummary(groupRes.data.summary || null);
        setIsHost(groupRes.data.isHost);
      }
      if (expRes.success) {
        setExpenses(expRes.data || []);
      }
      if (payRes.success) {
        setPayments(payRes.data || []);
      }
    } catch (err) {
      setFetchError(err.message || 'Failed to load group details');
      addToast(err.message || 'Failed to load group details', 'error');
    } finally {
      setLoading(false);
    }
  }, [groupId, addToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Settle & Reopen Handlers
  const handleConfirmSettle = async () => {
    if (!summary?.isSettledReady) {
      addToast('All balances must be ₹0 before settling the group', 'error');
      return;
    }
    try {
      setSettling(true);
      await api.post(`/groups/${groupId}/settle`);
      addToast('Group has been settled and locked! 🎉', 'success');
      setSettleDialogOpen(false);
      fetchData();
    } catch (err) {
      addToast(err.message || 'Failed to settle group', 'error');
    } finally {
      setSettling(false);
    }
  };

  const handleReopenGroup = async () => {
    try {
      await api.post(`/groups/${groupId}/reopen`);
      addToast('Group reopened for new entries!', 'success');
      fetchData();
    } catch (err) {
      addToast(err.message || 'Failed to reopen group', 'error');
    }
  };

  const handleDeleteGroup = async () => {
    try {
      setDeletingGroup(true);
      await api.delete(`/groups/${groupId}`);
      addToast(`"${group?.name || 'Space'}" deleted successfully`, 'success');
      setDeleteDialogOpen(false);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      addToast(err.message || 'Failed to delete space', 'error');
    } finally {
      setDeletingGroup(false);
    }
  };

  const handleAcceptPayment = async (paymentId) => {
    try {
      setAcceptingId(paymentId);
      const res = await api.post(`/groups/${groupId}/payments/${paymentId}/accept`);
      if (res.success) {
        const superseded = res.supersededCount || 0;
        addToast(
          superseded > 0
            ? `Payment accepted! ${superseded} older request${superseded === 1 ? '' : 's'} for this bill ${superseded === 1 ? 'was' : 'were'} closed. 🤝`
            : 'Payment accepted and credited to ledger! 🤝',
          'success'
        );
        fetchData();
      }
    } catch (err) {
      addToast(err.message || 'Failed to accept payment', 'error');
    } finally {
      setAcceptingId(null);
    }
  };

  const handleOpenUndoDialog = (payment) => {
    setUndoTargetPayment(payment);
    setUndoDialogOpen(true);
  };

  const handleConfirmUndoPayment = async () => {
    if (!undoTargetPayment) return;
    try {
      setUndoingId(undoTargetPayment.id);
      const res = await api.delete(`/groups/${groupId}/payments/${undoTargetPayment.id}`);
      if (res.success) {
        addToast('Payment undone. The bill is back to pending.', 'success');
        setUndoDialogOpen(false);
        setUndoTargetPayment(null);
        fetchData();
      }
    } catch (err) {
      addToast(err.message || 'Failed to undo payment', 'error');
    } finally {
      setUndoingId(null);
    }
  };

  const handleOpenRejectModal = (payment) => {
    setRejectTargetPayment(payment);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleRejectPayment = async (e) => {
    e.preventDefault();
    if (!rejectTargetPayment) return;
    if (!rejectReason.trim()) {
      setRejectError('Provide a clear reason why this payment cannot be accepted.');
      return;
    }
    setRejectError('');
    try {
      setRejecting(true);
      const res = await api.post(`/groups/${groupId}/payments/${rejectTargetPayment.id}/reject`, {
        reason: rejectReason.trim(),
      });
      if (res.success) {
        addToast('Payment rejected. Friend has been notified.', 'success');
        setRejectModalOpen(false);
        fetchData();
      }
    } catch (err) {
      addToast(err.message || 'Failed to reject payment', 'error');
    } finally {
      setRejecting(false);
    }
  };

  // Open the record-payment panel for a person, optionally linked to one
  // bill. When a bill is linked, the amount prefills from that bill's
  // remaining share and the payment is recorded against that bill.
  const openQuickPay = (person, { expenseId = null, amountPaise = null } = {}) => {
    if (!person) return;
    setQuickPayPerson(person);
    setQuickPayExpenseId(expenseId);
    setQuickPayDate(new Date().toISOString().split('T')[0]);
    setQuickPayAmount(
      amountPaise != null && amountPaise > 0
        ? paiseToRupees(amountPaise)
        : person.remainingToPay > 0
        ? paiseToRupees(person.remainingToPay)
        : ''
    );
  };

  // Pick a bill inside the record-payment panel: the amount prefills from
  // that bill's remaining share. Passing null means the whole balance.
  const handleQuickPayBillSelect = (rowOrNull) => {
    if (!rowOrNull) {
      setQuickPayExpenseId(null);
      setQuickPayAmount(
        quickPayPerson?.remainingToPay > 0 ? paiseToRupees(quickPayPerson.remainingToPay) : ''
      );
      return;
    }
    setQuickPayExpenseId(rowOrNull.expenseId);
    setQuickPayAmount(paiseToRupees(rowOrNull.leftShare));
  };

  // Requirement 3: Dedicated "Write Amount Paid" submission
  const handleQuickPaySubmit = async (e) => {
    e.preventDefault();
    if (!quickPayPerson) return;

    // Custom validation — failures are shown inline under their field.
    const nextErrors = {};
    const amountNum = parseFloat(quickPayAmount);
    if (parsePositiveAmount(quickPayAmount) === null) {
      nextErrors.amount = 'Enter an amount greater than ₹0.';
    }
    if (!quickPayDate) {
      nextErrors.date = 'Choose a payment date.';
    } else if (!isValidDateString(quickPayDate)) {
      nextErrors.date = 'That date is not valid.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setQuickPayErrors(nextErrors);
      return;
    }
    setQuickPayErrors({});

    try {
      setQuickPayLoading(true);
      const hostPerson = people.find((p) => p.isHost) || people[0];
      // Today's payments carry the actual time; a past date is recorded at
      // the start of that day.
      const todayStr = new Date().toISOString().split('T')[0];
      const res = await api.post(`/groups/${groupId}/payments`, {
        fromPersonId: quickPayPerson.id,
        toPersonId: hostPerson.id,
        expenseId: quickPayExpenseId || undefined,
        amount: rupeesToPaise(amountNum),
        date: quickPayDate === todayStr ? new Date().toISOString() : new Date(quickPayDate).toISOString(),
        mode: quickPayMode,
        description: `Direct payment recorded for ${quickPayPerson.name}`,
      });

      if (res.success) {
        // Same pending rule as the status dropdown: a non-host member's
        // payment waits for host approval, so do not claim it is recorded
        // as paid until the returned payment is actually accepted.
        if (res.data?.status === 'pending') {
          addToast(res.message || 'Payment submitted — waiting for the host to accept it.', 'info');
        } else {
          addToast(`Payment of ₹${amountNum.toLocaleString('en-IN')} recorded for ${quickPayPerson.name}! ✨`, 'success');
        }
        setQuickPayPerson(null);
        setQuickPayAmount('');
        setQuickPayExpenseId(null);
        fetchData();
      } else {
        throw new Error(res.error?.message || 'Failed to record payment');
      }
    } catch (err) {
      addToast(err.message || 'Failed to record payment', 'error');
    } finally {
      setQuickPayLoading(false);
    }
  };

  const handleWhatsAppQuickShare = (person) => {
    const owes = person.remainingToPay > 0;
    const isOwed = person.groupOwesYou > 0;
    const balanceLine = owes
      ? `• To pay: ${formatINR(person.remainingToPay)}`
      : isOwed
      ? `• To receive: ${formatINR(person.groupOwesYou)}`
      : `• All clear (₹0.00)`;

    const text = encodeURIComponent(`Expense Splitter • ${group?.name || 'Group'}
Statement for ${person.name}:
• Total Share: ${formatINR(person.shareSplitsTotal)}
• Paid / Repaid: ${formatINR(person.acceptedSentPaymentsTotal)}
${balanceLine}`);

    let cleanPhone = (person.phone || '').replace(/[^0-9]/g, '');
    if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;
    const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleGroupWhatsAppShare = () => {
    if (!group || !summary) return;
    const text = encodeURIComponent(`Expense Splitter • ${group.name}
Group Billing Summary:
• Total Spent: ${formatINR(summary.totalSpent)}
• Total Repaid: ${formatINR(summary.totalReceived)}
• Pending Collection: ${formatINR(summary.totalPending)}
• Total Members: ${people.length}

Join group or view statements here:
${window.location.origin}/dashboard`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  // Helper for computing Person's Bill Status
  const getPersonStatus = (person) => {
    const totalShare = person.shareSplitsTotal || 0;
    const paid = person.acceptedSentPaymentsTotal || 0;
    const remaining = person.remainingToPay || 0;
    const groupOwesYou = person.groupOwesYou || 0;

    if (totalShare === 0) return { label: 'All Clear', key: 'settled', className: 'status settled' };
    // Owed money beats "Paid": a host who fronted the bills has nothing left
    // to pay but is still owed, so they are "To Receive", not "Paid".
    if (groupOwesYou > 0) return { label: 'To Receive', key: 'to-receive', className: 'status settled' };
    if (remaining <= 0) return { label: 'Paid', key: 'paid', className: 'status paid' };
    if (paid > 0 && remaining > 0) return { label: 'Half Paid', key: 'half', className: 'status half' };
    return { label: 'Pending', key: 'pending', className: 'status pending' };
  };

  // The status dropdown is a shortcut that records a real payment. The
  // status shown on a row is always derived from payment records, never
  // stored on the bill, so changing it here must create a payment:
  // "Paid" records the full remaining share at once (no panel);
  // "Half Paid" opens the record-payment panel prefilled with the remaining
  // amount and this bill linked, so that exact bill flips. Going back to
  // "Pending" is not possible here — an existing payment can only be
  // changed from the Repayments tab.
  //
  // One exception: "Cleared" (host-only) settles the bill without any
  // payment — adjusted against an earlier payment, or forgiven. It is a
  // stored marker on the bill's split, not a payment, so it opens a
  // reason dialog instead of recording anything. Reversing it is the one
  // way back to "Pending" from this dropdown.
  const handleUpdateSplitStatus = async (row, newStatus) => {
    // A settled group is locked: no status changes.
    if (group?.status !== 'active') return;
    if (newStatus === row.status) return;
    const { personId, person } = row;
    // A cleared row shows ₹0 left, but its real remaining share is what
    // is left after payments already recorded on it.
    const effectiveLeft = row.isCleared
      ? Math.max(0, row.totalShare - row.paidShare)
      : row.leftShare;

    if (newStatus === 'Cleared') {
      if (!isHost) return;
      setClearTarget(row);
      setClearReason('');
      return;
    }

    if (newStatus === 'Pending') {
      // Reversing a clear: the host puts the bill back to Pending.
      if (row.status === 'Cleared') {
        if (!isHost) return;
        try {
          const unclearRes = await api.post(`/groups/${groupId}/expenses/${row.expenseId}/unclear`, { personId });
          // The demo fallback answers unknown routes with a hollow
          // success — only trust the call if the split came back uncleared.
          if (!unclearRes.success || unclearRes.data?.isCleared !== false) {
            throw new Error('Failed to reopen bill');
          }
          addToast(`"${row.title}" is pending again.`, 'info');
          fetchData();
        } catch (err) {
          addToast(err.message || 'Failed to reopen bill', 'error');
        }
        return;
      }
      addToast('Status comes from recorded payments — record a payment to move it forward.', 'info');
      return;
    }

    // Paid / Half Paid on a cleared row: reopen it first so the payment
    // lands on a live bill, then continue with the normal flow. (The
    // backend also drops the marker when a payment is recorded against
    // the bill, so a payment can never stay hidden behind a clear.)
    // Refresh after reopening so the record-payment panel sees the bill
    // live again with its restored remainder.
    if (row.isCleared) {
      try {
        const unclearRes = await api.post(`/groups/${groupId}/expenses/${row.expenseId}/unclear`, { personId });
        if (!unclearRes.success || unclearRes.data?.isCleared !== false) {
          throw new Error('Failed to reopen bill');
        }
        await fetchData();
      } catch (err) {
        addToast(err.message || 'Failed to reopen bill', 'error');
        return;
      }
    }

    if (newStatus === 'Paid') {
      if (!effectiveLeft || effectiveLeft <= 0) return;
      const hostPerson = people.find((p) => p.isHost) || people[0];
      try {
        const res = await api.post(`/groups/${groupId}/payments`, {
          fromPersonId: personId,
          toPersonId: hostPerson.id,
          expenseId: row.expenseId,
          amount: effectiveLeft,
          date: new Date().toISOString(),
          mode: 'online',
          description: `Full payment for ${row.title}`,
        });
        if (res.success) {
          // A non-host member's payment is created as PENDING (the host must
          // accept it in Repayments), so the bill stays Pending until then.
          // Only toast "marked as Paid" when the payment was actually
          // accepted; otherwise say it is waiting for the host.
          if (res.data?.status === 'pending') {
            addToast(res.message || 'Payment submitted — waiting for the host to accept it.', 'info');
          } else {
            addToast(`${person?.name || 'Member'}'s share of ${row.title} marked as Paid! ✨`, 'success');
          }
          fetchData();
        } else {
          throw new Error(res.error?.message || 'Failed to record payment');
        }
      } catch (err) {
        addToast(err.message || 'Failed to record payment', 'error');
      }
      return;
    }

    // 'Half Paid' — open the record-payment panel for this bill.
    openQuickPay(person, { expenseId: row.expenseId, amountPaise: effectiveLeft });
  };

  // Host marks a bill cleared: settled without a payment. A reason is
  // required — the two quick picks cover the common cases in one tap.
  const handleConfirmClear = async (e) => {
    e?.preventDefault?.();
    if (!clearTarget || !clearReason.trim()) return;
    try {
      setClearing(true);
      const res = await api.post(
        `/groups/${groupId}/expenses/${clearTarget.expenseId}/clear`,
        { personId: clearTarget.personId, reason: clearReason.trim() }
      );
      // Only trust the call if the split came back cleared: the demo
      // fallback answers unknown routes with a hollow success.
      if (res.success && res.data?.isCleared) {
        addToast(
          `"${clearTarget.title}" marked cleared${
            res.closedCount > 0
              ? ` — ${res.closedCount} pending request${res.closedCount === 1 ? '' : 's'} closed`
              : ''
          }.`,
          'success'
        );
        setClearTarget(null);
        setClearReason('');
        fetchData();
      } else {
        throw new Error(res.error?.message || 'Failed to clear bill');
      }
    } catch (err) {
      addToast(err.message || 'Failed to clear bill', 'error');
    } finally {
      setClearing(false);
    }
  };

  // Card & Bill Visible to Group Toggle Handlers
  const handleToggleGroupVisibility = async () => {
    const nextState = !groupBillsVisible;
    try {
      // The real bulk endpoint: POST /permissions/view-all (host only).
      // The old PATCH /people/bulk route never existed, so every toggle
      // 404d and the catch below faked success locally.
      await api.post(`/groups/${groupId}/permissions/view-all`, { enabled: nextState });
      // The bulk endpoint sets the flag for every non-host member; mirror
      // that locally so the derived header state follows.
      setPeople((prev) =>
        prev.map((p) => (p.isHost ? p : { ...p, canViewAllBills: nextState }))
      );
      addToast(
        nextState
          ? 'Card & bills are now visible to the group 👁️'
          : 'Card & bills are now private (members only see own bills) 🔒',
        'info'
      );
    } catch (err) {
      // Change nothing locally: the server still holds the old flags, and
      // the header state is derived from them, so it stays correct.
      addToast(err.message || 'Failed to update visibility', 'error');
    }
  };

  // Per-person visibility handler. Retained (with the PATCH
  // /people/:id/permissions endpoint wiring) even though the Dec 2026 UI
  // simplification removed its buttons: the toolbar toggle is now the only
  // visibility control, and this can be re-wired to a button in one line.
  const handleTogglePersonVisibility = async (person) => {
    const nextState = person.canViewAllBills === false;
    try {
      await api.patch(`/groups/${groupId}/people/${person.id}/permissions`, {
        canViewAllBills: nextState,
      });
      setPeople((prev) =>
        prev.map((p) => (p.id === person.id ? { ...p, canViewAllBills: nextState } : p))
      );
      addToast(
        nextState
          ? `${person.name}'s bills are now visible to group 👁️`
          : `${person.name}'s bills are now private 🔒`,
        'info'
      );
    } catch (err) {
      // Change nothing locally: the server still holds the old flag.
      addToast(err.message || 'Failed to update visibility', 'error');
    }
  };

  // Total remaining calculation
  const totalRemainingDues = useMemo(() => {
    return people.reduce((sum, p) => sum + Math.max(0, p.remainingToPay || 0), 0);
  }, [people]);

  const unpaidMembers = useMemo(() => {
    return people.filter((p) => p.remainingToPay > 0);
  }, [people]);

  const repaidPercent = useMemo(() => {
    if (!summary || summary.totalSpent === 0) return 0;
    return Math.min(100, Math.round((summary.totalReceived / summary.totalSpent) * 100));
  }, [summary]);

  // Dynamic Category Stats for Donut Chart
  const categoryStats = useMemo(() => {
    const map = {};
    expenses.forEach((exp) => {
      const catKey = getBillCategory(exp);
      const catInfo = getCategoryDetails(catKey);
      map[catInfo.label] = (map[catInfo.label] || 0) + (exp.totalAmount || 0);
    });

    const total = summary?.totalSpent || 1;
    const categories = Object.keys(map).map((catName) => {
      const catKey = catName.toLowerCase();
      const color = CATEGORY_COLORS[catKey] || CATEGORY_COLORS[catName] || 'var(--decor-steel)';
      return {
        name: catName,
        amount: map[catName],
        percent: Math.round((map[catName] / total) * 100),
        color,
      };
    });

    if (categories.length === 0) {
      categories.push({ name: 'General', amount: summary?.totalSpent || 0, percent: 100, color: 'var(--decor-blue)' });
    }
    categories.sort((a, b) => b.amount - a.amount);
    return categories;
  }, [expenses, summary]);

  // Donut chart conic gradient
  const donutGradient = useMemo(() => {
    if (!categoryStats.length) return 'conic-gradient(var(--decor-blue) 0% 100%)';
    let curr = 0;
    const slices = categoryStats.map((item) => {
      const start = curr;
      curr += item.percent;
      return `${item.color} ${start}% ${curr}%`;
    });
    return `conic-gradient(${slices.join(', ')})`;
  }, [categoryStats]);

  // Line Chart Curve Data (Realistic, clean smooth curve without peak collision)
  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const monthlyTotals = new Array(12).fill(0);
    expenses.forEach((exp) => {
      if (exp.date) {
        const d = new Date(exp.date);
        const m = d.getMonth();
        if (m >= 0 && m < 12) {
          monthlyTotals[m] += (exp.totalAmount || 0) / 100;
        }
      }
    });

    const hasRealMonthlyData = monthlyTotals.some((val) => val > 0);
    // Never invent numbers: with no dated expenses the chart plots the real
    // all-zero line and the UI shows an empty-state message instead.
    const baseVals = monthlyTotals;

    const maxVal = Math.max(...baseVals, 1000);
    const width = 700;
    const height = 150;
    const padB = 10;
    const padT = 15;
    const usableH = height - padB - padT;

    const points = baseVals.map((val, idx) => {
      const x = (idx / (baseVals.length - 1)) * width;
      const norm = maxVal > 0 ? val / maxVal : 0;
      const y = height - padB - norm * usableH;
      return { x, y, value: val };
    });

    let curvePath = '';
    if (points.length > 0) {
      curvePath = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? i : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2] || p2;
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        curvePath += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
    }
    const areaPath = `${curvePath} L ${width} ${height} L 0 ${height} Z`;

    return { months, points, curvePath, areaPath, maxVal, hasRealMonthlyData };
  }, [summary, expenses]);

  // Filtered members list
  // A non-host member whose own flag is off sees only their own bills:
  // only their own card and tab are shown, and the group totals strip is
  // hidden. The bills table itself is already filtered server-side, so it
  // needs no change. When the viewer is the host, a visible member, or
  // has no linked person record, nothing is restricted.
  const viewerPerson = people.find((p) => p.linkedUserId === user?.id);
  const viewerCanViewAll = isHost || viewerPerson?.canViewAllBills !== false;
  const isHiddenViewer = !viewerCanViewAll && !!viewerPerson;

  const filteredPeople = useMemo(() => {
    return people.filter((p) => {
      if (isHiddenViewer && String(p.id) !== String(viewerPerson.id)) return false;
      const matchesTab = selectedPersonTab === 'all' || String(p.id) === selectedPersonTab;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch = !query || p.name?.toLowerCase().includes(query) || p.phone?.includes(query);
      return matchesTab && matchesSearch;
    });
  }, [people, selectedPersonTab, searchQuery, isHiddenViewer, viewerPerson]);

  // Expand expenses into individual per-person bill rows (Requirements 3 & 5).
  // Paid/left per row is derived from real payment records, NOT from the
  // expense's paymentStatus label: each participant's accepted sent payments
  // are allocated FIFO over their rows in expense-date order, so the table
  // always agrees with the summary cards and the Repayments tab. An
  // overpayment lands on the person's last row, so every rupee appears
  // exactly once.
  const allIndividualRows = useMemo(() => {
    const rows = [];

    expenses.forEach((exp) => {
      const catKey = getBillCategory(exp);
      const catInfo = getCategoryDetails(catKey);
      const payer =
        exp.paidByPerson ||
        people.find((p) => p.id === exp.paidByPersonId) ||
        people[0];

      const validSplits =
        Array.isArray(exp.splits) && exp.splits.length > 0
          ? exp.splits
          : people.length > 0
          ? people.map((p) => ({
              personId: p.id,
              amount: Math.round(exp.totalAmount / people.length),
            }))
          : [{ personId: exp.paidByPersonId, amount: exp.totalAmount }];

      validSplits.forEach((split) => {
        // Prefer the full person record (with computed totals) over the
        // minimal nested person ({id, name, isHost}) the expenses API
        // attaches to each split. The nested object has no totals, so a
        // record-payment panel opened from a bill row showed ₹0 everywhere
        // and previewed the wrong remaining amount.
        const participant =
          people.find((p) => String(p.id) === String(split.personId)) ||
          split.person ||
          payer;

        const totalShare = Number(split.amount || Math.round(exp.totalAmount / (validSplits.length || 1)));

        rows.push({
          rowId: `${exp.id}-${participant?.id || 'gen'}`,
          expenseId: exp.id,
          bill: exp,
          title: exp.title,
          category: catKey,
          catInfo,
          date: exp.date,
          splitType: exp.splitType,
          totalAmount: exp.totalAmount,
          person: participant,
          personId: participant?.id,
          payer,
          totalShare,
          paidShare: 0,
          leftShare: totalShare,
          status: 'Pending',
          // Host-set "Cleared" marker from the split (settled without a
          // payment). The flag arrives with the expenses fetch.
          isCleared: Boolean(split.isCleared),
          clearedReason: split.clearedReason || '',
        });
      });
    });

    // Per-bill allocation: a payment linked to a bill (expenseId) settles
    // THAT bill's row first, even if FIFO would put the money on an older
    // row. Unlinked payments still allocate FIFO, oldest owed row first.
    // Invariants (match the person cards): a person's rows sum to their
    // accepted sent payments (Paid) and to their remainingToPay (Left).
    // A row for an expense the participant paid themselves is already
    // settled by fronting it, so its Left is 0 and it never consumes from
    // the FIFO pool; sent payments allocate over the rows the person owes.
    const acceptedByPerson = new Map();
    payments
      .filter((p) => p.status === 'accepted')
      .forEach((p) => {
        if (!acceptedByPerson.has(p.fromPersonId)) acceptedByPerson.set(p.fromPersonId, []);
        acceptedByPerson.get(p.fromPersonId).push(p);
      });
    const rowsByPerson = new Map();
    rows.forEach((row) => {
      if (!rowsByPerson.has(row.personId)) rowsByPerson.set(row.personId, []);
      rowsByPerson.get(row.personId).push(row);
    });
    rowsByPerson.forEach((personRows, personId) => {
      const person = people.find((p) => p.id === personId);
      const personPayments = acceptedByPerson.get(personId) || [];
      const total = Math.max(0, person?.acceptedSentPaymentsTotal || 0);

      // 1. Linked payments apply to their own row, capped at the row's
      // share. Anything over the share, and any linked payment with no
      // matching row, falls back into the FIFO pool via the total below.
      let pool = total;
      personRows.forEach((row) => {
        const linked = personPayments
          .filter((p) => p.expenseId && p.expenseId === row.expenseId)
          .reduce((s, p) => s + (p.amount || 0), 0);
        const applied = Math.min(linked, row.totalShare);
        row.paidShare = applied;
        row.leftShare = row.totalShare - applied;
        pool -= applied;
      });
      pool = Math.max(0, pool);

      const dated = [...personRows].sort(
        (a, b) => new Date(a.date || 0) - new Date(b.date || 0)
      );
      // Cleared rows need no money: they never consume from the FIFO pool
      // (and a cleared last row must not absorb an overpayment), so they
      // stay out of both allocation lists.
      const owedRows = dated.filter((r) => r.personId !== r.bill.paidByPersonId && !r.isCleared);
      const frontedRows = dated.filter((r) => r.personId === r.bill.paidByPersonId && !r.isCleared);
      // 2. FIFO pool over owed rows, oldest first.
      owedRows.forEach((row, idx) => {
        const isLastOwed = idx === owedRows.length - 1;
        // The last owed row absorbs any overpayment so no rupee is lost.
        const add = isLastOwed ? pool : Math.min(row.leftShare, pool);
        row.paidShare += add;
        row.leftShare = Math.max(0, row.totalShare - row.paidShare);
        pool = Math.max(0, pool - add);
      });
      frontedRows.forEach((row, idx) => {
        // Settled by fronting; only absorbs spillover if the person paid in
        // more than they owed.
        const isLastFronted = idx === frontedRows.length - 1;
        const add = isLastFronted ? pool : 0;
        row.paidShare += add;
        row.leftShare = 0;
        pool = Math.max(0, pool - add);
      });
      dated.forEach((row) => {
        // A cleared bill shows nothing left, whatever was paid on it
        // before it was cleared, and its own status — not Paid.
        if (row.isCleared) {
          row.leftShare = 0;
          row.status = 'Cleared';
          return;
        }
        row.status =
          row.leftShare === 0 ? 'Paid' : row.paidShare > 0 ? 'Half Paid' : 'Pending';
      });
    });

    return rows;
  }, [expenses, people, payments]);

  // Unpaid rows for the person in the record-payment panel, oldest first.
  // Used by the bill picker so the payment can be linked to one bill.
  const quickPayUnpaidRows = useMemo(() => {
    if (!quickPayPerson) return [];
    return allIndividualRows
      .filter((r) => r.personId === quickPayPerson.id && r.leftShare > 0)
      .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
  }, [allIndividualRows, quickPayPerson]);

  // Base amount for the record-payment preview: the selected bill's
  // remaining share when a bill is picked, otherwise the person's total
  // remaining balance. The preview's "left" and status describe the bill
  // being paid, not the person's overall balance.
  const quickPayPreviewBasePaise = useMemo(() => {
    if (!quickPayPerson) return 0;
    if (quickPayExpenseId) {
      const row = quickPayUnpaidRows.find((r) => r.expenseId === quickPayExpenseId);
      if (row) return row.leftShare;
    }
    return quickPayPerson.remainingToPay || 0;
  }, [quickPayPerson, quickPayExpenseId, quickPayUnpaidRows]);

  // Filtered individual bill rows
  const visibleBillRows = useMemo(() => {
    return allIndividualRows.filter((row) => {
      // 1. Filter by person tab
      const matchesPerson =
        selectedPersonTab === 'all' || String(row.personId) === selectedPersonTab;

      // 2. Filter by category
      const matchesCategory =
        billCategoryFilter === 'all' || row.category === billCategoryFilter.toLowerCase();

      // 3. Filter by search query
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        row.title?.toLowerCase().includes(query) ||
        row.category?.toLowerCase().includes(query) ||
        row.person?.name?.toLowerCase().includes(query) ||
        row.payer?.name?.toLowerCase().includes(query);

      return matchesPerson && matchesCategory && matchesSearch;
    });
  }, [allIndividualRows, selectedPersonTab, billCategoryFilter, searchQuery]);

  const visibleBills = visibleBillRows;

  // Loading Skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-background text-text flex flex-col transition-colors">
        <Navbar />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="w-48 h-8 bg-surface rounded-[20px] skeleton-shimmer" />
          <Skeleton className="h-[132px] w-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard count={4} />
          </div>
        </main>
      </div>
    );
  }

  // Error State
  if (fetchError && !group) {
    return (
      <div className="min-h-screen bg-background text-text flex flex-col transition-colors">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-4 max-w-md mx-auto w-full">
          <ErrorState
            title="Failed to load space"
            error={fetchError}
            onRetry={fetchData}
            className="w-full"
          />
        </div>
      </div>
    );
  }

  const hostPerson = people.find((p) => p.isHost) || people[0];
  const currentPerson = people.find((p) => p.linkedUserId === user?.id);

  return (
    <div className="min-h-screen bg-background text-text flex flex-col pb-24 sm:pb-12 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Breadcrumb & Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text transition font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Spaces
            </Link>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-light text-text tracking-tight leading-tight">
                {group.name}
              </h1>
              {isHost && group.status === 'active' && !group.isFrozen && (
                <button
                  type="button"
                  onClick={() => setIsEditGroupModalOpen(true)}
                  className="neu-btn neu-btn-icon min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 text-text-muted hover:text-text cursor-pointer"
                  title="Edit space details"
                  aria-label="Edit space details"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
              <Badge
                variant={group.status === 'active' ? 'active' : 'settled'}
                size="sm"
                showIcon
              >
                {group.status === 'active' ? 'Active Space' : 'Settled (Locked)'}
              </Badge>
              {group.isFrozen && (
                <Badge variant="danger" size="sm">
                  🔒 Frozen by Admin
                </Badge>
              )}
            </div>
            {group.date && (
              <div className="flex items-center gap-1.5 text-xs text-text-muted font-medium">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatDate(group.date)}</span>
                {group.description && <span>• {group.description}</span>}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {group.status === 'active' && !group.isFrozen && (
              <>
                {isHost && (
                  <>
                    <Button
                      onClick={() => setIsExpenseModalOpen(true)}
                      variant="primary"
                      size="sm"
                      iconLeft={<Plus className="w-4 h-4 font-bold" />}
                    >
                      Add Expense
                    </Button>
                    <Button
                      onClick={() => setIsPersonModalOpen(true)}
                      variant="secondary"
                      size="sm"
                      iconLeft={<Users className="w-3.5 h-3.5" />}
                    >
                      Add Person
                    </Button>
                  </>
                )}
                {!isHost && currentPerson && (
                  <Button
                    onClick={() => {
                      setPaymentModalDefaults({
                        fromPersonId: currentPerson.id,
                        toPersonId: hostPerson?.id || null,
                      });
                      setIsPaymentModalOpen(true);
                    }}
                    variant="primary"
                    size="sm"
                    iconLeft={<CreditCard className="w-4 h-4" />}
                  >
                    Submit Payment
                  </Button>
                )}
                {/* Group Share Options (Requirement 4) */}
                <Button
                  onClick={() => setIsGroupShareModalOpen(true)}
                  variant="secondary"
                  size="sm"
                  iconLeft={<Share2 className="w-3.5 h-3.5 text-primary" />}
                >
                  Share Space
                </Button>
                {isHost && summary?.isSettledReady && (
                  <Button
                    onClick={() => setSettleDialogOpen(true)}
                    variant="success"
                    size="sm"
                    iconLeft={<Lock className="w-3.5 h-3.5" />}
                  >
                    Settle Space
                  </Button>
                )}
              </>
            )}
            {group.status === 'settled' && isHost && (
              <Button
                onClick={handleReopenGroup}
                variant="secondary"
                size="sm"
                iconLeft={<Unlock className="w-3.5 h-3.5" />}
              >
                Reopen Space
              </Button>
            )}
            {(isHost || user?.role === 'admin') && (
              <Button
                onClick={() => setDeleteDialogOpen(true)}
                variant="danger-outline"
                size="sm"
                iconLeft={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Space
              </Button>
            )}
          </div>
        </div>

        {/* Group summary — one strip above the bills, not four equal cards
            below them. Pending Dues is the number the host watches, so it
            gets the wide, calm left side; Overall Bills, Total Paid and
            Settlement Health sit as quieter rows on the right. */}
        {!isHiddenViewer && summary && (
          <section aria-label="Billing summary" className="bg-surface rounded-[20px] shadow-low p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center gap-5 md:gap-0">
              <div className="md:flex-[1.5] md:pr-8 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" />
                  Pending Dues
                </span>
                <strong className="block mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums text-warning">
                  {formatINR(totalRemainingDues)}
                </strong>
                <p className="text-xs text-text-muted mt-1">
                  {unpaidMembers.length} member{unpaidMembers.length === 1 ? '' : 's'} have balances
                </p>
                <div className="flex items-center -space-x-1.5 mt-3">
                  {unpaidMembers.slice(0, 4).map((mItem) => (
                    <span
                      key={mItem.id}
                      className="avatar-badge avatar-badge-sm bg-primary"
                      title={mItem.name}
                    >
                      {mItem.name.slice(0, 2).toUpperCase()}
                    </span>
                  ))}
                  {unpaidMembers.length > 4 && (
                    <span className="text-[10px] text-text-muted font-bold pl-2">
                      +{unpaidMembers.length - 4}
                    </span>
                  )}
                </div>
              </div>

              <div className="md:flex-1 md:border-l md:border-border md:pl-8 space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs text-text-muted">
                    Overall Bills
                    <span className="block text-[11px]">Across {expenses.length} bills recorded</span>
                  </span>
                  <strong className="font-mono tabular-nums text-base font-extrabold text-text shrink-0">
                    {formatINR(summary.totalSpent)}
                  </strong>
                </div>

                <div className="pt-4 border-t border-border">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs text-text-muted">
                      Total Paid
                      <span className="block text-[11px]">{repaidPercent}% of total bills collected</span>
                    </span>
                    <strong className="font-mono tabular-nums text-base font-extrabold text-primary shrink-0">
                      {formatINR(summary.totalReceived)}
                    </strong>
                  </div>
                  <AnimatedProgressBar percent={repaidPercent} />
                </div>

                <div className="pt-4 border-t border-border">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs text-text-muted">
                      Settlement Health
                      <span className="block text-[11px]">
                        {unpaidMembers.length === 0
                          ? 'All roommate bills are ₹0.00'
                          : 'Pending member contributions'}
                      </span>
                    </span>
                    <strong className="text-base font-extrabold text-text shrink-0">
                      {unpaidMembers.length === 0 ? (
                        <span className="text-primary text-xl">All Settled! 🎉</span>
                      ) : (
                        <span>{unpaidMembers.length} Pending</span>
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* MAIN NAVIGATION TABS */}
        <Tabs
          tabs={[
            { id: 'people', label: 'Bills', icon: Receipt, count: allIndividualRows.length },
            { id: 'expenses', label: 'All Expenses', icon: List, count: expenses.length },
            {
              id: 'payments',
              label: 'Repayments',
              icon: CreditCard,
              count: payments.length,
              badgeAlert: Boolean(summary && summary.totalPending > 0),
            },
          ]}
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab)}
        />

        {/* TAB 1: REFERENCED BILL DESIGN & ROOMMATE BILLING */}
        {activeTab === 'people' && (
          <div className="space-y-6 animate-fade-in">
            {/* The Bills Panel (Figma Referenced Bill Design) */}
            <div className="bills-panel">
              {/* Bills Header — title on top, one toolbar row beneath it.
                  The controls sit directly over the list they filter
                  instead of stacked in a right-aligned tower. */}
              <div className="px-5 sm:px-6 pt-5 pb-4 space-y-3">
                <div>
                  <h2 className="text-base sm:text-lg font-medium text-text tracking-tight">Bills</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Individual bill shares, amounts paid, and pending balances
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                  {/* Search box */}
                  <div className="relative flex-1 min-w-40 sm:max-w-56">
                    <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search bills..."
                      className="w-full h-11 sm:h-8 pl-8 pr-3 text-base sm:text-xs neu-input neu-input-rect text-text placeholder:text-text-muted"
                    />
                  </div>

                  {/* Category Filter */}
                  <div className="relative">
                    <Dropdown
                      value={billCategoryFilter}
                      onChange={setBillCategoryFilter}
                      options={[
                        { value: 'all', label: 'All Categories' },
                        { value: 'cab', label: 'Cab', icon: '🚕' },
                        { value: 'bus', label: 'Bus', icon: '🚌' },
                        { value: 'food', label: 'Food', icon: '🍔' },
                        { value: 'movie', label: 'Movie', icon: '🎬' },
                        { value: 'others', label: 'Others', icon: '📦' },
                      ]}
                      ariaLabel="Filter bill category"
                      buttonClassName="is-inline"
                    />
                  </div>

                  {/* Card & Bill Visible to Group Toggle Button (host only) */}
                  {isHost && (
                  <button
                    type="button"
                    onClick={handleToggleGroupVisibility}
                    className={`px-3 py-2.5 sm:py-1.5 min-h-11 sm:min-h-[36px] rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      groupBillsVisible
                        ? 'neu-inset-sm text-success'
                        : 'neu-raised-sm text-text-muted hover:text-text'
                    }`}
                    title="Toggle whether roommate cards and bills are visible to the group or kept private"
                  >
                    {groupBillsVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-success shrink-0" />
                        <span className="whitespace-nowrap hidden sm:inline">Bills Visible to Group</span>
                        <span className="whitespace-nowrap sm:hidden">Visible</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-text-muted shrink-0" />
                        <span className="whitespace-nowrap hidden sm:inline">Cards & Bills Private</span>
                        <span className="whitespace-nowrap sm:hidden">Private</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-text-muted shrink-0" />
                      </>
                    )}
                  </button>
                  )}

                  {/* View Mode Switcher (Table / Cards) */}
                  <div className="neu-segmented ml-auto">
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`neu-segmented-item px-2.5 py-2.5 sm:py-1 min-h-11 sm:min-h-[36px] text-xs flex items-center gap-1 cursor-pointer ${
                        viewMode === 'table' ? 'is-active' : ''
                      }`}
                      title="Referenced bill table design"
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Table</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`neu-segmented-item px-2.5 py-2.5 sm:py-1 min-h-11 sm:min-h-[36px] text-xs flex items-center gap-1 cursor-pointer ${
                        viewMode === 'cards' ? 'is-active' : ''
                      }`}
                      title="Cards view"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Cards</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Roommate Tabs (Figma style) */}
              <div className="people-tabs" role="tablist">
                {!isHiddenViewer && (
                <button
                  role="tab"
                  className={selectedPersonTab === 'all' ? 'active' : ''}
                  onClick={() => setSelectedPersonTab('all')}
                >
                  All bills <span className="badge-count">{allIndividualRows.length}</span>
                </button>
                )}
                {people.filter((person) => !isHiddenViewer || String(person.id) === String(viewerPerson?.id)).map((person) => {
                  const pStatus = getPersonStatus(person);
                  const pBillCount = allIndividualRows.filter((r) => String(r.personId) === String(person.id)).length;
                  const initials = person.name.slice(0, 2).toUpperCase();

                  return (
                    <button
                      key={person.id}
                      role="tab"
                      className={selectedPersonTab === String(person.id) ? 'active' : ''}
                      onClick={() => setSelectedPersonTab(String(person.id))}
                    >
                      <span className="avatar-badge avatar-badge-sm bg-primary text-[10px]">
                        {initials}
                      </span>
                      <span>{person.name.split(' ')[0]}</span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          pStatus.key === 'paid'
                            ? 'bg-success'
                            : pStatus.key === 'half'
                            ? 'bg-warning'
                            : 'bg-danger'
                        }`}
                      />
                      <span className="badge-count">{pBillCount}</span>
                    </button>
                  );
                })}
              </div>

              {/* Single Person Financial Summary Bar (Table view only: in Cards
                  view the person card already shows the same totals and
                  actions, so the bar would duplicate them) */}
              {selectedPersonTab !== 'all' && viewMode === 'table' && (() => {
                const sel = people.find((p) => String(p.id) === selectedPersonTab);
                if (!sel) return null;
                const selStatus = getPersonStatus(sel);
                const selRemaining = Math.max(0, sel.remainingToPay || 0);

                return (
                  <div className="mx-4 sm:mx-6 my-4 p-4 sm:p-5 rounded-[20px] neu-raised-sm flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                    <div className="flex items-center gap-3 md:flex-1 min-w-0">
                      <span className="avatar-badge bg-primary text-xs">
                        {sel.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-sm text-text tracking-tight">{sel.name}</h3>
                          <span className={selStatus.className}>{selStatus.label}</span>
                          {sel.isHost && <Badge variant="brand" size="xs">Host</Badge>}
                        </div>
                        <p className="text-xs text-text-muted mt-0.5">
                          {sel.phone ? `Phone: ${sel.phone}` : 'Roommate'}
                        </p>
                      </div>
                    </div>

                    {/* Amount Left — the figure that matters, with Total and
                        Paid as a quiet line beneath it instead of three
                        equal mini-cards. */}
                    <div className="md:text-right shrink-0">
                      <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                        Amount Left
                      </span>
                      <strong
                        className={`text-2xl font-black font-mono tabular-nums block ${
                          selRemaining > 0 ? 'text-warning' : 'text-primary'
                        }`}
                      >
                        {formatINR(selRemaining)}
                      </strong>
                      <span className="text-[11px] text-text-muted block mt-0.5">
                        Total {formatINR(sel.shareSplitsTotal || 0)} · Paid{' '}
                        {formatINR(sel.acceptedSentPaymentsTotal || 0)}
                      </span>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {group.status === 'active' && !group.isFrozen && (
                        <Button
                          size="xs"
                          variant="primary"
                          onClick={() => openQuickPay(sel, { amountPaise: selRemaining })}
                          iconLeft={<Coins className="w-3.5 h-3.5 font-bold" />}
                        >
                          Record Payment
                        </Button>
                      )}
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => handleWhatsAppQuickShare(sel)}
                        iconLeft={<MessageCircle className="w-3.5 h-3.5 text-success" />}
                      >
                        WhatsApp
                      </Button>
                      <PersonCopyDropdown
                        group={group}
                        person={sel}
                        isHost={isHost}
                        onDeleted={fetchData}
                      />
                    </div>
                  </div>
                );
              })()}

              {/* All Members Summary (All bills tab, Table view): every
                  member's condition in one place — Amount Left, Total,
                  Paid and status — plus the combined money, so nobody has
                  to open each member tab to see where everyone stands.
                  Cards view already shows all member cards, so this only
                  fills the gap in Table view. */}
              {selectedPersonTab === 'all' && viewMode === 'table' && people.length > 0 && (() => {
                const combinedTotal = people.reduce((sum, p) => sum + (p.shareSplitsTotal || 0), 0);
                const combinedPaid = people.reduce((sum, p) => sum + (p.acceptedSentPaymentsTotal || 0), 0);
                const combinedLeft = people.reduce((sum, p) => sum + Math.max(0, p.remainingToPay || 0), 0);

                return (
                  <div className="mx-4 sm:mx-6 my-4 p-4 sm:p-5 rounded-[20px] neu-raised-sm">
                    {/* Combined money across all members */}
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-4">
                      <h3 className="font-medium text-sm text-text tracking-tight">
                        All members
                        <span className="text-text-muted font-normal"> · {people.length}</span>
                      </h3>
                      <div className="flex items-end gap-5 sm:gap-7 text-right">
                        <span>
                          <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                            Total
                          </span>
                          <strong className="text-base sm:text-lg font-black font-mono tabular-nums text-text block">
                            {formatINR(combinedTotal)}
                          </strong>
                        </span>
                        <span>
                          <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                            Paid
                          </span>
                          <strong className="text-base sm:text-lg font-black font-mono tabular-nums text-primary block">
                            {formatINR(combinedPaid)}
                          </strong>
                        </span>
                        <span>
                          <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                            Left
                          </span>
                          <strong className={`text-base sm:text-lg font-black font-mono tabular-nums block ${
                            combinedLeft > 0 ? 'text-warning' : 'text-primary'
                          }`}>
                            {formatINR(combinedLeft)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* One row per member, same figures as their own tab.
                        Tapping a row opens that member's tab. */}
                    <div>
                      {people.map((person) => {
                        const pStatus = getPersonStatus(person);
                        const totalShare = person.shareSplitsTotal || 0;
                        const paid = person.acceptedSentPaymentsTotal || 0;
                        const remaining = Math.max(0, person.remainingToPay || 0);
                        const owed = person.groupOwesYou || 0;
                        const progress = totalShare > 0 ? Math.min(100, Math.round((paid / totalShare) * 100)) : 100;

                        return (
                          <button
                            key={person.id}
                            type="button"
                            onClick={() => setSelectedPersonTab(String(person.id))}
                            className="w-full text-left py-3 border-t border-border cursor-pointer min-h-11"
                            title={`Open ${person.name}'s tab`}
                          >
                            <span className="flex items-center gap-3">
                              <span className="avatar-badge avatar-badge-sm bg-primary text-[10px] shrink-0">
                                {person.name.slice(0, 2).toUpperCase()}
                              </span>
                              <span className="flex-1 min-w-0">
                                <span className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-sm text-text tracking-tight truncate">
                                    {person.name}
                                  </span>
                                  <span className={pStatus.className}>{pStatus.label}</span>
                                  {person.isHost && <Badge variant="brand" size="xs">Host</Badge>}
                                </span>
                                <span className="text-[11px] text-text-muted block mt-0.5">
                                  Total {formatINR(totalShare)} · Paid {formatINR(paid)}
                                  {owed > 0 && <> · To receive {formatINR(owed)}</>}
                                </span>
                              </span>
                              <span className="text-right shrink-0">
                                <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                                  Amount Left
                                </span>
                                <strong className={`text-lg sm:text-xl font-black font-mono tabular-nums block ${
                                  remaining > 0 ? 'text-warning' : 'text-primary'
                                }`}>
                                  {formatINR(remaining)}
                                </strong>
                              </span>
                            </span>
                            <AnimatedProgressBar
                              percent={progress}
                              tone={progress < 100 && progress > 0 ? 'amber' : 'primary'}
                              className="!mt-2"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* VIEW 1: THE REFERENCED BILL DESIGN (Table/List from Figma) */}
              {viewMode === 'table' ? (
                <>
                  {visibleBills.length === 0 ? (
                    <div className="p-12 text-center">
                      <EmptyState
                        icon={<Receipt className="w-8 h-8 text-text-muted" />}
                        title="No bills found"
                        description="Try selecting a different roommate or clearing your search filters."
                        actionText="Clear Filters"
                        onAction={() => {
                          setSelectedPersonTab('all');
                          setBillCategoryFilter('all');
                          setSearchQuery('');
                        }}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="table-wrap hidden sm:block">
                        <table className="w-full border-collapse min-w-[620px]">
                      <thead>
                        <tr className="border-b border-border ">
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider pl-6">
                            Description
                          </th>
                          {selectedPersonTab === 'all' && (
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider">
                            Assigned Person
                          </th>
                          )}
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider hidden sm:table-cell">
                            Date
                          </th>
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider">
                            Total
                          </th>
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider">
                            Paid
                          </th>
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider">
                            Left
                          </th>
                          <th className="h-10 px-4 text-left text-[10px] font-bold text-text-muted uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {visibleBillRows.map((row) => {
                          const initials = row.person?.name?.slice(0, 2).toUpperCase() || 'RM';
                          const statusKey = getBillStatusKey(row.status);

                          return (
                            <tr key={row.rowId} className="group hover:bg-[var(--overlay-hover)] transition-colors">
                              <td className="py-3 px-4 pl-6">
                                <div className="flex items-center gap-3">
                                  <span className="w-8 h-8 rounded-[14px] neu-raised-sm flex items-center justify-center text-base shrink-0">
                                    {row.catInfo.icon}
                                  </span>
                                  <div>
                                    <strong className="text-xs sm:text-sm font-bold text-text block">
                                      {row.title}
                                    </strong>
                                    <span className="text-[11px] text-text-muted flex items-center gap-1.5 mt-0.5">
                                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${row.catInfo.badgeClass}`}>
                                        {row.catInfo.label}
                                      </span>
                                      <span>•</span>
                                      <span className="capitalize">{row.splitType} split</span>
                                      {row.bill.splits && (
                                        <span className="text-[10px] opacity-75">
                                          ({row.bill.splits.length} shared)
                                        </span>
                                      )}
                                    </span>
                                    {row.isCleared && row.clearedReason && (
                                      <span className="text-[11px] text-info block mt-0.5">
                                        Cleared: {row.clearedReason}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {selectedPersonTab === 'all' && (
                              <td className="py-3 px-4">
                                <span className="inline-flex items-center gap-2">
                                  <span className="avatar-badge avatar-badge-sm bg-primary text-[10px]">
                                    {initials}
                                  </span>
                                  <span className="text-xs font-semibold text-text">
                                    {row.person?.name}
                                    {row.person?.isHost && (
                                      <span className="ml-1 text-[10px] font-medium text-success">
                                        (Host)
                                      </span>
                                    )}
                                  </span>
                                </span>
                              </td>
                              )}

                              <td className="py-3 px-4 text-xs font-medium text-text-muted hidden sm:table-cell">
                                {row.date ? formatDate(row.date) : 'Recent'}
                              </td>

                              {/* Total Column */}
                              <td className="py-3 px-4">
                                <strong className="text-xs sm:text-sm font-bold text-text font-mono">
                                  {formatINR(row.totalShare)}
                                </strong>
                              </td>

                              {/* Paid Column */}
                              <td className="py-3 px-4">
                                <strong className="text-xs sm:text-sm font-bold text-success font-mono">
                                  {formatINR(row.paidShare)}
                                </strong>
                              </td>

                              {/* Left Column */}
                              <td className="py-3 px-4">
                                  <strong
                                  className={`text-xs sm:text-sm font-bold font-mono ${
                                    row.leftShare > 0 ? 'text-warning' : 'text-success'
                                  }`}
                                >
                                  {formatINR(row.leftShare)}
                                </strong>
                              </td>

                              {/* Status Dropdown Pill — the row's action.
                                  Always visible: hiding it behind hover
                                  left the STATUS column looking empty
                                  until the row was hovered. */}
                              <td className="py-3 px-4">
                                <div className="relative inline-block">
                                  <Dropdown
                                    value={row.status}
                                    disabled={group?.status !== 'active' || (row.isCleared && !isHost)}
                                    onChange={(v) => handleUpdateSplitStatus(row, v)}
                                    options={[
                                      { value: 'Pending', label: 'Pending' },
                                      { value: 'Half Paid', label: 'Half Paid' },
                                      { value: 'Paid', label: 'Paid' },
                                      // Always offered so a cleared row
                                      // displays its status; disabled for
                                      // non-hosts, who cannot clear or
                                      // reopen a bill.
                                      { value: 'Cleared', label: 'Cleared', disabled: !isHost },
                                    ]}
                                    ariaLabel="Change payment status"
                                    buttonClassName={getBillStatusPillClass(statusKey)}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                        </div>
                        {/* Mobile: stacked bill cards instead of the wide
                            table, so amounts and the status dropdown are
                            reachable without sideways scrolling. */}
                        <div className="sm:hidden divide-y divide-border">
                          {visibleBillRows.map((row) => {
                            const mStatusKey = getBillStatusKey(row.status);
                            return (
                              <div key={row.rowId} className="group px-4 py-3.5 space-y-2.5">
                                <div className="flex items-start gap-3">
                                  <span className="w-8 h-8 rounded-[14px] neu-raised-sm flex items-center justify-center text-base shrink-0">
                                    {row.catInfo.icon}
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <strong className="text-sm font-bold text-text block">{row.title}</strong>
                                    {row.isCleared && row.clearedReason && (
                                      <span className="text-[11px] text-info block mt-0.5">
                                        Cleared: {row.clearedReason}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-text-muted flex items-center gap-1.5 mt-0.5 flex-wrap">
                                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${row.catInfo.badgeClass}`}>
                                        {row.catInfo.label}
                                      </span>
                                      <span>•</span>
                                      <span className="capitalize">{row.splitType} split</span>
                                      <span>•</span>
                                      <span>{row.date ? formatDate(row.date) : 'Recent'}</span>
                                      {selectedPersonTab === 'all' && (
                                        <>
                                          <span>•</span>
                                          <span className="font-semibold text-text">{row.person?.name}</span>
                                        </>
                                      )}
                                    </span>
                                  </div>
                                </div>
                                <div className="grid grid-cols-3 gap-1 text-center">
                                  <div className="px-1.5 py-1.5 rounded-[20px] neu-inset-sm min-w-0">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Total</span>
                                    <strong className="text-[10px] font-bold text-text font-mono block break-all">{formatINR(row.totalShare)}</strong>
                                  </div>
                                  <div className="px-1.5 py-1.5 rounded-[20px] neu-inset-sm min-w-0">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Paid</span>
                                    <strong className="text-[10px] font-bold text-success font-mono block break-all">{formatINR(row.paidShare)}</strong>
                                  </div>
                                  <div className="px-1.5 py-1.5 rounded-[20px] neu-inset-sm min-w-0">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Left</span>
                                    <strong className={`text-[10px] font-bold font-mono block break-all ${row.leftShare > 0 ? 'text-warning' : 'text-success'}`}>{formatINR(row.leftShare)}</strong>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-text-muted">Status</span>
                                  {/* Row action: always visible, on
                                      hover-capable and touch alike. */}
                                  <div className="relative inline-block">
                                    <Dropdown
                                      value={row.status}
                                      disabled={group?.status !== 'active' || (row.isCleared && !isHost)}
                                      onChange={(v) => handleUpdateSplitStatus(row, v)}
                                      options={[
                                        { value: 'Pending', label: 'Pending' },
                                        { value: 'Half Paid', label: 'Half Paid' },
                                        { value: 'Paid', label: 'Paid' },
                                        // Always offered so a cleared row
                                        // displays its status; disabled for
                                        // non-hosts, who cannot clear or
                                        // reopen a bill.
                                        { value: 'Cleared', label: 'Cleared', disabled: !isHost },
                                      ]}
                                      ariaLabel="Change payment status"
                                      buttonClassName={getBillStatusPillClass(mStatusKey)}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </>
              ) : (
                /* VIEW 2: CARDS VIEW (Optional alternative) */
                <div className="p-4 sm:p-6">
                  {filteredPeople.length === 0 ? (
                    <EmptyState
                      icon={<Users className="w-6 h-6 text-text-muted" />}
                      title="No members match"
                      description="Try clearing your search query or selecting 'All members'."
                      actionText="Reset Filter"
                      onAction={() => {
                        setSelectedPersonTab('all');
                        setSearchQuery('');
                      }}
                    />
                  ) : (
                    <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredPeople.map((person) => {
                        const status = getPersonStatus(person);
                        const totalShare = person.shareSplitsTotal || 0;
                        const paid = person.acceptedSentPaymentsTotal || 0;
                        const remaining = Math.max(0, person.remainingToPay || 0);
                        const progress = totalShare > 0 ? Math.min(100, Math.round((paid / totalShare) * 100)) : 100;
                        const initials = person.name.slice(0, 2).toUpperCase();

                        return (
                          <m.div key={person.id} variants={listItem}>
                            <Card className="p-5 flex flex-col justify-between space-y-4 transition-colors">
                              {/* Header: Avatar, Name, Status Badge */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="avatar-badge bg-primary">
                                    {initials}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <h3 className="font-medium text-base text-text truncate tracking-tight">
                                        {person.name}
                                      </h3>
                                      {person.isHost && (
                                        <Badge variant="brand" size="xs">
                                          Host
                                        </Badge>
                                      )}
                                      {person.linkedUserId && (
                                        <Badge variant="brand" size="xs" showIcon>
                                          Claimed
                                        </Badge>
                                      )}
                                    </div>
                                    {person.phone && (
                                      <p className="text-[11px] text-text-muted font-mono">{person.phone}</p>
                                    )}
                                  </div>
                                </div>

                                <div className="shrink-0 flex items-center gap-1.5">
                                  <span className={status.className}>{status.label}</span>
                                </div>
                              </div>

                              {/* Amount Left is the figure — Total and Paid
                                  sit as a quiet line beside it, not three
                                  equal mini-cards. */}
                              <div className="flex items-end justify-between gap-3 py-3 px-3.5 rounded-[20px] neu-inset-sm">
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                                    Amount Left
                                  </span>
                                  <strong className={`text-xl font-black font-mono tabular-nums block mt-0.5 ${
                                    remaining > 0 ? 'text-warning' : 'text-primary'
                                  }`}>
                                    {formatINR(remaining)}
                                  </strong>
                                </div>
                                <div className="text-right text-[11px] text-text-muted leading-relaxed shrink-0">
                                  <span className="block">
                                    Total <strong className="font-mono font-bold text-text">{formatINR(totalShare)}</strong>
                                  </span>
                                  <span className="block">
                                    Paid <strong className="font-mono font-bold text-primary">{formatINR(paid)}</strong>
                                  </span>
                                </div>
                              </div>

                              {/* Progress Bar */}
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] text-text-muted">
                                  <span>Payment Progress</span>
                                  <span className="font-mono font-bold text-text">{progress}%</span>
                                </div>
                                <AnimatedProgressBar
                                  percent={progress}
                                  tone={progress < 100 && progress > 0 ? 'amber' : 'primary'}
                                  className="!mt-0"
                                />
                              </div>

                              {/* Actions Row */}
                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border flex-wrap">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {group.status === 'active' && !group.isFrozen && (
                                    <Button
                                      size="xs"
                                      variant="primary"
                                      onClick={() => openQuickPay(person, { amountPaise: remaining })}
                                      iconLeft={<Coins className="w-3.5 h-3.5 font-bold" />}
                                    >
                                      Record Payment
                                    </Button>
                                  )}
                                  <Button
                                    size="xs"
                                    variant="secondary"
                                    onClick={() => setDetailPerson(person)}
                                  >
                                    Full Bill
                                  </Button>
                                </div>

                                <div className="flex items-center gap-1.5 ml-auto">
                                  <Button
                                    size="xs"
                                    variant="secondary"
                                    onClick={() => handleWhatsAppQuickShare(person)}
                                    iconLeft={<MessageCircle className="w-3.5 h-3.5 text-success" />}
                                    title="Send statement via WhatsApp"
                                  >
                                    WhatsApp
                                  </Button>
                                  <PersonCopyDropdown
                                    group={group}
                                    person={person}
                                    isHost={isHost}
                                    onDeleted={fetchData}
                                  />
                                </div>
                              </div>
                            </Card>
                          </m.div>
                        );
                      })}
                    </Stagger>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ALL EXPENSES LIST */}
        {activeTab === 'expenses' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted font-medium">
                Chronological list of all expenses
              </span>
              {isHost && group.status === 'active' && !group.isFrozen && (
                <Button
                  size="xs"
                  variant="primary"
                  onClick={() => setIsExpenseModalOpen(true)}
                  iconLeft={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Expense
                </Button>
              )}
            </div>

            {expenses.length === 0 ? (
              <EmptyState
                icon={<Receipt className="w-6 h-6 text-text-muted" />}
                ripple
                title="No expenses recorded"
                description="Log the first bill or shared expense to start splitting."
                actionText={isHost ? "Add Expense" : null}
                onAction={isHost ? () => setIsExpenseModalOpen(true) : undefined}
              />
            ) : (
              <div className="bg-surface rounded-[20px] divide-y divide-border overflow-hidden shadow-low">
                {expenses.map((exp) => (
                  <div key={exp.id} className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 /50 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-text">{exp.title}</h4>
                          <Badge variant="info" size="xs">
                            {exp.splitType}
                          </Badge>
                        </div>
                        <p className="text-xs text-text-muted">
                          Paid by <strong className="text-text">{exp.paidByPerson?.name}</strong> on {formatDate(exp.date)}
                        </p>
                        {exp.description && (
                          <p className="text-xs text-text-muted">{exp.description}</p>
                        )}
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <strong className="text-base font-extrabold text-text block font-mono">
                          {formatINR(exp.totalAmount)}
                        </strong>
                        <span className="text-xs text-text-muted">
                          Split across {exp.splits?.length || 0} members
                        </span>
                        {isHost && group.status === 'active' && !group.isFrozen && (
                          <Button
                            size="xs"
                            variant="ghost"
                            className="mt-1"
                            iconLeft={<Calendar className="w-3.5 h-3.5" />}
                            aria-label={`Edit date for ${exp.title}`}
                            onClick={() => setExpenseDateTarget(exp)}
                          >
                            Edit date
                          </Button>
                        )}
                      </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REPAYMENTS & PAYMENTS LIST */}
        {activeTab === 'payments' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted font-medium">
                Recorded payments & reimbursements
              </span>
            </div>

            {payments.length === 0 ? (
              <EmptyState
                icon={<CreditCard className="w-6 h-6 text-text-muted" />}
                ripple
                title="No payments recorded"
                description="When members pay their share, record payments to settle their balance."
              />
            ) : (
              <div className="bg-surface rounded-[20px] divide-y divide-border overflow-hidden shadow-low">
                {payments.map((pay) => {
                  // What is this request/payment for? The bill comes from
                  // the already-loaded expenses; the full share comes from
                  // the matching per-person bill row. Either may be missing
                  // (unlinked payment, deleted bill) — show what we have.
                  const linkedBill = pay.expenseId
                    ? expenses.find((e) => e.id === pay.expenseId)
                    : null;
                  const linkedRow = pay.expenseId
                    ? allIndividualRows.find(
                        (r) => r.expenseId === pay.expenseId && r.personId === pay.fromPersonId
                      )
                    : null;
                  return (
                  <div key={pay.id} className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 /50 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm text-text">
                            {pay.fromPerson?.name} → {pay.toPerson?.name}
                          </strong>
                          <Badge
                            variant={pay.status === 'accepted' ? 'success' : pay.status === 'pending' ? 'warning' : 'danger'}
                            size="xs"
                          >
                            {pay.status === 'pending' ? 'Request' : pay.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-text-muted">
                          {formatDate(pay.date)} {pay.mode ? `• Via ${pay.mode}` : ''}
                        </p>
                        {linkedBill && (
                          <p className="text-xs text-text-muted">
                            Bill: {linkedBill.title}
                            {linkedRow ? ` • ${formatINR(pay.amount)} of ${formatINR(linkedRow.totalShare)}` : ''}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <strong className="text-base font-black text-primary font-mono">
                          {formatINR(pay.amount)}
                        </strong>

                        {/* Host Approval buttons */}
                        {isHost && pay.status === 'pending' && (
                          <div className="flex items-center gap-1.5 ml-2">
                            <Button
                              size="xs"
                              variant="success"
                              onClick={() => handleAcceptPayment(pay.id)}
                              loading={acceptingId === pay.id}
                            >
                              Accept
                            </Button>
                            <Button
                              size="xs"
                              variant="danger"
                              onClick={() => handleOpenRejectModal(pay)}
                            >
                              Reject
                            </Button>
                          </div>
                        )}

                        {/* Host Undo button: remove an accepted payment so
                            the bill goes back to Pending (or Half Paid) */}
                        {isHost && pay.status === 'accepted' && (
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => handleOpenUndoDialog(pay)}
                            loading={undoingId === pay.id}
                          >
                            Undo
                          </Button>
                        )}
                      </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* GRAPH SECTION (Requirement 3: Graph section where all bills are shown in graphs) */}
        <section className="panel spending-panel bg-surface rounded-[20px] p-5 sm:p-6 shadow-low overflow-hidden mb-6">
          <div className="panel-header flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-lg font-medium text-text tracking-tight">
                {chartMode === 'spending' ? 'Household Spending Overview' : 'Spending by Category'}
              </h2>
              <p className="text-xs text-text-muted mt-0.5">
                {chartMode === 'spending'
                  ? 'Visual timeline of bills and expenses over time'
                  : 'Where the household budget is distributed'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {chartMode === 'spending' && (
                <Dropdown
                  value={chartPeriod}
                  onChange={setChartPeriod}
                  options={['This year', 'Last 6 months', 'This month']}
                  ariaLabel="Filter chart period"
                  buttonClassName="is-inline"
                />
              )}
              <Button
                size="xs"
                variant="secondary"
                onClick={() => setChartMode((c) => (c === 'spending' ? 'category' : 'spending'))}
                iconLeft={<BarChart3 className="w-3.5 h-3.5 text-primary" />}
              >
                {chartMode === 'spending' ? 'Category Breakdown' : 'Spending Timeline'}
              </Button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {chartMode === 'spending' ? (
              <m.div
                key="spending-chart"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: easings.premium }}
                className="pt-3"
              >
                {!chartData.hasRealMonthlyData && (
                  <p className="text-xs text-text-muted italic pb-2">
                    No dated expenses yet — add a bill to see the timeline.
                  </p>
                )}
                <div className="chart-area flex gap-3 h-[210px] pt-2 relative w-full">
                  <div className="y-labels flex flex-col justify-between h-[155px] w-14 text-right pr-2 text-[10px] font-semibold text-text-muted shrink-0 select-none overflow-hidden">
                    <span className="truncate">₹{Math.round(chartData.maxVal).toLocaleString('en-IN')}</span>
                    <span className="truncate">₹{Math.round(chartData.maxVal * 0.75).toLocaleString('en-IN')}</span>
                    <span className="truncate">₹{Math.round(chartData.maxVal * 0.5).toLocaleString('en-IN')}</span>
                    <span className="truncate">₹{Math.round(chartData.maxVal * 0.25).toLocaleString('en-IN')}</span>
                    <span className="truncate">₹0</span>
                  </div>
                  <div
                    className="line-chart relative flex-1 min-w-0 h-[185px] flex flex-col"
                    onMouseLeave={() => setHoveredChartIdx(null)}
                  >
                    <div className="grid-lines absolute inset-x-0 top-1 bottom-6 flex flex-col justify-between pointer-events-none">
                      <i className="border-t border-dashed border-border block w-full" />
                      <i className="border-t border-dashed border-border block w-full" />
                      <i className="border-t border-dashed border-border block w-full" />
                      <i className="border-t border-dashed border-border block w-full" />
                      <i className="border-t border-dashed border-border block w-full" />
                    </div>
                    <AnimatePresence>
                      {hoveredChartIdx !== null && chartData.points[hoveredChartIdx] && (
                        <m.div
                          key={hoveredChartIdx}
                          initial={{ opacity: 0, y: 4, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={springs.snappy}
                          style={{
                            left: `${Math.min(88, Math.max(12, (chartData.points[hoveredChartIdx].x / 700) * 100))}%`,
                            top: `${Math.max(4, (chartData.points[hoveredChartIdx].y / 150) * 78 - 18)}%`,
                          }}
                          className="absolute -translate-x-1/2 -translate-y-full z-20 pointer-events-none px-2.5 py-1 rounded-[20px] bg-surface shadow-med text-xs whitespace-nowrap"
                        >
                          <span className="font-bold text-text-muted mr-1.5">
                            {chartData.months[hoveredChartIdx]}:
                          </span>
                          <strong className="font-mono font-extrabold text-primary">
                            ₹{Math.round(chartData.points[hoveredChartIdx].value).toLocaleString('en-IN')}
                          </strong>
                        </m.div>
                      )}
                    </AnimatePresence>
                    <svg
                      viewBox="0 0 700 150"
                      preserveAspectRatio="none"
                      className="w-full h-[150px] overflow-visible block"
                      role="img"
                      aria-label="Monthly bill total line chart"
                    >
                      <defs>
                        <linearGradient id="spendingGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
                          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {hoveredChartIdx !== null && chartData.points[hoveredChartIdx] && (
                        <line
                          x1={chartData.points[hoveredChartIdx].x}
                          x2={chartData.points[hoveredChartIdx].x}
                          y1={0}
                          y2={145}
                          stroke="var(--primary)"
                          strokeOpacity={0.35}
                          strokeDasharray="4 4"
                        />
                      )}
                      <m.path
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="area-fill"
                        fill="url(#spendingGradient)"
                        stroke="none"
                        d={chartData.areaPath}
                      />
                      <m.path
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.8, ease: easings.premium }}
                        className="chart-line"
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d={chartData.curvePath}
                      />
                      {chartData.points.map((pt, i) => {
                        const isHovered = hoveredChartIdx === i;
                        return (
                          <g key={i}>
                            {isHovered && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={9}
                                fill="var(--primary)"
                                fillOpacity={0.18}
                                stroke="none"
                              />
                            )}
                            <m.circle
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: isHovered ? 1.35 : 1, opacity: 1 }}
                              transition={{ ...springs.snappy, delay: 0.03 * i }}
                              cx={pt.x}
                              cy={pt.y}
                              r={4.5}
                              tabIndex={0}
                              aria-label={`${chartData.months[i]}: ₹${Math.round(pt.value).toLocaleString('en-IN')}`}
                              onMouseEnter={() => setHoveredChartIdx(i)}
                              onFocus={() => setHoveredChartIdx(i)}
                              onBlur={() => setHoveredChartIdx(null)}
                              className="fill-surface stroke-primary cursor-pointer focus:outline-none"
                              strokeWidth={2.4}
                            />
                          </g>
                        );
                      })}
                    </svg>
                    <div className="x-labels grid grid-cols-12 w-full h-6 pt-1 text-[10px] font-semibold text-text-muted select-none">
                      {chartData.months.map((month, i) => (
                        <span
                          key={month}
                          className={`text-center transition-colors ${
                            hoveredChartIdx === i ? 'text-primary font-bold' : ''
                          } ${i % 2 === 1 ? 'invisible sm:visible' : ''}`}
                        >
                          {month}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="chart-legend flex items-center justify-between pt-3 mt-3 border-t border-border text-xs text-text-muted">
                  <span className="flex items-center gap-2">
                    <i className="legend-dot" />
                    <span className="font-semibold text-text">Total Bills</span>
                  </span>
                  <span className="chart-summary text-right">
                    Total group expenditure: <strong className="font-bold text-text ml-1">{formatINR(summary?.totalSpent || 0)}</strong>
                  </span>
                </div>
              </m.div>
            ) : (
              <m.div
                key="category-chart"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: easings.premium }}
                className="category-insight"
              >
                <div className="donut-wrap">
                  <m.div
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={springs.smooth}
                    className="donut"
                    style={{ background: donutGradient }}
                  >
                    <div>
                      <strong>{categoryStats.length}</strong>
                      <span>categories</span>
                    </div>
                  </m.div>
                </div>
                <div className="space-y-2.5">
                  {categoryStats.map((item) => {
                    const isCatHovered = hoveredCatName === item.name;
                    return (
                      <div
                        key={item.name}
                        onMouseEnter={() => setHoveredCatName(item.name)}
                        onMouseLeave={() => setHoveredCatName(null)}
                        className={`p-2 rounded-[14px] transition-colors ${
                          isCatHovered
                            ? 'neu-raised-sm'
                            : 'bg-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="flex items-center gap-2 font-semibold text-text">
                            <i className="w-2.5 h-2.5 rounded-sm" style={{ background: item.color }} />
                            {item.name}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-text-muted font-mono">{item.percent}%</span>
                            <strong className="font-mono text-text">{formatINR(item.amount)}</strong>
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full neu-inset-sm overflow-hidden">
                          <m.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(4, item.percent)}%` }}
                            transition={{ duration: 0.5, ease: easings.premium }}
                            className="h-full rounded-full"
                            style={{ background: item.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </section>

      </main>

      {/* MODAL 1: RECORD PAYMENT / WRITE AMOUNT PAID (Requirement 3) */}
      {quickPayPerson && (
        <Modal
          isOpen={Boolean(quickPayPerson)}
          onClose={() => setQuickPayPerson(null)}
          title={`Record Payment for ${quickPayPerson.name}`}
          size="md"
        >
          <form onSubmit={handleQuickPaySubmit} noValidate className="space-y-4">
            {/* Person's current billing — "Current Left" is the figure
                that decides this payment, so it leads; Total Bill and
                Already Paid sit as a quiet line beneath it. */}
            <div className="p-4 rounded-[20px] neu-inset-sm">
              <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                Current Left to Pay
              </span>
              <strong className="font-mono font-black text-2xl text-warning block mt-0.5 tabular-nums">
                {formatINR(quickPayPerson.remainingToPay)}
              </strong>
              <span className="text-[11px] text-text-muted block mt-1">
                Total Bill {formatINR(quickPayPerson.shareSplitsTotal)} · Already Paid{' '}
                <span className="text-primary font-semibold">{formatINR(quickPayPerson.acceptedSentPaymentsTotal)}</span>
              </span>
            </div>

            {/* Which bill is this payment for? */}
            {quickPayUnpaidRows.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text block">
                  Which bill is this payment for?
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5" role="radiogroup" aria-label="Choose which bill is paid">
                  {quickPayUnpaidRows.map((r) => (
                    <label
                      key={r.rowId}
                      className={`flex items-center gap-2.5 p-2.5 rounded-[20px] text-xs cursor-pointer transition ${
                        quickPayExpenseId === r.expenseId
                          ? 'neu-inset-sm'
                          : 'neu-raised-sm'
                      }`}
                    >
                      <input
                        type="radio"
                        name="quickpay-bill"
                        checked={quickPayExpenseId === r.expenseId}
                        onChange={() => handleQuickPayBillSelect(r)}
                        className="sr-only peer"
                      />
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full neu-inset-sm grid place-items-center shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                      >
                        {quickPayExpenseId === r.expenseId && (
                          <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                        )}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block truncate font-semibold text-text">{r.title}</span>
                        <span className="block text-[11px] text-text-muted">
                          {formatDate(r.date)} • Left {formatINR(r.leftShare)}
                        </span>
                      </span>
                      <strong className="font-mono shrink-0">{formatINR(r.leftShare)}</strong>
                    </label>
                  ))}
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-[20px] text-xs cursor-pointer transition ${
                      quickPayExpenseId === null
                        ? 'neu-inset-sm'
                        : 'neu-raised-sm'
                    }`}
                  >
                    <input
                      type="radio"
                      name="quickpay-bill"
                      checked={quickPayExpenseId === null}
                      onChange={() => handleQuickPayBillSelect(null)}
                      className="sr-only peer"
                    />
                    <span
                      aria-hidden="true"
                      className="w-5 h-5 rounded-full neu-inset-sm grid place-items-center shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                    >
                      {quickPayExpenseId === null && (
                        <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-semibold text-text">Entire remaining balance</span>
                      <span className="block text-[11px] text-text-muted">No specific bill — oldest bills first</span>
                    </span>
                    <strong className="font-mono shrink-0">{formatINR(quickPayPerson.remainingToPay)}</strong>
                  </label>
                </div>
              </div>
            )}

            {/* A bill with an undecided request: say so, but never block
                sending another request for the same bill. */}
            {quickPayExpenseId && quickPayPerson && payments.some(
              (p) => p.status === 'pending' && p.expenseId === quickPayExpenseId && p.fromPersonId === quickPayPerson.id
            ) && (
              <p className="text-[11px] leading-relaxed text-warning neu-raised-sm rounded-lg px-3 py-2">
                You already have a pending request for this bill — the host hasn&apos;t decided yet. You can still send another.
              </p>
            )}

            {/* Amount input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text block">
                Enter Amount Paid Now (₹)
              </label>
              <m.div
                animate={quickPayErrors.amount ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="relative"
              >
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted font-bold text-sm">₹</span>
                <input
                  type="number"
                  autoFocus
                  placeholder="0.00"
                  value={quickPayAmount}
                  onChange={(e) => {
                    setQuickPayAmount(e.target.value);
                    clearQuickPayError('amount');
                  }}
                  aria-invalid={quickPayErrors.amount ? true : undefined}
                  aria-describedby={quickPayErrors.amount ? 'quick-pay-amount-error' : undefined}
                  className={`w-full h-11 pl-8 pr-3 text-base font-bold font-mono neu-input neu-input-rect text-text ${
                    quickPayErrors.amount ? 'neu-input-error' : ''
                  }`}
                />
              </m.div>
              <FieldError id="quick-pay-amount-error">{quickPayErrors.amount}</FieldError>
            </div>

            {/* LIVE AUTOMATIC CALCULATION OF AMOUNT LEFT (Requirement 3) */}
            {parseFloat(quickPayAmount) > 0 && (
              <div className="p-3.5 rounded-xl neu-raised-sm space-y-2 animate-fade-in text-xs">
                <span className="font-bold text-primary block uppercase tracking-wider text-[10px]">
                  Real-time Calculation Preview
                </span>
                <div className="flex justify-between items-center text-text">
                  <span>Newly Entered Payment:</span>
                  <strong className="font-mono">₹{parseFloat(quickPayAmount).toLocaleString('en-IN')}</strong>
                </div>
                <div className="flex justify-between items-center text-text">
                  <span>New Total Paid:</span>
                  <strong className="font-mono text-primary">
                    ₹{(Number(paiseToRupees(quickPayPerson.acceptedSentPaymentsTotal)) + parseFloat(quickPayAmount)).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="flex justify-between items-center text-text pt-1 border-t neu-divider">
                  <span className="font-bold">Amount Left to Pay:</span>
                  <strong className="font-mono text-base font-black text-warning">
                    ₹{Math.max(0, paiseToRupees(quickPayPreviewBasePaise) - parseFloat(quickPayAmount)).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[11px] text-text-muted">Updated Status will be:</span>
                  {Math.max(0, paiseToRupees(quickPayPreviewBasePaise) - parseFloat(quickPayAmount)) === 0 ? (
                    <span className="status paid">Paid</span>
                  ) : (
                    <span className="status half">Half Paid</span>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text block">
                Payment Method
              </label>
              <Dropdown
                value={quickPayMode}
                onChange={setQuickPayMode}
                options={[
                  { value: 'online', label: 'UPI / GPay / PhonePe / Online' },
                  { value: 'cash', label: 'Cash Payment' },
                ]}
                ariaLabel="Payment method"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text block">
                Payment Date
              </label>
              <Input
                type="date"
                value={quickPayDate}
                onChange={(e) => {
                  setQuickPayDate(e.target.value);
                  clearQuickPayError('date');
                }}
                error={quickPayErrors.date}
                className="neu-input-rect"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setQuickPayPerson(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={quickPayLoading}
              >
                Save Payment
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL 2: GROUP SHARE OPTIONS (Requirement 4) */}
      {isGroupShareModalOpen && (
        <Modal
          isOpen={isGroupShareModalOpen}
          onClose={() => setIsGroupShareModalOpen(false)}
          title={`Share ${group?.name || 'Space'}`}
          size="md"
        >
          <div className="space-y-4">
            <p className="text-xs text-text-muted leading-relaxed">
              Invite roommates to join this space or share bills so everyone stays on the same page.
            </p>

            {/* WhatsApp Group Share — the main way this gets shared. */}
            <div className="p-4 rounded-[20px] neu-raised-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-success" />
                  WhatsApp Group Summary
                </span>
                <Button size="xs" variant="primary" onClick={handleGroupWhatsAppShare}>
                  Send on WhatsApp
                </Button>
              </div>
              <p className="text-[11px] text-text-muted">
                Sends a full statement breakdown with total spent, paid, and pending balances directly to your group chat.
              </p>
            </div>

            {/* Space Invite Link — secondary, one quiet row. */}
            <div className="px-3.5 py-3 rounded-[20px] neu-inset-sm flex items-center gap-3">
              <span className="text-xs font-bold text-text flex items-center gap-1.5 shrink-0">
                <Link2 className="w-4 h-4 text-primary" />
                Roommate Join Link
              </span>
              <span className="text-[11px] text-text-muted flex-1 min-w-0">
                Roommates can open this link to access the dashboard and view expenses.
              </span>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  addToast('Copied space link to clipboard! 📋', 'success');
                }}
              >
                Copy Link
              </Button>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setIsGroupShareModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL 3: PERSON DETAIL BILL DRAWER */}
      {detailPerson && (
        <Modal
          isOpen={Boolean(detailPerson)}
          onClose={() => setDetailPerson(null)}
          title={`Full Bill for ${detailPerson.name}`}
          size="lg"
        >
          <div className="space-y-4">
            {/* Totals — "Remaining Left" leads; Total Share and Amount
                Paid sit as a quiet line beneath it. */}
            <div className="p-4 rounded-[20px] neu-inset-sm">
              <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                Remaining Left
              </span>
              <strong className="font-mono font-black text-2xl text-warning block mt-0.5 tabular-nums">
                {formatINR(detailPerson.remainingToPay)}
              </strong>
              <span className="text-[11px] text-text-muted block mt-1">
                Total Share {formatINR(detailPerson.shareSplitsTotal)} · Amount Paid{' '}
                <span className="text-primary font-semibold">{formatINR(detailPerson.acceptedSentPaymentsTotal)}</span>
              </span>
            </div>

            {/* Expense splits for this person */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                Assigned Expenses
              </h4>
              <div className="max-h-60 overflow-y-auto space-y-2 pb-2">
                {expenses
                  .filter((e) => e.splits?.some((s) => s.personId === detailPerson.id || s.person?.id === detailPerson.id))
                  .map((e) => {
                    const split = e.splits?.find((s) => s.personId === detailPerson.id || s.person?.id === detailPerson.id);
                    const billRow = allIndividualRows.find((r) => r.expenseId === e.id && r.personId === detailPerson.id);
                    const rowLeft = billRow?.leftShare ?? split?.amount ?? 0;
                    return (
                      <div key={e.id} className="p-3 rounded-[20px] neu-raised-sm flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <strong className="text-text block">{e.title}</strong>
                          <span className="text-[11px] text-text-muted">{formatDate(e.date)} • Paid by {e.paidByPerson?.name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <strong className="font-mono">{formatINR(split?.amount || e.totalAmount)}</strong>
                          {group.status === 'active' && !group.isFrozen && rowLeft > 0 && (
                            <Button
                              size="xs"
                              variant="primary"
                              onClick={() => {
                                setDetailPerson(null);
                                openQuickPay(detailPerson, { expenseId: e.id, amountPaise: rowLeft });
                              }}
                            >
                              Pay {formatINR(rowLeft)}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setDetailPerson(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* EXISTING CORE MODALS */}
      <AddPersonModal
        isOpen={isPersonModalOpen}
        onClose={() => setIsPersonModalOpen(false)}
        groupId={groupId}
        onPersonAdded={fetchData}
      />

      <AddExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        groupId={groupId}
        people={people}
        onExpenseAdded={fetchData}
      />

      <EditExpenseDateModal
        isOpen={Boolean(expenseDateTarget)}
        onClose={() => setExpenseDateTarget(null)}
        groupId={groupId}
        expense={expenseDateTarget}
        onExpenseUpdated={(updatedExpense) => {
          setExpenses((current) =>
            current.map((expense) =>
              expense.id === updatedExpense.id
                ? { ...expense, date: updatedExpense.date }
                : expense
            )
          );
        }}
      />

      <AddPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        groupId={groupId}
        people={people}
        expenses={expenses}
        defaultFromPersonId={paymentModalDefaults.fromPersonId}
        defaultToPersonId={paymentModalDefaults.toPersonId}
        isHost={isHost}
        currentPerson={currentPerson}
        onPaymentAdded={fetchData}
      />

      <EditGroupModal
        isOpen={isEditGroupModalOpen}
        onClose={() => setIsEditGroupModalOpen(false)}
        group={group}
        onGroupUpdated={fetchData}
      />

      {/* Reject Payment Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Reject Payment Submission"
        size="sm"
      >
        <form onSubmit={handleRejectPayment} noValidate className="space-y-4">
          <p className="text-xs text-text-muted">
            Provide a clear reason why this payment cannot be accepted.
          </p>
          <div>
            <m.div
              animate={rejectError ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError('');
                }}
                placeholder="e.g. UPI transaction ID not found in bank statement"
                aria-invalid={rejectError ? true : undefined}
                aria-describedby={rejectError ? 'reject-reason-error' : undefined}
                className={`w-full p-2.5 text-base sm:text-xs neu-input neu-input-rect text-text ${
                  rejectError ? 'neu-input-error' : ''
                }`}
              />
            </m.div>
            <FieldError id="reject-reason-error">{rejectError}</FieldError>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" loading={rejecting}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>

      {/* Clear Bill Modal (host-only) */}
      <Modal
        isOpen={Boolean(clearTarget)}
        onClose={() => {
          setClearTarget(null);
          setClearReason('');
        }}
        title={`Mark "${clearTarget?.title}" cleared?`}
      >
        <form onSubmit={handleConfirmClear} noValidate className="space-y-4">
          <p className="text-xs text-text-muted">
            The bill is settled without a payment. Its amount left becomes ₹0
            and it stops counting as pending, but Total Paid does not change.
            Any pending payment requests for this bill are closed.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Adjusted against earlier payment', 'Forgiven'].map((pick) => (
              <Button
                key={pick}
                type="button"
                variant={clearReason === pick ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setClearReason(pick)}
              >
                {pick}
              </Button>
            ))}
          </div>
          <textarea
            rows={2}
            value={clearReason}
            onChange={(e) => setClearReason(e.target.value)}
            placeholder="e.g. Adjusted against earlier payment"
            className="w-full p-2.5 text-base sm:text-xs neu-input neu-input-rect text-text"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setClearTarget(null);
                setClearReason('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={clearing} disabled={!clearReason.trim()}>
              Mark Cleared
            </Button>
          </div>
        </form>
      </Modal>

      {/* Settle Confirmation Dialog */}
      <ConfirmDialog
        isOpen={settleDialogOpen}
        onClose={() => setSettleDialogOpen(false)}
        onConfirm={handleConfirmSettle}
        title="Settle and Lock Space"
        message="All balances are settled (₹0.00). Locking this space will prevent new expenses or modifications unless reopened by the host."
        confirmText="Confirm & Settle"
        confirmVariant="success"
        loading={settling}
      />

      {/* Delete Space Confirmation Dialog (Requirement 1: Host & Admin can delete) */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteGroup}
        title={`Delete "${group?.name}"?`}
        message="Are you sure you want to permanently delete this space? All bills, expenses, repayments, and roommate balances will be deleted. This action cannot be undone."
        confirmText="Confirm & Delete"
        confirmVariant="danger"
        loading={deletingGroup}
      />

      {/* Undo Payment Confirmation Dialog (host-only) */}
      <ConfirmDialog
        isOpen={undoDialogOpen}
        onClose={() => setUndoDialogOpen(false)}
        onConfirm={handleConfirmUndoPayment}
        title="Undo this payment?"
        description={
          undoTargetPayment
            ? `This removes the ${formatINR(undoTargetPayment.amount)} payment from ${undoTargetPayment.fromPerson?.name} to ${undoTargetPayment.toPerson?.name}. The bill goes back to Pending (or Half Paid if another part-payment remains). You can record the payment again afterwards if needed.`
            : ''
        }
        confirmText="Undo Payment"
        variant="danger"
        loading={undoingId === undoTargetPayment?.id}
      />
    </div>
  );
}
