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
      'bg-surface-raised text-text-muted border-border',
    brand:
      'bg-primary/[0.07] text-primary border-primary/20',
    active:
      'bg-success/[0.07] text-success border-success/25',
    accepted:
      'bg-success/[0.07] text-success border-success/25',
    settled:
      'bg-surface-raised text-text-muted border-border',
    pending:
      'bg-warning/[0.07] text-warning border-warning/25',
    warning:
      'bg-warning/[0.07] text-warning border-warning/25',
    rejected:
      'bg-danger/[0.07] text-danger border-danger/25',
    danger:
      'bg-danger/[0.07] text-danger border-danger/25',
    info:
      'bg-info/[0.07] text-info border-info/25',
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
      className={`inline-flex items-center font-semibold rounded-full border transition-colors ${
        styles[variant] || styles.default
      } ${sizes[size] || sizes.sm} ${className}`}
    >
      {showIcon && defaultIcon()}
      <span>{children}</span>
    </span>
  );
}
