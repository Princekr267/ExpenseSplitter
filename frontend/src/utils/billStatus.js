/**
 * Bill status pill helpers for the Bills table.
 * "Cleared" is a host-set status for a bill settled without a payment
 * (adjusted against an earlier payment, or forgiven). It gets its own
 * violet pill so it is never confused with green "Paid" — no money moved.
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
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20';
    case 'half':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20';
    case 'cleared':
      return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30 hover:bg-violet-500/20';
    default:
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20';
  }
}
