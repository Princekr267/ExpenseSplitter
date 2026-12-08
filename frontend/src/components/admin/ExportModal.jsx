import React, { useState } from 'react';
import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import Input from '../common/Input.jsx';
import { Download, AlertCircle, Shield, FileSpreadsheet } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import api from '../../api/client.js';

export default function ExportModal({ isOpen, onClose, defaultEntity = 'users' }) {
  const [entity, setEntity] = useState(defaultEntity);
  const [reason, setReason] = useState('Compliance & Audit Export');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Custom inline errors (the form is `noValidate`: the browser never
  // shows its own bubbles). `error` above stays for server failures.
  const [errors, setErrors] = useState({});
  const { addToast } = useToast();
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleExport = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!reason || reason.trim().length < 3) {
      nextErrors.reason = 'Reason must be at least 3 characters.';
    }
    if (!password) {
      nextErrors.password = 'Admin password is required to export data.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    setLoading(true);
    setError('');

    try {
      const response = await api.post(
        `/admin/export/${entity}`,
        { password, reason: reason.trim() },
        { responseType: 'blob' }
      );

      // Trigger browser file download
      const rawData = response.data || response;
      const blob = new Blob([rawData], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `expensesplitter_${entity}_export_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      addToast(`${entity.toUpperCase()} data exported successfully.`, 'success');
      setPassword('');
      onClose();
    } catch (err) {
      console.error('Export error', err);
      // If error response is blob, parse JSON
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          setError(parsed.error?.message || 'Failed to export data.');
        } catch {
          setError('Failed to export data. Please check your admin password.');
        }
      } else {
        setError(err.message || err.response?.data?.error?.message || 'Failed to export data.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Export System Data to CSV">
      <form onSubmit={handleExport} noValidate className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl neu-raised-sm text-warning text-xs">
          <Shield className="w-5 h-5 flex-shrink-0 text-warning" />
          <span>
            Sensitive admin action. Exporting raw data is audited and requires confirmation with your admin password.
          </span>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl neu-raised-sm text-danger text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-danger" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
            Select Dataset
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'users', label: 'Users Directory' },
              { id: 'groups', label: 'Groups Ledger' },
              { id: 'payments', label: 'Payments History' },
              { id: 'expenses', label: 'Expenses Records' },
              { id: 'audit', label: 'Audit Trail' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setEntity(item.id)}
                className={`neu-chip flex items-center gap-2 p-2.5 min-h-11 sm:min-h-[36px] text-xs font-semibold ${
                  entity === item.id
                    ? 'is-active'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-primary" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
            Audit Reason
          </label>
          <Input
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              clearError('reason');
            }}
            error={errors.reason}
            placeholder="e.g. Monthly financial review, backup"
            className="neu-input-rect"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
            Your Admin Password
          </label>
          <Input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError('password');
            }}
            error={errors.password}
            placeholder="Enter password to authenticate"
            className="neu-input-rect"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            <Download className="w-4 h-4 mr-1.5" />
            Download CSV
          </Button>
        </div>
      </form>
    </Modal>
  );
}
