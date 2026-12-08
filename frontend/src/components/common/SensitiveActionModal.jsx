import React, { useState } from 'react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import FieldError from './FieldError.jsx';
import { m } from 'motion/react';
import { Lock, AlertTriangle } from 'lucide-react';

export default function SensitiveActionModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm Action',
  confirmVariant = 'danger',
  children,
}) {
  const [reason, setReason] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // Custom inline errors (the form is `noValidate`: the browser never
  // shows its own bubbles). `error` above stays for server failures.
  const [errors, setErrors] = useState({});
  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {};
    if (!reason || reason.trim().length < 3 || reason.trim().length > 500) {
      nextErrors.reason = 'A reason between 3 and 500 characters is required for auditing.';
    }
    if (!currentPassword) {
      nextErrors.password = 'Your administrator password confirmation is required.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      await onConfirm({ reason: reason.trim(), currentPassword, password: currentPassword });
      handleClose();
    } catch (err) {
      setError(err.message || 'Action failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setCurrentPassword('');
    setError('');
    setErrors({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="md">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {description && (
          <div className="neu-inset-sm rounded-[20px] p-3.5 text-xs text-warning flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">{description}</div>
          </div>
        )}

        {children}

        <div>
          <label className="block text-xs font-semibold text-text mb-1">
            Reason for Action <span className="text-danger">*</span>
          </label>
          <m.div
            animate={errors.reason ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
          >
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                clearError('reason');
              }}
              rows={2}
              maxLength={500}
              placeholder="Explain why this action is being taken (logged in immutable audit logs)..."
              aria-invalid={errors.reason ? true : undefined}
              aria-describedby={errors.reason ? 'sensitive-reason-error' : undefined}
              className={`neu-input neu-input-rect w-full px-3 py-2 text-base sm:text-xs text-text placeholder-text-muted ${
                errors.reason ? 'neu-input-error' : ''
              }`}
            />
          </m.div>
          <FieldError id="sensitive-reason-error">{errors.reason}</FieldError>
          <div className="flex justify-between items-center text-[10px] text-text-muted mt-0.5">
            <span>Min 3, Max 500 characters</span>
            <span>{reason.length}/500</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-text mb-1">
            Admin Password Confirmation <span className="text-danger">*</span>
          </label>
          <m.div
            animate={errors.password ? { x: [0, -6, 6, -4, 4, -2, 2, 0] } : { x: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="relative"
          >
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                clearError('password');
              }}
              placeholder="Enter your admin password to sign this action"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'sensitive-password-error' : undefined}
              className={`neu-input w-full pl-8 pr-3 py-2 text-base sm:text-xs text-text placeholder-text-muted ${
                errors.password ? 'neu-input-error' : ''
              }`}
            />
            <Lock className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          </m.div>
          <FieldError id="sensitive-password-error">{errors.password}</FieldError>
        </div>

        {error && (
          <div className="neu-inset-sm rounded-[16px] p-2.5 text-xs text-danger">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <Button type="button" variant="ghost" size="sm" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={confirmVariant}
            size="sm"
            loading={submitting}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
