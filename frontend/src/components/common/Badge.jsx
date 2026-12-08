import React from 'react';
import { Clock, Check, X, Shield, Lock, AlertCircle } from 'lucide-react';

/**
 * Accessible Badge component with explicit semantic states and indicators.
 * Supported variants: 'pending' | 'accepted' | 'rejected' | 'settled' | 'active' | 'default' | 'brand' | 'danger' | 'warning' | 'info'
 */
export default function Badge({
  children,
  variant = 'default',
  size = 'sm',
  showIcon = false,
  className = '',
}) {
  const styles = {
    default:
      'neu-inset-sm text-text-muted',
    brand:
      'neu-inset-sm text-primary',
    active:
      'neu-inset-sm text-success',
    accepted:
      'neu-inset-sm text-success',
    settled:
      'neu-inset-sm text-text-muted',
    pending:
      'neu-inset-sm text-warning',
    warning:
      'neu-inset-sm text-warning',
    rejected:
      'neu-inset-sm text-danger',
    danger:
      'neu-inset-sm text-danger',
    info:
      'neu-inset-sm text-info',
  };

  const sizes = {
    xs: 'text-[10px] px-2 py-0.5 gap-1',
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 font-semibold gap-1.5',
  };

  const defaultIcon = () => {
    switch (variant) {
      case 'pending':
        return <Clock className="w-3 h-3 text-warning shrink-0" />;
      case 'accepted':
        return <Check className="w-3 h-3 text-success shrink-0" />;
      case 'rejected':
        return <X className="w-3 h-3 text-danger shrink-0" />;
      case 'settled':
        return <Check className="w-3 h-3 text-text-muted shrink-0" />;
      case 'active':
        return <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0 animate-pulse" />;
      default:
        return null;
    }
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full neu-inset-sm transition-colors ${
        styles[variant] || styles.default
      } ${sizes[size] || sizes.sm} ${className}`}
    >
      {showIcon && defaultIcon()}
      <span>{children}</span>
    </span>
  );
}
