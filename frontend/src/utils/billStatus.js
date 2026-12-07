/**
 * Bill status pill helpers for the Bills table.
 * "Cleared" is a host-set status for a bill settled without a payment
 * (adjusted against an earlier payment, or forgiven). It gets its own
 * muted slate-blue pill so it is never confused with sage "Paid" —
 * no money moved. All pills use the muted water-palette tokens.
 */

export function getBillStatusKey(status) {
  if (status === 'Paid') return 'paid';
  if (status === 'Half Paid') return 'half';
  if (status === 'Cleared') return 'cleared';
  return 'pending';
}

export function getBillStatusPillClass(statusKey) {
  switch (statusKey) {
    case 'paid':
      return 'bg-success/[0.07] text-success border-success/20 hover:bg-success/[0.12]';
    case 'half':
      return 'bg-warning/[0.07] text-warning border-warning/20 hover:bg-warning/[0.12]';
    case 'cleared':
      return 'bg-info/[0.07] text-info border-info/20 hover:bg-info/[0.12]';
    default:
      return 'bg-danger/[0.07] text-danger border-danger/20 hover:bg-danger/[0.12]';
  }
}
