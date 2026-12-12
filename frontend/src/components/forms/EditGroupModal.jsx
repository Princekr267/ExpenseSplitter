import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Calendar, FileText, Type } from 'lucide-react';
import { isValidDateString } from '../../utils/validation.js';

export default function EditGroupModal({ isOpen, onClose, group, onGroupUpdated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { addToast } = useToast();
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  useEffect(() => {
    if (group && isOpen) {
      setName(group.name || '');
      setDescription(group.description || '');
      setDate(group.date ? new Date(group.date).toISOString().slice(0, 10) : '');
    }
  }, [group, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Group name cannot be empty.';
    }
    if (date && !isValidDateString(date)) {
      nextErrors.date = 'That date is not valid.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    try {
      setLoading(true);
      const payload = {
        name: name.trim(),
        description: description.trim(),
      };
      if (date) {
        payload.date = new Date(date).toISOString();
      }

      const res = await api.patch(`/groups/${group.id}`, payload);

      if (res.success && res.data) {
        addToast('Group details updated! ✨', 'success');
        if (onGroupUpdated) {
          onGroupUpdated(res.data);
        }
        onClose();
      }
    } catch (err) {
      addToast(err.message || 'Failed to update group details', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Group Details">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            <Type className="w-3.5 h-3.5 text-primary" />
            Group Name *
          </label>
          <Input
            maxLength={100}
            placeholder="e.g. Goa Trip 2026, Flat 402 Expenses"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError('name');
            }}
            error={errors.name}
          />
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-info" />
            Trip / Event Date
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

        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            <FileText className="w-3.5 h-3.5 text-warning" />
            Description / Notes (Optional)
          </label>
          <textarea
            rows="3"
            maxLength={500}
            placeholder="Add trip notes, itinerary, or details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="neu-input neu-input-rect w-full px-3.5 py-2.5 text-text placeholder-text-muted text-base sm:text-sm resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="neu-btn neu-btn-ghost px-4 py-2 min-h-11 sm:min-h-[36px] text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="neu-btn neu-btn-primary px-5 py-2 min-h-11 sm:min-h-[36px] text-xs cursor-pointer"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
