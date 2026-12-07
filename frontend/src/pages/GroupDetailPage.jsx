import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/common/Navbar.jsx';
import Badge from '../components/common/Badge.jsx';
import Button from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import Tabs from '../components/common/Tabs.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { SkeletonCard, SkeletonStat } from '../components/common/Skeleton.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import Modal from '../components/common/Modal.jsx';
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
  Clock,
  ChevronRight,
  AlertCircle,
  Share2,
  MessageCircle,
  Link2,
  Eye,
  EyeOff,
  Pencil,
  Calendar,
  Check,
  Coins,
  Sparkles,
  Search,
  Filter,
  Home,
  Zap,
  List,
  LayoutGrid,
  ChevronDown,
  Trash2,
} from 'lucide-react';
import {
  m,
  AnimatePresence,
  Stagger,
  AnimatedProgressBar,
  ScrollProgressBar,
  springs,
  easings,
} from '../motion/index.js';
import AnimatedAmount from '../components/common/AnimatedAmount.jsx';
import { emitShardBurst } from '../components/effects/ParticleCanvas.jsx';
import { listItem } from '../motion/variants.js';

const CATEGORY_COLORS = {
  cab: '#f59e0b',
  bus: '#06b6d4',
  food: '#10b981',
  movie: '#8b5cf6',
  others: '#64748b',
  Rent: '#08b98d',
  Utilities: '#2f6fbd',
  Food: '#10b981',
  Groceries: '#10b981',
  Other: '#64748b',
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
      return { label: 'Cab', icon: '🚕', color: '#f59e0b', badgeClass: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
    case 'bus':
      return { label: 'Bus', icon: '🚌', color: '#06b6d4', badgeClass: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20' };
    case 'food':
      return { label: 'Food', icon: '🍔', color: '#10b981', badgeClass: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
    case 'movie':
      return { label: 'Movie', icon: '🎬', color: '#8b5cf6', badgeClass: 'bg-purple-500/10 text-purple-500 border-purple-500/20' };
    default:
      return { label: 'Others', icon: '📦', color: '#64748b', badgeClass: 'bg-slate-500/10 text-slate-400 border-slate-500/20' };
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
  const [chartMode, setChartMode] = useState('spending');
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

  // Payment accept/reject states
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetPayment, setRejectTargetPayment] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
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
    if (!rejectTargetPayment || !rejectReason.trim()) {
      addToast('Please provide a rejection reason', 'error');
      return;
    }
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
    const amountNum = parseFloat(quickPayAmount);
    if (!amountNum || amountNum <= 0) {
      addToast('Please enter a valid amount paid', 'error');
      return;
    }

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
  const handleUpdateSplitStatus = async (row, newStatus, event) => {
    // A settled group is locked: no status changes.
    if (group?.status !== 'active') return;
    if (newStatus === row.status) return;
    if (event?.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      const colorMap = {
        Paid: ['#10b981', '#20d6a8', '#34d399'],
        'Half Paid': ['#f59e0b', '#fbbf24'],
        Cleared: ['#8b5cf6', '#a78bfa'],
        Pending: ['#f43f5e', '#fb7185'],
      };
      emitShardBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, {
        count: 18,
        colors: colorMap[newStatus],
      });
    }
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
      const color = CATEGORY_COLORS[catKey] || CATEGORY_COLORS[catName] || '#64748b';
      return {
        name: catName,
        amount: map[catName],
        percent: Math.round((map[catName] / total) * 100),
        color,
      };
    });

    if (categories.length === 0) {
      categories.push({ name: 'General', amount: summary?.totalSpent || 0, percent: 100, color: '#08b98d' });
    }
    categories.sort((a, b) => b.amount - a.amount);
    return categories;
  }, [expenses, summary]);

  // Donut chart conic gradient
  const donutGradient = useMemo(() => {
    if (!categoryStats.length) return 'conic-gradient(#08b98d 0% 100%)';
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
          <div className="w-48 h-8 bg-surface-raised rounded-xl skeleton-shimmer" />
          <SkeletonStat count={4} />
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
    <div className="min-h-screen bg-background text-text flex flex-col pb-24 sm:pb-12 transition-colors relative">
      <ScrollProgressBar />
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
              <h1 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
                {group.name}
              </h1>
              {isHost && group.status === 'active' && !group.isFrozen && (
                <m.button
                  type="button"
                  whileTap={{ scale: 0.9, transition: springs.snappy }}
                  onClick={() => setIsEditGroupModalOpen(true)}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-raised transition-colors border border-transparent hover:border-border cursor-pointer"
                  title="Edit space details"
                  aria-label="Edit space details"
                >
                  <Pencil className="w-4 h-4" />
                </m.button>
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
              {/* Bills Header with Controls & Toggle Buttons */}
              <div className="bills-header">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-text">Bills</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Individual bill shares, amounts paid, and pending balances
                  </p>
                </div>

                <div className="flex flex-col gap-2.5">
                  {/* Row 1: Search */}
                  <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  {/* Search box */}
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search bills..."
                      className="w-full h-11 sm:h-8 pl-8 pr-3 text-base sm:text-xs rounded-lg border border-border bg-surface text-text placeholder:text-text-muted focus:border-primary"
                    />
                  </div>
                  </div>

                  {/* Row 2: Filters & view controls */}
                  <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap justify-end">
                  {/* Category Filter */}
                  <div className="relative">
                    <select
                      value={billCategoryFilter}
                      onChange={(e) => setBillCategoryFilter(e.target.value)}
                      className="h-11 sm:h-8 px-2 sm:px-2.5 text-base sm:text-xs font-semibold rounded-lg border border-border bg-surface text-text cursor-pointer"
                      aria-label="Filter bill category"
                    >
                      <option value="all">All Categories</option>
                      <option value="cab">🚕 Cab</option>
                      <option value="bus">🚌 Bus</option>
                      <option value="food">🍔 Food</option>
                      <option value="movie">🎬 Movie</option>
                      <option value="others">📦 Others</option>
                    </select>
                  </div>

                  {/* Card & Bill Visible to Group Toggle Button (host only) */}
                  {isHost && (
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.97, transition: springs.snappy }}
                    onClick={handleToggleGroupVisibility}
                    className={`px-3 py-2.5 sm:py-1.5 min-h-11 sm:min-h-0 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border shadow-2xs cursor-pointer ${
                      groupBillsVisible
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-surface-raised text-text-muted border-border hover:text-text'
                    }`}
                    title="Toggle whether roommate cards and bills are visible to the group or kept private"
                  >
                    {groupBillsVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="whitespace-nowrap hidden sm:inline">Bills Visible to Group</span>
                        <span className="whitespace-nowrap sm:hidden">Visible</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-text-muted shrink-0" />
                        <span className="whitespace-nowrap hidden sm:inline">Cards & Bills Private</span>
                        <span className="whitespace-nowrap sm:hidden">Private</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                      </>
                    )}
                  </m.button>
                  )}

                  {/* View Mode Switcher (Table / Cards) */}
                  <div className="flex items-center rounded-lg bg-surface-raised border border-border p-0.5">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96, transition: springs.snappy }}
                      onClick={() => setViewMode('table')}
                      className={`px-2.5 py-2.5 sm:py-1 min-h-11 sm:min-h-0 rounded-md text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'table' ? 'bg-surface text-text shadow-2xs' : 'text-text-muted hover:text-text'
                      }`}
                      title="Referenced bill table design"
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Table</span>
                    </m.button>
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96, transition: springs.snappy }}
                      onClick={() => setViewMode('cards')}
                      className={`px-2.5 py-2.5 sm:py-1 min-h-11 sm:min-h-0 rounded-md text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer ${
                        viewMode === 'cards' ? 'bg-surface text-text shadow-2xs' : 'text-text-muted hover:text-text'
                      }`}
                      title="Cards view"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Cards</span>
                    </m.button>
                  </div>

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
                  <div className="mx-4 sm:mx-6 my-4 p-4 rounded-xl bg-surface-raised border border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="avatar-badge bg-primary text-xs">
                        {sel.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm text-text">{sel.name}</h3>
                          <span className={selStatus.className}>{selStatus.label}</span>
                          {sel.isHost && <Badge variant="brand" size="xs">Host</Badge>}
                        </div>
                        <p className="text-xs text-text-muted mt-0.5">
                          {sel.phone ? `Phone: ${sel.phone}` : 'Roommate'}
                        </p>
                      </div>
                    </div>

                    {/* Financial details: Total, Paid, Left */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                      <div className="px-2 sm:px-3 py-1.5 rounded-lg bg-surface border border-border">
                        <span className="text-[10px] uppercase font-bold text-text-muted block">Total Bill</span>
                        <strong className="text-[11px] sm:text-sm font-bold text-text font-mono">
                          {formatINR(sel.shareSplitsTotal || 0)}
                        </strong>
                      </div>
                      <div className="px-2 sm:px-3 py-1.5 rounded-lg bg-surface border border-border">
                        <span className="text-[10px] uppercase font-bold text-text-muted block">Amount Paid</span>
                        <strong className="text-[11px] sm:text-sm font-bold text-primary font-mono">
                          {formatINR(sel.acceptedSentPaymentsTotal || 0)}
                        </strong>
                      </div>
                      <div className="px-2 sm:px-3 py-1.5 rounded-lg bg-surface border border-border">
                        <span className="text-[10px] uppercase font-bold text-text-muted block">Amount Left</span>
                        <strong
                          className={`text-[11px] sm:text-sm font-bold font-mono ${
                            selRemaining > 0 ? 'text-warning' : 'text-primary'
                          }`}
                        >
                          {formatINR(selRemaining)}
                        </strong>
                      </div>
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
                        iconLeft={<MessageCircle className="w-3.5 h-3.5 text-emerald-500" />}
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
                      <Stagger staggerChildren={0.05} className="table-wrap hidden sm:block">
                        <table className="w-full border-collapse min-w-[620px]">
                      <thead>
                        <tr className="border-b border-border bg-surface-raised/60">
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
                            <m.tr
                              key={row.rowId}
                              layout
                              variants={listItem}
                              transition={springs.smooth}
                              className="hover-lift-row hover:bg-surface-raised/50 transition-colors"
                            >
                              <td className="py-3 px-4 pl-6">
                                <div className="flex items-center gap-3">
                                  <span className="w-8 h-8 rounded-lg flex items-center justify-center text-base bg-surface-raised border border-border shrink-0 shadow-2xs">
                                    {row.catInfo.icon}
                                  </span>
                                  <div>
                                    <strong className="text-xs sm:text-sm font-bold text-text block">
                                      {row.title}
                                    </strong>
                                    <span className="text-[11px] text-text-muted flex items-center gap-1.5 mt-0.5">
                                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${row.catInfo.badgeClass}`}>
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
                                      <span className="text-[11px] text-violet-600 dark:text-violet-400 block mt-0.5">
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
                                      <span className="ml-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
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
                                <strong className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                                  {formatINR(row.paidShare)}
                                </strong>
                              </td>

                              {/* Left Column */}
                              <td className="py-3 px-4">
                                  <strong
                                  className={`text-xs sm:text-sm font-bold font-mono ${
                                    row.leftShare > 0 ? 'text-warning' : 'text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  {formatINR(row.leftShare)}
                                </strong>
                              </td>

                              {/* Status Dropdown Pill */}
                              <td className="py-3 px-4">
                                <m.div
                                  whileTap={{ scale: 0.96, transition: springs.snappy }}
                                  className="relative inline-block"
                                >
                                  <select
                                    value={row.status}
                                    disabled={group?.status !== 'active' || (row.isCleared && !isHost)}
                                    onChange={(e) => handleUpdateSplitStatus(row, e.target.value, e)}
                                    className={`text-base sm:text-xs font-semibold py-2.5 sm:py-1 px-2.5 rounded-full border appearance-none pr-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all shadow-2xs min-h-11 sm:min-h-0 ${
                                      group?.status !== 'active' || (row.isCleared && !isHost)
                                        ? 'cursor-not-allowed opacity-60'
                                        : 'cursor-pointer'
                                    } ${getBillStatusPillClass(statusKey)}`}
                                    title={
                                      isHost
                                        ? 'Change payment status (Pending, Half Paid, Paid, Cleared)'
                                        : 'Change payment status (Pending, Half Paid, Paid)'
                                    }
                                  >
                                    <option value="Pending" className="bg-surface text-text">Pending</option>
                                    <option value="Half Paid" className="bg-surface text-text">Half Paid</option>
                                    <option value="Paid" className="bg-surface text-text">Paid</option>
                                    {/* Always rendered so a cleared row displays
                                        its status; disabled for non-hosts,
                                        who cannot clear or reopen a bill. */}
                                    <option value="Cleared" disabled={!isHost} className="bg-surface text-text">Cleared</option>
                                  </select>
                                  <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                                </m.div>
                              </td>
                            </m.tr>
                          );
                        })}
                      </tbody>
                    </table>
                      </Stagger>
                        {/* Mobile: stacked bill cards instead of the wide
                            table, so amounts and the status dropdown are
                            reachable without sideways scrolling. */}
                        <Stagger staggerChildren={0.05} className="sm:hidden divide-y divide-border">
                          {visibleBillRows.map((row) => {
                            const mStatusKey = getBillStatusKey(row.status);
                            return (
                              <m.div
                                key={row.rowId}
                                layout
                                variants={listItem}
                                whileTap={{ scale: 0.985, transition: springs.snappy }}
                                className="hover-lift-row touch-pressable px-4 py-3.5 space-y-2.5 hover:bg-surface-raised/30"
                              >
                                <div className="flex items-start gap-3">
                                  <span className="w-8 h-8 rounded-lg flex items-center justify-center text-base bg-surface-raised border border-border shrink-0 shadow-2xs">
                                    {row.catInfo.icon}
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <strong className="text-sm font-bold text-text block">{row.title}</strong>
                                    {row.isCleared && row.clearedReason && (
                                      <span className="text-[11px] text-violet-600 dark:text-violet-400 block mt-0.5">
                                        Cleared: {row.clearedReason}
                                      </span>
                                    )}
                                    <span className="text-[11px] text-text-muted flex items-center gap-1.5 mt-0.5 flex-wrap">
                                      <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border ${row.catInfo.badgeClass}`}>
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
                                <div className="grid grid-cols-3 gap-1.5 text-center">
                                  <div className="px-2 py-1.5 rounded-lg bg-surface-raised border border-border">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Total</span>
                                    <strong className="text-[11px] font-bold text-text font-mono block">{formatINR(row.totalShare)}</strong>
                                  </div>
                                  <div className="px-2 py-1.5 rounded-lg bg-surface-raised border border-border">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Paid</span>
                                    <strong className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono block">{formatINR(row.paidShare)}</strong>
                                  </div>
                                  <div className="px-2 py-1.5 rounded-lg bg-surface-raised border border-border">
                                    <span className="text-[10px] uppercase font-bold text-text-muted block">Left</span>
                                    <strong className={`text-[11px] font-bold font-mono block ${row.leftShare > 0 ? 'text-warning' : 'text-emerald-600 dark:text-emerald-400'}`}>{formatINR(row.leftShare)}</strong>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-text-muted">Status</span>
                                  <m.div
                                    whileTap={{ scale: 0.96, transition: springs.snappy }}
                                    className="relative inline-block"
                                  >
                                    <select
                                      value={row.status}
                                      disabled={group?.status !== 'active' || (row.isCleared && !isHost)}
                                      onChange={(e) => handleUpdateSplitStatus(row, e.target.value, e)}
                                      className={`text-base font-semibold py-2 px-2.5 rounded-full border appearance-none pr-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all shadow-2xs min-h-11 ${
                                        group?.status !== 'active' || (row.isCleared && !isHost)
                                          ? 'cursor-not-allowed opacity-60'
                                          : 'cursor-pointer'
                                      } ${getBillStatusPillClass(mStatusKey)}`}
                                      title={
                                        isHost
                                          ? 'Change payment status (Pending, Half Paid, Paid, Cleared)'
                                          : 'Change payment status (Pending, Half Paid, Paid)'
                                      }
                                    >
                                      <option value="Pending" className="bg-surface text-text">Pending</option>
                                      <option value="Half Paid" className="bg-surface text-text">Half Paid</option>
                                      <option value="Paid" className="bg-surface text-text">Paid</option>
                                      {/* Always rendered so a cleared row displays
                                          its status; disabled for non-hosts,
                                          who cannot clear or reopen a bill. */}
                                      <option value="Cleared" disabled={!isHost} className="bg-surface text-text">Cleared</option>
                                    </select>
                                    <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                                  </m.div>
                                </div>
                              </m.div>
                            );
                          })}
                        </Stagger>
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
                            <Card className="p-5 flex flex-col justify-between space-y-4 hover:border-primary/40 transition-colors">
                              {/* Header: Avatar, Name, Status Badge */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="avatar-badge bg-primary">
                                    {initials}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <h3 className="font-bold text-base text-text truncate">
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

                              {/* Financial Breakdown (Total, Paid, Left) */}
                              <div className="grid grid-cols-3 gap-2 py-3 px-3.5 rounded-xl bg-surface-raised border border-border text-center">
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                                    Total Bill
                                  </span>
                                  <strong className="text-xs sm:text-sm font-extrabold text-text font-mono mt-0.5 block">
                                    {formatINR(totalShare)}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                                    Amount Paid
                                  </span>
                                  <strong className="text-xs sm:text-sm font-extrabold text-primary font-mono mt-0.5 block">
                                    {formatINR(paid)}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-text-muted block tracking-wider">
                                    Amount Left
                                  </span>
                                  <strong className={`text-xs sm:text-sm font-extrabold font-mono mt-0.5 block ${
                                    remaining > 0 ? 'text-warning' : 'text-primary'
                                  }`}>
                                    {formatINR(remaining)}
                                  </strong>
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
                                    iconLeft={<MessageCircle className="w-3.5 h-3.5 text-emerald-500" />}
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
                title="No expenses recorded"
                description="Log the first bill or shared expense to start splitting."
                actionText={isHost ? "Add Expense" : null}
                onAction={isHost ? () => setIsExpenseModalOpen(true) : undefined}
              />
            ) : (
              <Stagger className="bg-surface border border-border rounded-2xl divide-y divide-border overflow-hidden shadow-low">
                {expenses.map((exp) => (
                  <m.div key={exp.id} variants={listItem}>
                    <div className="hover-lift-row touch-pressable px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-raised/50 transition-colors">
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
                  </m.div>
                ))}
              </Stagger>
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
                title="No payments recorded"
                description="When members pay their share, record payments to settle their balance."
              />
            ) : (
              <Stagger className="bg-surface border border-border rounded-2xl divide-y divide-border overflow-hidden shadow-low">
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
                  <m.div key={pay.id} variants={listItem}>
                    <div className="hover-lift-row touch-pressable px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-raised/50 transition-colors">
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

                      <div className="flex items-center gap-3">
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
                  </m.div>
                  );
                })}
              </Stagger>
            )}
          </div>
        )}
        {/* TOP BENTO STATS GRID (Requirement 3: Full details for room of persons) */}
        {!isHiddenViewer && summary && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Billing summary">
            {/* 1. Overall Bill / Total Spent */}
            <m.article whileHover={{ y: -2 }} transition={springs.snappy} className="stat-card group">
              <div className="stat-top">
                <span>Overall Bills</span>
                <span className="stat-icon green group-hover:scale-110 transition-transform">
                  <Receipt className="w-4 h-4" />
                </span>
              </div>
              <strong>
                <AnimatedAmount amount={summary.totalSpent} />
              </strong>
              <p>Across {expenses.length} bills recorded</p>
              <div className="mini-bars" aria-hidden="true">
                {[36, 52, 44, 65, 59, 78, 70, 92].map((height, index) => (
                  <m.i
                    key={index}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ ...springs.smooth, delay: 0.05 * index }}
                    style={{ height: height * 0.7, transformOrigin: 'bottom' }}
                  />
                ))}
              </div>
            </m.article>

            {/* 2. Paid / Repaid Amount */}
            <m.article whileHover={{ y: -2 }} transition={springs.snappy} className="stat-card group">
              <div className="stat-top">
                <span>Total Paid</span>
                <span className="stat-icon green group-hover:scale-110 transition-transform">
                  <Check className="w-4 h-4" />
                </span>
              </div>
              <strong className="text-primary">
                <AnimatedAmount amount={summary.totalReceived} />
              </strong>
              <p>{repaidPercent}% of total bills collected</p>
              <AnimatedProgressBar percent={repaidPercent} />
            </m.article>

            {/* 3. Pending / Amount Left */}
            <m.article whileHover={{ y: -2 }} transition={springs.snappy} className="stat-card group">
              <div className="stat-top">
                <span>Pending Dues</span>
                <span className="stat-icon amber group-hover:scale-110 transition-transform">
                  <Coins className="w-4 h-4" />
                </span>
              </div>
              <strong className="text-warning">
                <AnimatedAmount amount={totalRemainingDues} />
              </strong>
              <p>{unpaidMembers.length} member{unpaidMembers.length === 1 ? '' : 's'} have balances</p>
              <AnimatedProgressBar
                tone="amber"
                percent={Math.min(100, 100 - repaidPercent)}
              />
            </m.article>

            {/* 4. Dues / Settlement Health */}
            <m.article whileHover={{ y: -2 }} transition={springs.snappy} className="stat-card group">
              <div className="stat-top">
                <span>Settlement Health</span>
                <span className="stat-icon red group-hover:scale-110 transition-transform">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <strong>
                {unpaidMembers.length === 0 ? (
                  <span className="text-primary text-xl">All Settled! 🎉</span>
                ) : (
                  <span>{unpaidMembers.length} Pending</span>
                )}
              </strong>
              <p>
                {unpaidMembers.length === 0
                  ? 'All roommate bills are ₹0.00'
                  : 'Pending member contributions'}
              </p>
              <div className="flex items-center -space-x-1.5 mt-2">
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
            </m.article>
          </section>
        )}

        {/* GRAPH SECTION (Requirement 3: Graph section where all bills are shown in graphs) */}
        <section className="panel spending-panel bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs overflow-hidden mb-6">
          <div className="panel-header flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-lg font-black text-text tracking-tight">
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
                <select
                  value={chartPeriod}
                  onChange={(e) => setChartPeriod(e.target.value)}
                  className="h-11 sm:h-8 px-2.5 rounded-lg border border-border bg-surface text-text text-base sm:text-xs font-semibold cursor-pointer"
                  aria-label="Filter chart period"
                >
                  <option>This year</option>
                  <option>Last 6 months</option>
                  <option>This month</option>
                </select>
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
                  <div className="y-labels flex flex-col justify-between h-[155px] w-14 text-right pr-2 text-[10px] font-semibold text-text-muted shrink-0 select-none">
                    <span>₹{Math.round(chartData.maxVal).toLocaleString('en-IN')}</span>
                    <span>₹{Math.round(chartData.maxVal * 0.75).toLocaleString('en-IN')}</span>
                    <span>₹{Math.round(chartData.maxVal * 0.5).toLocaleString('en-IN')}</span>
                    <span>₹{Math.round(chartData.maxVal * 0.25).toLocaleString('en-IN')}</span>
                    <span>₹0</span>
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
                          className="absolute -translate-x-1/2 -translate-y-full z-20 pointer-events-none px-2.5 py-1 rounded-lg bg-surface border border-border shadow-med text-xs whitespace-nowrap"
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
                              className="fill-surface stroke-primary cursor-pointer"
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
                        className={`p-2 rounded-lg border transition-colors ${
                          isCatHovered
                            ? 'bg-surface-raised border-primary/35'
                            : 'bg-transparent border-transparent border-b-border rounded-none'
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
                        <div className="h-1.5 w-full rounded-full bg-surface-raised overflow-hidden">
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
          <form onSubmit={handleQuickPaySubmit} className="space-y-4">
            {/* Person's current billing stats */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 py-3 px-2.5 sm:px-3.5 rounded-xl bg-surface-raised border border-border text-center text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Total Bill</span>
                <strong className="font-mono text-[11px] sm:text-xs mt-0.5 block">{formatINR(quickPayPerson.shareSplitsTotal)}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Already Paid</span>
                <strong className="font-mono text-primary text-[11px] sm:text-xs mt-0.5 block">{formatINR(quickPayPerson.acceptedSentPaymentsTotal)}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Current Left</span>
                <strong className="font-mono text-amber-500 text-[11px] sm:text-xs mt-0.5 block">{formatINR(quickPayPerson.remainingToPay)}</strong>
              </div>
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
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                        quickPayExpenseId === r.expenseId
                          ? 'bg-primary/10 border-primary/40'
                          : 'bg-surface-raised border-border hover:border-primary/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="quickpay-bill"
                        checked={quickPayExpenseId === r.expenseId}
                        onChange={() => handleQuickPayBillSelect(r)}
                        className="accent-emerald-500 shrink-0"
                      />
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
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                      quickPayExpenseId === null
                        ? 'bg-primary/10 border-primary/40'
                        : 'bg-surface-raised border-border hover:border-primary/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="quickpay-bill"
                      checked={quickPayExpenseId === null}
                      onChange={() => handleQuickPayBillSelect(null)}
                      className="accent-emerald-500 shrink-0"
                    />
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
              <p className="text-[11px] leading-relaxed text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                You already have a pending request for this bill — the host hasn&apos;t decided yet. You can still send another.
              </p>
            )}

            {/* Amount input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text block">
                Enter Amount Paid Now (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted font-bold text-sm">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  autoFocus
                  placeholder="0.00"
                  value={quickPayAmount}
                  onChange={(e) => setQuickPayAmount(e.target.value)}
                  className="w-full h-11 pl-8 pr-3 text-base font-bold font-mono rounded-xl border border-border bg-surface text-text focus:border-primary"
                />
              </div>
            </div>

            {/* LIVE AUTOMATIC CALCULATION OF AMOUNT LEFT (Requirement 3) */}
            {parseFloat(quickPayAmount) > 0 && (
              <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25 space-y-2 animate-fade-in text-xs">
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
                <div className="flex justify-between items-center text-text pt-1 border-t border-primary/20">
                  <span className="font-bold">Amount Left to Pay:</span>
                  <strong className="font-mono text-base font-black text-amber-500">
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
              <select
                value={quickPayMode}
                onChange={(e) => setQuickPayMode(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-border bg-surface text-text focus:border-primary"
              >
                <option value="online">UPI / GPay / PhonePe / Online</option>
                <option value="cash">Cash Payment</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text block">
                Payment Date
              </label>
              <input
                type="date"
                value={quickPayDate}
                onChange={(e) => setQuickPayDate(e.target.value)}
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-xs rounded-xl border border-border bg-surface text-text focus:border-primary"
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

            {/* WhatsApp Group Share */}
            <div className="p-4 rounded-xl bg-surface-raised border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-emerald-500" />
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

            {/* Space Invite Link */}
            <div className="p-4 rounded-xl bg-surface-raised border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-primary" />
                  Roommate Join Link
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
              <p className="text-[11px] text-text-muted">
                Roommates can open this link to access the dashboard and view expenses.
              </p>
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
            {/* Totals */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 py-3 px-2.5 sm:px-4 rounded-xl bg-surface-raised border border-border text-center text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Total Share</span>
                <strong className="font-mono text-[11px] sm:text-sm mt-0.5 block">{formatINR(detailPerson.shareSplitsTotal)}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Amount Paid</span>
                <strong className="font-mono text-[11px] sm:text-sm text-primary mt-0.5 block">{formatINR(detailPerson.acceptedSentPaymentsTotal)}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted block">Remaining Left</span>
                <strong className="font-mono text-[11px] sm:text-sm text-amber-500 mt-0.5 block">{formatINR(detailPerson.remainingToPay)}</strong>
              </div>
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
                      <div key={e.id} className="p-3 rounded-xl bg-surface-raised border border-border flex items-center justify-between gap-2 text-xs">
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
        <form onSubmit={handleRejectPayment} className="space-y-4">
          <p className="text-xs text-text-muted">
            Provide a clear reason why this payment cannot be accepted.
          </p>
          <textarea
            required
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. UPI transaction ID not found in bank statement"
            className="w-full p-2.5 text-xs rounded-xl border border-border bg-surface text-text focus:border-primary"
          />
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
        <form onSubmit={handleConfirmClear} className="space-y-4">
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
            required
            rows={2}
            value={clearReason}
            onChange={(e) => setClearReason(e.target.value)}
            placeholder="e.g. Adjusted against earlier payment"
            className="w-full p-2.5 text-xs rounded-xl border border-border bg-surface text-text focus:border-primary"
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
