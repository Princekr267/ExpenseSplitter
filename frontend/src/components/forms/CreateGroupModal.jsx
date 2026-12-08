import React, { useState } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function CreateGroupModal({ isOpen, onClose, onGroupCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [nameError, setNameError] = useState('');
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Give your group a name.');
      return;
    }
    setNameError('');

    try {
      setLoading(true);
      const res = await api.post('/groups', {
        name: name.trim(),
        description: description.trim(),
        date: new Date().toISOString(),
      });

      addToast('Group created successfully! 🎉', 'success');
      setName('');
      setDescription('');
      onClose();
      if (onGroupCreated) onGroupCreated(res.data.group);
    } catch (err) {
      addToast(err.message || 'Failed to create group', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Group">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Group Name *
          </label>
          <Input
            placeholder="e.g. Goa Trip, Flat 402 Expenses, Weekend Party"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError('');
            }}
            error={nameError}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Description (Optional)
          </label>
          <textarea
            rows="3"
            placeholder="What's this group for?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="neu-input neu-input-rect w-full px-3.5 py-2.5 text-text placeholder-text-muted text-base sm:text-sm resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="neu-btn neu-btn-ghost px-4 py-2 min-h-11 sm:min-h-[36px] text-xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="neu-btn neu-btn-primary px-5 py-2 min-h-11 sm:min-h-[36px] text-xs"
          >
            {loading ? 'Creating...' : 'Create Group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
