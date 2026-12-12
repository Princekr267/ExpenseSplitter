import React, { useState } from 'react';
import Modal from '../common/Modal.jsx';
import Input from '../common/Input.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function AddPersonModal({ isOpen, onClose, groupId, onPersonAdded }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [nameError, setNameError] = useState('');
  const { addToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Enter a name for this person.');
      return;
    }
    setNameError('');

    try {
      setLoading(true);
      const res = await api.post(`/groups/${groupId}/people`, {
        name: name.trim(),
        phone: phone.trim(),
        note: note.trim(),
      });

      addToast(`${res.data.name} added to the group!`, 'success');
      setName('');
      setPhone('');
      setNote('');
      onClose();
      if (onPersonAdded) onPersonAdded(res.data);
    } catch (err) {
      addToast(err.message || 'Failed to add person', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Friend to Group">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Full Name *
          </label>
          <Input
            placeholder="e.g. Rahul Sharma"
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
            Phone Number (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. +91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="neu-input w-full px-3.5 py-2.5 text-text placeholder-text-muted text-base sm:text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Private Note (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. College friend, Roommate"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="neu-input w-full px-3.5 py-2.5 text-text placeholder-text-muted text-base sm:text-sm"
          />
        </div>

        <p className="text-[11px] text-text-muted">
          💡 No account or phone verification required. You can share a private view link with them anytime.
        </p>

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
            {loading ? 'Adding...' : 'Add Person'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
