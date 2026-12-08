/**
 * Bill status pill helpers for the Bills table.
 * "Cleared" is a host-set status for a bill settled without a payment
 * (adjusted against an earlier payment, or forgiven). It gets its own
 * muted slate-blue pill so it is never confused with sage "Paid" —
 * no money moved.
 *
 * Pills are the neumorphic `.status` inset wells (no borders, no
 * tinted fills): inset = state/display, raised = actionable. The
 * colour lives in the `.status.<key>` CSS rules, so "Cleared" renders
 * as info slate blue, distinct from sage "Paid".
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
      return 'status paid';
    case 'half':
      return 'status half-paid';
    case 'cleared':
      return 'status settled';
    default:
      return 'status pending';
  }
}
