import React from 'react';

/**
 * Calm Card (Lentic redesign): a quiet white surface with a soft
 * diffused shadow and NO hard border — the shadow does the work.
 * Softly rounded (20px). Interactive cards get a slightly deeper
 * shadow on hover — no lift, no rising tint layer, no tap scale.
 * The card is a still surface; the content does the talking.
 */
export function Card({
  children,
  className = '',
  hover = false,
  interactive = false, // Backward-compatible alias for hover
  elevation = 'none', // 'none' | 'low' | 'med'
  tint = 'neutral', // kept for call-site compatibility; unused visually
  layout = false,
  layoutId,
  style,
  ...props
}) {
  const isInteractive = hover || interactive;

  const elevationStyles = {
    none: 'shadow-low',
    low: 'shadow-low',
    med: 'shadow-med',
  };

  return (
    <div
      className={`bg-surface rounded-[20px] p-5 sm:p-6 ${elevationStyles[elevation] || elevationStyles.low} relative text-text transition-colors duration-200 ${
        isInteractive ? 'hover:shadow-med cursor-pointer' : ''
      } ${className}`}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={`space-y-1.5 pb-4 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '', ...props }) {
  return (
    <h3
      className={`text-base sm:text-lg font-medium text-text tracking-tight ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '', ...props }) {
  return (
    <p className={`text-xs sm:text-sm text-text-muted leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '', ...props }) {
  return (
    <div className={`${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '', ...props }) {
  return (
    <div
      className={`pt-4 mt-4 border-t border-border flex items-center justify-between gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
