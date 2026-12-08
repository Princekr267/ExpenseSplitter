import React from 'react';
import { Clock, Check, X, Shield, Lock, AlertCircle } from 'lucide-react';

/**
 * Editorial-brutalist Badge: a hard-bordered square pill (2px ink
 * border, flat surface) with a small mono uppercase label; the
 * variant colours only the text (and icon), never the fill.
 * Supported variants: 'pending' | 'accepted' | 'rejected' | 'settled'
 * | 'active' | 'default' | 'neutral' | 'brand' | 'danger' | 'warning' | 'info'.
 * 'neutral' has no style of its own and falls back to 'default'.
 */
export default function Badge({
  children,
  variant = 'default',
  size = 'sm',
  showIcon = false,
  className = '',
}) {
  const styles = {
    default: 'text-muted',
    brand: 'text-accent',
    active: 'text-success',
    accepted: 'text-success',
    settled: 'text-muted',
    pending: 'text-warning',
    warning: 'text-warning',
    rejected: 'text-danger',
    danger: 'text-danger',
    info: 'text-info',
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
        return <Check className="w-3 h-3 text-muted shrink-0" />;
      case 'active':
        return <span className="w-1.5 h-1.5 rounded-sm bg-success shrink-0 animate-pulse" />;
      default:
        return null;
    }
  };

  return (
    <span
      className={`inline-flex items-center font-mono uppercase tracking-wide rounded-sm border border-line-strong bg-surface transition-colors ${
        styles[variant] || styles.default
      } ${sizes[size] || sizes.sm} ${className}`}
    >
      {showIcon && defaultIcon()}
      <span>{children}</span>
    </span>
  );
}
