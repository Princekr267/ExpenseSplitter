import { eq, and, desc, ne } from 'drizzle-orm';
import { db } from '../config/db.js';
import { payments, people, groups, expenses, expenseSplits } from '../models/index.js';
import { ensureGroupNotSettled } from '../services/groupService.js';
import { recordAuditLog } from '../services/auditService.js';

export async function createPayment(req, res, next) {
  try {
    const { groupId } = req.params;
    const {
      fromPersonId,
      toPersonId,
      expenseId,
      amount,
      date,
      mode,
      description,
      reference,
    } = req.body;

    await ensureGroupNotSettled(groupId);

    const [group] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.id, groupId), eq(groups.isDeleted, false)));

    if (!group) {
      return res.status(404).json({
        success: false,
        error: { code: 'GROUP_NOT_FOUND', message: 'Group not found.' },
      });
    }

    const isHost = group.createdBy === req.user.id || req.user.role === 'admin';

    // If friend, verify membership and ensure friend is the sender
    if (!isHost) {
      const [linkedPerson] = await db
        .select({ id: people.id })
        .from(people)
        .where(
          and(
            eq(people.groupId, groupId),
            eq(people.linkedUserId, req.user.id),
            eq(people.isDeleted, false)
          )
        );

      if (!linkedPerson) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You are not a member of this group.',
          },
        });
      }

      if (fromPersonId !== linkedPerson.id) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED_SENDER',
            message: 'You can only submit payments where you are the sender.',
          },
        });
      }
    }

    if (fromPersonId === toPersonId) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PAYMENT_TARGET',
          message: 'Sender and receiver must be different members.',
        },
      });
    }

    // Verify both belong to group
    const [fromPerson] = await db
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(
        and(
          eq(people.id, fromPersonId),
          eq(people.groupId, groupId),
          eq(people.isDeleted, false)
        )
      );

    const [toPerson] = await db
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(
        and(
          eq(people.id, toPersonId),
          eq(people.groupId, groupId),
          eq(people.isDeleted, false)
        )
      );

    if (!fromPerson || !toPerson) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MEMBERS',
          message: 'Both sender and receiver must be active group members.',
        },
      });
    }

    // If the payment is linked to a specific bill, that bill must exist in
    // this group and the sender must have a share of it — otherwise the
    // link would be meaningless (or point at another group's bill).
    if (expenseId) {
      const [linkedExpense] = await db
        .select({ id: expenses.id })
        .from(expenses)
        .where(
          and(
            eq(expenses.id, expenseId),
            eq(expenses.groupId, groupId),
            eq(expenses.isDeleted, false)
          )
        );

      if (!linkedExpense) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_EXPENSE_LINK',
            message: 'The bill this payment links to was not found in this group.',
          },
        });
      }

      const [senderSplit] = await db
        .select({ id: expenseSplits.id })
        .from(expenseSplits)
        .where(
          and(
            eq(expenseSplits.expenseId, expenseId),
            eq(expenseSplits.personId, fromPersonId),
            eq(expenseSplits.groupId, groupId)
          )
        );

      if (!senderSplit) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_EXPENSE_LINK',
            message: 'The sender has no share of the bill this payment links to.',
          },
        });
      }
    }

    const paymentStatus = isHost ? 'accepted' : 'pending';
    const createdByType = isHost ? 'host' : 'friend';

    const result = await db.transaction(async (tx) => {
      // A payment against a cleared bill reopens it: real money arriving
      // means the bill is paid, not forgiven, so the cleared marker is
      // removed and the bill goes back to its amount-derived status.
      if (expenseId) {
        await tx
          .update(expenseSplits)
          .set({ isCleared: false, clearedReason: '', clearedAmount: null })
          .where(
            and(
              eq(expenseSplits.expenseId, expenseId),
              eq(expenseSplits.personId, fromPersonId),
              eq(expenseSplits.groupId, groupId),
              eq(expenseSplits.isCleared, true)
            )
          );
      }

      const [payment] = await tx
        .insert(payments)
        .values({
          groupId,
          fromPersonId,
          toPersonId,
          expenseId: expenseId || null,
          amount,
          date: date ? new Date(date) : new Date(),
          mode,
          description: description || '',
          reference: reference || '',
          status: paymentStatus,
          createdByType,
          createdBy: req.user.id,
          decidedBy: isHost ? req.user.id : null,
          decidedAt: isHost ? new Date() : null,
        })
        .returning();

      await recordAuditLog(
        {
          actor: req.user,
          action: isHost ? 'RECORD_PAYMENT' : 'SUBMIT_PAYMENT',
          entityType: 'Payment',
          entityId: payment.id,
          groupId,
          after: payment,
          ipAddress: req.ip,
        },
        tx
      );

      return payment;
    });

    res.status(201).json({
      success: true,
      message: isHost
        ? 'Payment recorded successfully.'
        : 'Payment submitted to host for approval.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export const createHostPayment = createPayment;

export async function getPayments(req, res, next) {
  try {
    const { groupId } = req.params;

    const paymentList = await db.query.payments.findMany({
      where: and(eq(payments.groupId, groupId), eq(payments.isDeleted, false)),
      orderBy: [desc(payments.date), desc(payments.createdAt)],
      with: {
        fromPerson: {
          columns: { id: true, name: true, isHost: true },
        },
        toPerson: {
          columns: { id: true, name: true, isHost: true },
        },
      },
    });

    if (req.isHost || req.viewerPerson?.canViewAllBills) {
      return res.json({
        success: true,
        data: paymentList,
      });
    }

    const myPersonId = req.viewerPerson?.id;
    const filteredPayments = paymentList.filter(
      (p) => p.fromPersonId === myPersonId || p.toPersonId === myPersonId
    );

    res.json({
      success: true,
      data: filteredPayments,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host gets all pending payments for a group.
 */
export async function getPendingPayments(req, res, next) {
  try {
    const { groupId } = req.params;

    const list = await db.query.payments.findMany({
      where: and(
        eq(payments.groupId, groupId),
        eq(payments.status, 'pending'),
        eq(payments.isDeleted, false)
      ),
      orderBy: [desc(payments.createdAt)],
      with: {
        fromPerson: { columns: { id: true, name: true, isHost: true } },
        toPerson: { columns: { id: true, name: true, isHost: true } },
      },
    });

    res.json({
      success: true,
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host accepts a pending payment submission.
 */
export async function acceptPayment(req, res, next) {
  try {
    const { groupId, paymentId } = req.params;

    await ensureGroupNotSettled(groupId);

    const [existing] = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.id, paymentId),
          eq(payments.groupId, groupId),
          eq(payments.isDeleted, false)
        )
      );

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' },
      });
    }

    if (existing.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PAYMENT_NOT_PENDING',
          message: `Cannot accept a payment that is already ${existing.status}.`,
        },
      });
    }

    // Accept + auto-resolve siblings in ONE transaction so an accept can
    // never half-apply: the accepted payment, the superseded siblings and
    // both audit entries commit together or not at all.
    const decidedAt = new Date();
    const SUPERSEDE_REASON = 'Another request for this bill was accepted.';

    const { updated, superseded } = await db.transaction(async (tx) => {
      const [accepted] = await tx
        .update(payments)
        .set({
          status: 'accepted',
          decidedBy: req.user.id,
          decidedAt,
          rejectReason: '',
        })
        .where(eq(payments.id, paymentId))
        .returning();

      // A member may send several requests for the same bill. Accepting one
      // settles that bill, so the SAME sender's other pending requests for
      // the SAME bill are closed automatically — the bill is settled once
      // and the member is never charged twice. Requests for other bills,
      // requests from other members, and unlinked payments are untouched.
      let supersededRows = [];
      if (existing.expenseId) {
        supersededRows = await tx
          .update(payments)
          .set({
            status: 'rejected',
            rejectReason: SUPERSEDE_REASON,
            decidedBy: req.user.id,
            decidedAt,
          })
          .where(
            and(
              eq(payments.groupId, groupId),
              eq(payments.fromPersonId, existing.fromPersonId),
              eq(payments.expenseId, existing.expenseId),
              eq(payments.status, 'pending'),
              ne(payments.id, paymentId),
              eq(payments.isDeleted, false)
            )
          )
          .returning();
      }

      await recordAuditLog(
        {
          actor: req.user,
          action: 'ACCEPT_PAYMENT',
          entityType: 'Payment',
          entityId: paymentId,
          groupId,
          before: existing,
          after: accepted,
          ipAddress: req.ip,
        },
        tx
      );

      if (supersededRows.length > 0) {
        await recordAuditLog(
          {
            actor: req.user,
            action: 'AUTO_REJECT_SUPERSEDED_REQUESTS',
            entityType: 'Payment',
            entityId: paymentId,
            groupId,
            reason: SUPERSEDE_REASON,
            before: { supersededPaymentIds: supersededRows.map((p) => p.id) },
            after: { supersededCount: supersededRows.length },
            ipAddress: req.ip,
          },
          tx
        );
      }

      return { updated: accepted, superseded: supersededRows };
    });

    res.json({
      success: true,
      message: 'Payment accepted and applied to balances! 🤝',
      data: updated,
      supersededCount: superseded.length,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host rejects a pending payment with a required reason.
 */
export async function rejectPayment(req, res, next) {
  try {
    const { groupId, paymentId } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'REJECTION_REASON_REQUIRED',
          message: 'A rejection reason is required so the friend knows why.',
        },
      });
    }

    await ensureGroupNotSettled(groupId);

    const [existing] = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.id, paymentId),
          eq(payments.groupId, groupId),
          eq(payments.isDeleted, false)
        )
      );

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' },
      });
    }

    if (existing.status !== 'pending') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PAYMENT_NOT_PENDING',
          message: `Cannot reject a payment that is already ${existing.status}.`,
        },
      });
    }

    const [updated] = await db
      .update(payments)
      .set({
        status: 'rejected',
        rejectReason: reason.trim(),
        decidedBy: req.user.id,
        decidedAt: new Date(),
      })
      .where(eq(payments.id, paymentId))
      .returning();

    await recordAuditLog({
      actor: req.user,
      action: 'REJECT_PAYMENT',
      entityType: 'Payment',
      entityId: paymentId,
      groupId,
      before: existing,
      after: updated,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Payment rejected. Friend can edit and resubmit.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host undoes (removes) an accepted payment. Bill status is derived from
 * accepted payment records, so removing the record puts the linked bill
 * back to Pending (or Half Paid if another part-payment remains). The
 * record is soft-deleted so the audit trail keeps the full history.
 * Only the group host can do this — "admin" here means the group host,
 * not the site-wide admin role.
 */
export async function undoPayment(req, res, next) {
  try {
    const { groupId, paymentId } = req.params;

    await ensureGroupNotSettled(groupId);

    const [existing] = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.id, paymentId),
          eq(payments.groupId, groupId),
          eq(payments.isDeleted, false)
        )
      );

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'PAYMENT_NOT_FOUND', message: 'Payment record not found.' },
      });
    }

    if (existing.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'PAYMENT_NOT_ACCEPTED',
          message:
            'Only an accepted payment can be undone. A payment that is still pending goes through Reject instead.',
        },
      });
    }

    const [updated] = await db
      .update(payments)
      .set({ isDeleted: true })
      .where(eq(payments.id, paymentId))
      .returning();

    await recordAuditLog({
      actor: req.user,
      action: 'UNDO_PAYMENT',
      entityType: 'Payment',
      entityId: paymentId,
      groupId,
      before: existing,
      after: updated,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Payment undone. The bill is back to pending.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
