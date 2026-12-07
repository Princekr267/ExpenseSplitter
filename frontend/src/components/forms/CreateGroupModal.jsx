import React, { useState, useRef } from 'react';
import Modal from '../common/Modal.jsx';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { emitShardBurst } from '../effects/ParticleCanvas.jsx';

const SHARD_COLORS = ['#08b98d', '#20d6a8', '#34d399'];

export default function CreateGroupModal({ isOpen, onClose, onGroupCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  // Last pointer position on the save button, so the success shard burst
  // fires exactly where the user tapped/clicked.
  const saveButtonPos = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setLoading(true);
      const res = await api.post('/groups', {
        name: name.trim(),
        description: description.trim(),
        date: new Date().toISOString(),
      });

      addToast('Group created successfully! 🎉', 'success');
      if (saveButtonPos.current) {
        emitShardBurst(saveButtonPos.current.x, saveButtonPos.current.y, {
          colors: SHARD_COLORS,
        });
      }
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
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">
            Group Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Goa Trip, Flat 402 Expenses, Weekend Party"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-raised border border-border text-text placeholder-text-muted text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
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
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-raised border border-border text-text placeholder-text-muted text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            data-no-pointer-burst
            onClick={(e) => {
              saveButtonPos.current = { x: e.clientX, y: e.clientY };
            }}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-brand-500 text-slate-950 hover:bg-brand-400 transition shadow-lg shadow-brand-500/20 disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
