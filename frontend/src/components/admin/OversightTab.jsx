import React, { useState, useEffect, useCallback } from 'react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import Dropdown from '../common/Dropdown.jsx';
import SensitiveActionModal from '../common/SensitiveActionModal.jsx';
import AnimatedAmount from '../common/AnimatedAmount.jsx';
import { CreditCard, Receipt, AlertCircle, Search, RefreshCw, Clock, Edit2, Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import { formatINR } from '../../utils/currency.js';
import { parsePositiveAmount } from '../../utils/validation.js';
import { useToast } from '../../context/ToastContext.jsx';
import api from '../../api/client.js';

export default function OversightTab() {
  const [subTab, setSubTab] = useState('payments'); // 'payments' | 'expenses' | 'pending'
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isDeletedFilter, setIsDeletedFilter] = useState('all');
  const { addToast } = useToast();

  // Edit / Override Modal state
  const [overrideModal, setOverrideModal] = useState({
    isOpen: false,
    entityType: 'payment', // 'payment' | 'expense'
    action: 'edit', // 'edit' | 'void' | 'restore'
    item: null,
    title: '',
    amount: '',
    status: 'pending',
    mode: 'online',
  });

  const [sensitiveModal, setSensitiveModal] = useState({
    isOpen: false,
    title: '',
    description: '',
    confirmText: '',
    variant: 'danger',
    onConfirm: null,
  });

  // Custom inline errors for the override form (it is `noValidate`:
  // the browser never shows its own bubbles).
  const [overrideErrors, setOverrideErrors] = useState({});
  const clearOverrideError = (field) =>
    setOverrideErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (subTab === 'payments' || subTab === 'pending') {
        const params = {
          page,
          limit: 25,
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          isDeleted: isDeletedFilter !== 'all' ? isDeletedFilter : undefined,
          pendingTooLong: subTab === 'pending' ? 'true' : undefined,
        };
        const res = await api.get('/admin/payments', { params });
        const paymentList = res?.data?.payments || res?.data?.data?.payments || (Array.isArray(res?.data) ? res.data : []);
        setItems(paymentList);
        setTotalPages(res?.data?.pagination?.totalPages || res?.data?.data?.pagination?.totalPages || 1);
      } else {
        const params = {
          page,
          limit: 25,
          search: search.trim() || undefined,
          isDeleted: isDeletedFilter !== 'all' ? isDeletedFilter : undefined,
        };
        const res = await api.get('/admin/expenses', { params });
        const expenseList = res?.data?.expenses || res?.data?.data?.expenses || (Array.isArray(res?.data) ? res.data : []);
        setItems(expenseList);
        setTotalPages(res?.data?.pagination?.totalPages || res?.data?.data?.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load oversight records', err);
      addToast(err.message || 'Failed to load transaction records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [subTab, page, search, statusFilter, isDeletedFilter, addToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = (item, entityType, action) => {
    if (action === 'void' || action === 'restore') {
      setSensitiveModal({
        isOpen: true,
        title: `${action === 'void' ? 'Void' : 'Restore'} ${entityType === 'payment' ? 'Payment' : 'Expense'}`,
        description: `Are you sure you want to ${action} this transaction? This overrides balances and will be logged in the public ledger under role "Admin".`,
        confirmText: action === 'void' ? 'Void Record' : 'Restore Record',
        variant: action === 'void' ? 'danger' : 'primary',
        onConfirm: async ({ reason, password }) => {
          const endpoint = entityType === 'payment' ? `/admin/payments/${item.id}/override` : `/admin/expenses/${item.id}/override`;
          await api.post(endpoint, { action, reason, password });
          addToast(`Record ${action}ed successfully.`, 'success');
          fetchData();
        },
      });
    } else if (action === 'edit') {
      setOverrideModal({
        isOpen: true,
        entityType,
        action: 'edit',
        item,
        title: item.title || '',
        amount: item.amount ? (item.amount / 100).toString() : item.totalAmount ? (item.totalAmount / 100).toString() : '',
        status: item.status || 'pending',
        mode: item.mode || 'online',
      });
    }
  };

  const submitEdit = (e) => {
    e.preventDefault();
    const { item, entityType, title, amount, status, mode } = overrideModal;
    // Custom validation — failures are shown inline under their field.
    const nextErrors = {};
    if (entityType === 'expense' && !title.trim()) {
      nextErrors.title = 'Enter a title for this expense.';
    }
    if (parsePositiveAmount(amount) === null) {
      nextErrors.amount = 'Enter an amount greater than ₹0.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setOverrideErrors(nextErrors);
      return;
    }
    setOverrideErrors({});
    setSensitiveModal({
      isOpen: true,
      title: `Confirm Admin Override on ${entityType === 'payment' ? 'Payment' : 'Expense'}`,
      description: `Saving edits directly will update the ledger balances. This admin action requires reason and password.`,
      confirmText: 'Save Overrides',
      variant: 'primary',
      onConfirm: async ({ reason, password }) => {
        const endpoint = entityType === 'payment' ? `/admin/payments/${item.id}/override` : `/admin/expenses/${item.id}/override`;
        const payload = {
          action: 'edit',
          reason,
          password,
        };
        if (entityType === 'payment') {
          payload.amount = Math.round(parseFloat(amount) * 100);
          payload.status = status;
          payload.mode = mode;
        } else {
          payload.title = title;
          payload.totalAmount = Math.round(parseFloat(amount) * 100);
        }
        await api.post(endpoint, payload);
        addToast('Overrides saved successfully.', 'success');
        setOverrideModal((prev) => ({ ...prev, isOpen: false }));
        fetchData();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Sub Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
        <div className="inline-flex items-center gap-1 rounded-sm border border-line bg-surface-2 p-1 overflow-x-auto no-scrollbar max-w-full">
          <button
            type="button"
            onClick={() => {
              setSubTab('payments');
              setPage(1);
            }}
            className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'payments' ? '!bg-accent !text-accent-ink' : ''
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            All Payments
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('expenses');
              setPage(1);
            }}
            className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'expenses' ? '!bg-accent !text-accent-ink' : ''
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            All Expenses
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('pending');
              setPage(1);
            }}
            className={`rounded-sm px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              subTab === 'pending' ? '!bg-accent !text-accent-ink' : ''
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-warning" />
            Pending Alert Queue
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {subTab === 'payments' && (
            <Dropdown
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'accepted', label: 'Accepted' },
                { value: 'rejected', label: 'Rejected' },
              ]}
              ariaLabel="Filter payments by status"
              buttonClassName="is-inline is-compact"
            />
          )}

          <Dropdown
            value={isDeletedFilter}
            onChange={(v) => {
              setIsDeletedFilter(v);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'Active & Voided' },
              { value: 'false', label: 'Active Only' },
              { value: 'true', label: 'Voided Only' },
            ]}
            ariaLabel="Filter by voided state"
            buttonClassName="is-inline is-compact"
          />

          <Button variant="ghost" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {subTab === 'pending' && (
        <div className="p-3.5 rounded-sm border border-line bg-surface text-xs text-warning flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-warning" />
          <span>
            Listing pending member payment submissions exceeding the system alert threshold age. Admin can intervene or prompt host.
          </span>
        </div>
      )}

      {/* Table view */}
      <div className="rounded-sm border-2 border-line-strong bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-surface text-[10px] font-bold text-muted uppercase tracking-wider">
                <th className="py-3 px-4">Group</th>
                {subTab === 'expenses' ? (
                  <>
                    <th className="py-3 px-4">Expense Title</th>
                    <th className="py-3 px-4">Paid By</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-4">From / To</th>
                    <th className="py-3 px-4">Amount / Mode</th>
                    <th className="py-3 px-4">Status / Age</th>
                    <th className="py-3 px-4">Host</th>
                  </>
                )}
                <th className="py-3 px-4 text-right">Admin Overrides</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted">
                    Loading records...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted">
                    No records found matching filters.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-2 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-text">{row.groupName}</div>
                      <div className="text-[10px] text-muted font-mono">{new Date(row.createdAt).toLocaleDateString()}</div>
                    </td>

                    {subTab === 'expenses' ? (
                      <>
                        <td className="py-3 px-4">
                          <div className="font-bold text-text">{row.title}</div>
                          {row.description && <div className="text-[11px] text-muted truncate max-w-xs">{row.description}</div>}
                        </td>
                        <td className="py-3 px-4 text-text">{row.paidByName}</td>
                        <td className="py-3 px-4 font-mono font-bold text-text">
                          {formatINR(row.totalAmount)}
                        </td>
                        <td className="py-3 px-4">
                          {row.isDeleted ? (
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold border border-line bg-surface text-danger uppercase">
                              Voided
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold border border-line bg-surface text-success uppercase">
                              Active
                            </span>
                          )}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-3 px-4">
                          <div className="text-text font-medium">
                            {row.fromPersonName} <span className="text-muted">→</span> {row.toPersonName}
                          </div>
                          {row.reference && <div className="text-[10px] text-muted font-mono">Ref: {row.reference}</div>}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-text">{formatINR(row.amount)}</div>
                          <div className="text-[10px] text-muted uppercase">{row.mode}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase ${
                                row.status === 'accepted'
                                  ? 'border border-line bg-surface text-success'
                                  : row.status === 'pending'
                                  ? 'border border-line bg-surface text-warning'
                                  : 'border border-line bg-surface text-danger'
                              }`}
                            >
                              {row.isDeleted ? 'Voided' : row.status}
                            </span>
                            {row.ageDays !== undefined && (
                              <span className="text-[10px] text-muted font-mono">
                                ({row.ageDays}d old)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-muted text-xs">{row.hostName}</td>
                      </>
                    )}

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => handleAction(row, subTab === 'expenses' ? 'expense' : 'payment', 'edit')}
                        >
                          <Edit2 className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                        {row.isDeleted ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleAction(row, subTab === 'expenses' ? 'expense' : 'payment', 'restore')}
                            className="text-success"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Restore
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => handleAction(row, subTab === 'expenses' ? 'expense' : 'payment', 'void')}
                            className="text-danger"
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Void
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-line text-xs text-muted">
            <span>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Previous
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Override Modal */}
      {overrideModal.isOpen && (
        <Modal
          isOpen={overrideModal.isOpen}
          onClose={() => setOverrideModal((prev) => ({ ...prev, isOpen: false }))}
          title={`Edit ${overrideModal.entityType === 'payment' ? 'Payment' : 'Expense'} (Admin Override)`}
        >
          <form onSubmit={submitEdit} noValidate className="space-y-4">
            {overrideModal.entityType === 'expense' ? (
              <div>
                <label className="block text-xs font-bold text-text mb-1.5">
                  Title
                </label>
                <Input
                  value={overrideModal.title}
                  onChange={(e) => {
                    setOverrideModal((prev) => ({ ...prev, title: e.target.value }));
                    clearOverrideError('title');
                  }}
                  error={overrideErrors.title}
                  className=""
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-text mb-1.5">
                    Status
                  </label>
                  <Dropdown
                    value={overrideModal.status}
                    onChange={(v) => setOverrideModal((prev) => ({ ...prev, status: v }))}
                    options={[
                      { value: 'pending', label: 'Pending' },
                      { value: 'accepted', label: 'Accepted' },
                      { value: 'rejected', label: 'Rejected' },
                    ]}
                    ariaLabel="Payment status"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-text mb-1.5">
                    Payment Mode
                  </label>
                  <Dropdown
                    value={overrideModal.mode}
                    onChange={(v) => setOverrideModal((prev) => ({ ...prev, mode: v }))}
                    options={[
                      { value: 'online', label: 'Online / UPI' },
                      { value: 'cash', label: 'Cash' },
                    ]}
                    ariaLabel="Payment mode"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-text mb-1.5">
                Amount (₹ Rupees)
              </label>
              <Input
                type="number"
                value={overrideModal.amount}
                onChange={(e) => {
                  setOverrideModal((prev) => ({ ...prev, amount: e.target.value }));
                  clearOverrideError('amount');
                }}
                error={overrideErrors.amount}
                className=""
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <Button
                variant="ghost"
                type="button"
                onClick={() => setOverrideModal((prev) => ({ ...prev, isOpen: false }))}
              >
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Continue to Confirm
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Sensitive Confirmation Modal */}
      <SensitiveActionModal
        isOpen={sensitiveModal.isOpen}
        onClose={() => setSensitiveModal((prev) => ({ ...prev, isOpen: false }))}
        title={sensitiveModal.title}
        description={sensitiveModal.description}
        confirmText={sensitiveModal.confirmText}
        variant={sensitiveModal.variant}
        onConfirm={sensitiveModal.onConfirm}
      />
    </div>
  );
}
