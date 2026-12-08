import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Calendar } from 'lucide-react';
import { isValidDateString } from '../../utils/validation.js';

export default function EditExpenseDateModal({
  isOpen,
  onClose,
  groupId,
  expense,
  onExpenseUpdated,
}) {
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [dateError, setDateError] = useState('');
  const { addToast } = useToast();

  useEffect(() => {
    if (isOpen && expense?.date) {
      const parsedDate = new Date(expense.date);
      setDate(Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString().slice(0, 10));
    }
  }, [expense, isOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!expense) return;
    if (!date) {
      setDateError('Choose a date for this expense.');
      return;
    }
    if (!isValidDateString(date)) {
      setDateError('That date is not valid.');
      return;
    }
    setDateError('');

    try {
      setLoading(true);
      const res = await api.patch(`/groups/${groupId}/expenses/${expense.id}`, {
        date: new Date(`${date}T00:00:00.000Z`).toISOString(),
      });

      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to update expense date.');
      }

      onExpenseUpdated?.(res.data);
      addToast('Expense date updated.', 'success');
      onClose();
    } catch (error) {
      addToast(error.message || 'Failed to update expense date.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Expense Date">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="expense-date"
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-info" />
            Bill date
          </label>
          <Input
            id="expense-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              if (dateError) setDateError('');
            }}
            error={dateError}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={loading} disabled={!date}>
            Save Date
          </Button>
        </div>
      </form>
    </Modal>
  );
}
