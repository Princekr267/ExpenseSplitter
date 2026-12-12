import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Copy,
  Check,
  ChevronDown,
  FileText,
  AlignLeft,
  Link2,
  Share2,
  RefreshCw,
  ExternalLink,
  UserPlus,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { formatINR } from '../../utils/currency.js';
import { formatDate } from '../../utils/date.js';
import api from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { springs, durations } from '../../motion/tokens.js';

// Menu dimensions (w-56) and layout constants for portal positioning.
const MENU_WIDTH = 224;
const MENU_HEIGHT_ESTIMATE = 360;
const MENU_GAP = 6;
const VIEWPORT_MARGIN = 8;

export default function PersonCopyDropdown({ group, person, isHost = false, onDeleted }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loadingStatement, setLoadingStatement] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [generatingInvite, setGeneratingInvite] = useState(false);
  const [deletingPerson, setDeletingPerson] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  // Fixed viewport position of the portaled menu, measured from the trigger.
  const [menuPos, setMenuPos] = useState(null);
  // Last applied position, so the re-measure loop below only triggers a
  // re-render when the menu actually moved (>= 1px).
  const lastPosRef = useRef(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const copyTimeoutRef = useRef(null);
  const { addToast } = useToast();

  const markCopied = () => {
    setJustCopied(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setJustCopied(false), 2000);
  };

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  // Measure the trigger button and place the menu fixed in the viewport:
  // right-aligned to the button's right edge, below it when there is room,
  // flipped above it when there is not, and clamped inside the viewport.
  // The height used is the REAL menu height once mounted — the old code
  // always used a fixed 360px estimate, which is nearly double the real
  // ~180px menu for a host's own card, so it flipped above (and clamped
  // to the top of the screen) whenever the trigger sat in the lower half
  // of a laptop viewport. The estimate only covers the very first paint
  // before the menu exists in the DOM; the layout effect below refines
  // it with the measured height before anything is painted.
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return false;
    const rect = trigger.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight || MENU_HEIGHT_ESTIMATE;

    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - VIEWPORT_MARGIN)
    );

    const belowTop = rect.bottom + MENU_GAP;
    const fitsBelow = belowTop + menuHeight <= window.innerHeight - VIEWPORT_MARGIN;
    let top;
    if (fitsBelow) {
      top = belowTop;
    } else {
      const aboveTop = rect.top - MENU_GAP - menuHeight;
      // Flip above only when the whole menu fits there. Otherwise keep
      // it below the trigger but clamped inside the viewport — never pin
      // it to the top of the screen, far away from the button that
      // opened it.
      top =
        aboveTop >= VIEWPORT_MARGIN
          ? aboveTop
          : Math.max(VIEWPORT_MARGIN, window.innerHeight - VIEWPORT_MARGIN - menuHeight);
    }

    const prev = lastPosRef.current;
    if (!prev || Math.abs(prev.top - top) >= 1 || Math.abs(prev.left - left) >= 1) {
      lastPosRef.current = { top, left };
      setMenuPos({ top, left });
    }
    return true;
  }, []);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    // First paint is positioned from the trigger (estimate height); the
    // layout effect below refines it with the real menu height before
    // anything reaches the screen.
    updatePosition();
    setIsOpen(true);
  };

  // While the menu is open, keep it glued to the trigger. The scroll
  // and resize listeners cover window moves, but the position was
  // previously measured only once in the click handler — any movement
  // of the trigger after that (layout settling once data loads,
  // entrance animations, content above resizing) moved the button
  // without firing a scroll event, leaving the menu stranded at the
  // stale position. So the position is re-measured in a layout effect
  // on open (before first paint) and then every animation frame while
  // open; the >= 1px guard in updatePosition means the loop only
  // re-renders when the menu actually moved.
  useLayoutEffect(() => {
    if (!isOpen) {
      lastPosRef.current = null;
      return;
    }
    updatePosition();
    let raf = 0;
    let stopped = false;
    const tick = () => {
      if (stopped) return;
      updatePosition();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [isOpen, updatePosition]);

  // While the menu is open: keep it glued to the trigger on scroll/resize,
  // close it on outside click (outside BOTH the trigger and the portaled
  // menu) and on Escape.
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event) {
      const target = event.target;
      const insideTrigger = triggerRef.current?.contains(target);
      const insideMenu = menuRef.current?.contains(target);
      if (!insideTrigger && !insideMenu) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsOpen(false);
    }

    // Capture phase so scrolls inside nested containers (e.g. the bills
    // table's horizontal scroller) also reposition the menu.
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('scroll', updatePosition, { capture: true });
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, updatePosition]);

  // 1. Generate Short Text
  const getShortText = () => {
    const owes = person.remainingToPay > 0;
    const isOwed = person.groupOwesYou > 0;

    const balanceLine = owes
      ? `• To pay: ${formatINR(person.remainingToPay)} to host`
      : isOwed
      ? `• To receive: ${formatINR(person.groupOwesYou)} from host`
      : `• All clear (₹0.00)`;

    const hostUpi = group?.hostUpi;
    const upiLine = hostUpi ? `\n• Pay to UPI: ${hostUpi}` : '';

    return `Expense Splitter • ${group.name}
Statement for ${person.name}:
• Total Share: ${formatINR(person.shareSplitsTotal)}
• Paid / Repaid: ${formatINR(person.acceptedSentPaymentsTotal)}
${balanceLine}${upiLine}`;
  };

  const handleCopyShort = async () => {
    try {
      const text = getShortText();
      await navigator.clipboard.writeText(text);
      markCopied();
      addToast('Copied short statement to clipboard! 📋', 'success');
      setIsOpen(false);
    } catch (err) {
      addToast('Failed to copy to clipboard', 'error');
    }
  };

  // 2. Generate Detailed Itemized Text (WhatsApp Ready)
  const handleCopyDetailed = async () => {
    try {
      setLoadingStatement(true);
      const res = await api.get(`/groups/${group.id}/people/${person.id}/statement`);
      if (!res.success) throw new Error('Could not fetch statement');

      const data = res.data;
      const expLines =
        data.expenses.length > 0
          ? data.expenses
              .map(
                (e) =>
                  `• ${formatDate(e.date)}: ${e.title} — *${formatINR(e.personShare)}* (Paid by ${e.paidBy})`
              )
              .join('\n')
          : '• No expenses recorded';

      const payLines =
        data.payments.length > 0
          ? data.payments
              .map(
                (p) =>
                  `• ${formatDate(p.date)}: *${formatINR(p.amount)}* (${p.mode.toUpperCase()}) — ${p.status.toUpperCase()}`
              )
              .join('\n')
          : '• No payments recorded';

      const owes = data.summary.remainingToPay > 0;
      const isOwed = data.summary.groupOwesYou > 0;
      const balanceStr = owes
        ? `*To Pay:* *${formatINR(data.summary.remainingToPay)}*`
        : isOwed
        ? `*To Receive:* *${formatINR(data.summary.groupOwedYou || data.summary.groupOwesYou)}*`
        : `*Status:* *All Clear (₹0.00)*`;

      const upiStr = data.hostUpi ? `\nPay to UPI: ${data.hostUpi}` : '';

      const detailedText = `*Expense Splitter: ${group.name}* 💸
Statement for: *${person.name}*
━━━━━━━━━━━━━━━━━━━
*EXPENSES:*
${expLines}

*PAYMENTS:*
${payLines}

━━━━━━━━━━━━━━━━━━━
*Total Share:* ${formatINR(data.summary.shareSplitsTotal)}
*Total Repaid:* ${formatINR(data.summary.acceptedSentTotal)}
${balanceStr}${upiStr}`;

      await navigator.clipboard.writeText(detailedText);
      markCopied();
      addToast('Copied detailed WhatsApp statement! 📑', 'success');
      setIsOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to copy detailed statement', 'error');
    } finally {
      setLoadingStatement(false);
    }
  };

  // 3. Generate or Copy Share View Link
  const handleShareLink = async () => {
    try {
      setGeneratingLink(true);
      const res = await api.post(`/groups/${group.id}/people/${person.id}/share-link`);
      if (res.success && res.data?.viewUrl) {
        await navigator.clipboard.writeText(res.data.viewUrl);
        markCopied();
        addToast('Private statement link generated & copied! 🔗', 'success');
        setIsOpen(false);
      }
    } catch (err) {
      addToast(err.message || 'Failed to generate share link', 'error');
    } finally {
      setGeneratingLink(false);
    }
  };

  // 4. Generate or Copy Level 2 Claim Invite Link
  const handleInviteLink = async () => {
    try {
      setGeneratingInvite(true);
      const res = await api.post(`/groups/${group.id}/people/${person.id}/invite`);
      if (res.success && res.data?.inviteUrl) {
        await navigator.clipboard.writeText(res.data.inviteUrl);
        markCopied();
        addToast(`Invite link copied for ${person.name}! Valid for 7 days. ✉️`, 'success');
        setIsOpen(false);
      }
    } catch (err) {
      addToast(err.message || 'Failed to generate invite link', 'error');
    } finally {
      setGeneratingInvite(false);
    }
  };

  // 5. Direct Share to WhatsApp
  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(getShortText());
    let cleanPhone = (person.phone || '').replace(/[^0-9]/g, '');

    // Format Indian numbers if 10 digits without country code
    if (cleanPhone.length === 10) {
      cleanPhone = `91${cleanPhone}`;
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setIsOpen(false);
  };

  const handleDeletePerson = async () => {
    if (!window.confirm(`Are you sure you want to remove ${person.name} from this group?`)) {
      return;
    }
    try {
      setDeletingPerson(true);
      const res = await api.delete(`/groups/${group.id}/people/${person.id}`);
      if (res.success) {
        addToast(`${person.name} removed from group`, 'success');
        setIsOpen(false);
        onDeleted?.();
      }
    } catch (err) {
      const isHistory =
        err.code === 'PERSON_HAS_HISTORY' ||
        err.response?.data?.error?.code === 'PERSON_HAS_HISTORY';
      const msg = isHistory
        ? `Cannot remove ${person.name}: they have recorded expenses or payments. Delete or reassign their expenses and payments first.`
        : (err.message || 'Failed to remove member');
      addToast(msg, 'error');
    } finally {
      setDeletingPerson(false);
    }
  };

  // The menu is portaled to document.body with fixed positioning so it is
  // never clipped by the person card, the .bills-panel (overflow: clip)
  // or the bills table's horizontal scroller. It sits above the sticky
  // person tabs (z-30) at z-50.
  const menu = (
    <AnimatePresence>
      {isOpen && menuPos && (
        <m.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.95, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{
            opacity: 0,
            scale: 0.96,
            y: -4,
            transition: { duration: durations.fast },
          }}
          transition={springs.snappy}
          style={{ borderRadius: 20, position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 50 }}
          className="neu-raised-lg w-56 max-h-[calc(100dvh-16px)] overflow-y-auto py-1.5 px-1.5 text-xs space-y-0.5 transition-colors"
        >
          <m.button
            whileTap={{ scale: 0.98 }}
            onClick={handleCopyShort}
            className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-text rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow cursor-pointer"
          >
            <AlignLeft className="w-4 h-4 text-success shrink-0" />
            <div>
              <span className="font-semibold block">Copy Short</span>
              <span className="text-[10px] text-text-muted block">Total, paid & remaining</span>
            </div>
          </m.button>

          <m.button
            whileTap={{ scale: 0.98 }}
            onClick={handleCopyDetailed}
            disabled={loadingStatement}
            className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-text rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-info shrink-0" />
            <div>
              <span className="font-semibold block">
                {loadingStatement ? 'Loading...' : 'Copy Detailed (WhatsApp)'}
              </span>
              <span className="text-[10px] text-text-muted block">Itemized expenses & dates</span>
            </div>
          </m.button>

          {isHost && !person.isHost && (
            <>
              <m.button
                whileTap={{ scale: 0.98 }}
                onClick={handleShareLink}
                disabled={generatingLink}
                className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-text rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow disabled:opacity-50 cursor-pointer"
              >
                <Link2 className="w-4 h-4 text-info shrink-0" />
                <div>
                  <span className="font-semibold block">
                    {generatingLink
                      ? 'Generating...'
                      : person.shareEnabled
                      ? 'Regenerate View Link'
                      : 'Generate View Link'}
                  </span>
                  <span className="text-[10px] text-text-muted block">
                    {person.shareEnabled ? 'Replaces old link' : 'Private read-only link'}
                  </span>
                </div>
              </m.button>

              {person.linkedUserId ? (
                <div className="neu-inset-sm px-3 py-3 sm:py-2 flex items-center gap-2.5 text-success rounded-[16px] mx-1">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <div>
                    <span className="font-bold block">Account Linked</span>
                    <span className="text-[10px] text-success/80 block">
                      Claimed by Expense Splitter user
                    </span>
                  </div>
                </div>
              ) : (
                <m.button
                  whileTap={{ scale: 0.98 }}
                  onClick={handleInviteLink}
                  disabled={generatingInvite}
                  className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-text rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow disabled:opacity-50 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-warning shrink-0" />
                  <div>
                    <span className="font-semibold block">
                      {generatingInvite ? 'Generating...' : 'Invite to Claim Account'}
                    </span>
                    <span className="text-[10px] text-text-muted block">
                      Single-use invite link (7 days)
                    </span>
                  </div>
                </m.button>
              )}
            </>
          )}

          <div className="h-px bg-border my-1" />

          <m.button
            whileTap={{ scale: 0.98 }}
            onClick={handleShareWhatsApp}
            className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-success rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow font-semibold cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share on WhatsApp</span>
          </m.button>

          {isHost && !person.isHost && (
            <>
              <div className="h-px bg-border my-1" />
              <m.button
                whileTap={{ scale: 0.98 }}
                onClick={handleDeletePerson}
                disabled={deletingPerson}
                className="w-full text-left px-3 py-3 sm:py-2 flex items-center gap-2.5 text-danger rounded-[16px] hover:shadow-neu-sm active:shadow-neu-inset-sm transition-shadow font-semibold cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{deletingPerson ? 'Removing...' : 'Remove Member'}</span>
              </m.button>
            </>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative inline-block text-left">
      {/* Trigger Button */}
      <m.button
        type="button"
        ref={triggerRef}
        whileTap={{ scale: 0.98 }}
        transition={springs.snappy}
        onClick={handleToggle}
        className="neu-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-11 sm:min-h-[36px] text-xs"
        title="Share & Copy Statement"
      >
        <AnimatePresence mode="wait" initial={false}>
          {justCopied ? (
            <m.span
              key="copied-check"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={springs.snappy}
              className="flex items-center text-success"
            >
              <Check className="w-3.5 h-3.5" />
            </m.span>
          ) : (
            <m.span
              key="copy-icon"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={springs.snappy}
              className="flex items-center"
            >
              <Copy className="w-3.5 h-3.5 text-text-muted" />
            </m.span>
          )}
        </AnimatePresence>
        <span className={justCopied ? 'text-success font-bold' : ''}>
          {justCopied ? 'Copied!' : 'Share'}
        </span>
        <m.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={springs.snappy}
          className="inline-flex items-center text-text-muted"
        >
          <ChevronDown className="w-3 h-3 ml-0.5" />
        </m.span>
      </m.button>

      {/* Floating Menu (portaled to document.body so no ancestor's
          overflow can clip it) */}
      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}
