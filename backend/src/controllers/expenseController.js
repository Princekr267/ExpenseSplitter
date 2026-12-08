import { eq, and, inArray, desc, sql } from 'drizzle-orm';
import { db } from '../config/db.js';
import { expenses, expenseSplits, people, payments } from '../models/index.js';
import { ensureGroupNotSettled } from '../services/groupService.js';
import { processSplits } from '../services/splitService.js';
import { recordAuditLog } from '../services/auditService.js';

// Accepted payments this person has already linked to this bill. The
// cleared amount is only the remainder: split amount minus linked
// payments. Unlinked payments stay in the person's FIFO pool and are
// untouched by clearing.
async function getLinkedAcceptedTotal(tx, expenseId, personId) {
  const [row] = await tx
    .select({
      total: sql`COALESCE(SUM(${payments.amount}), 0)::text`.mapWith(Number),
    })
    .from(payments)
    .where(
      and(
        eq(payments.expenseId, expenseId),
        eq(payments.fromPersonId, personId),
        eq(payments.status, 'accepted'),
        eq(payments.isDeleted, false)
      )
    );
  return row?.total || 0;
}

export async function createExpense(req, res, next) {
  try {
    const { groupId } = req.params;
    const {
      title,
      totalAmount,
      date,
      paidByPersonId,
      description,
      splitType = 'equal',
      splits: rawSplits = [],
      selectedPersonIds = [],
    } = req.body;

    await ensureGroupNotSettled(groupId);

    let finalDesc = description || '';
    if (req.body.category && !finalDesc.includes('[cat:')) {
      finalDesc = `${finalDesc} [cat:${req.body.category}]`.trim();
    }
    if ((req.body.paymentStatus || req.body.status) && !finalDesc.includes('[status:')) {
      finalDesc = `${finalDesc} [status:${req.body.paymentStatus || req.body.status}]`.trim();
    }

    // Validate payer belongs to group and is not deleted
    const [payer] = await db
      .select({ id: people.id, name: people.name })
      .from(people)
      .where(
        and(
          eq(people.id, paidByPersonId),
          eq(people.groupId, groupId),
          eq(people.isDeleted, false)
        )
      );

    if (!payer) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PAYER', message: 'Payer does not belong to this group or is removed.' },
      });
    }

    // Server-side compute splits
    const calculatedSplits = processSplits(
      splitType,
      totalAmount,
      rawSplits,
      selectedPersonIds
    );

    // Validate all split participants belong to group
    const participantIds = calculatedSplits.map((s) => s.personId);
    const validParticipants = await db
      .select({ id: people.id })
      .from(people)
      .where(
        and(
          eq(people.groupId, groupId),
          eq(people.isDeleted, false),
          inArray(people.id, participantIds)
        )
      );

    if (validParticipants.length !== participantIds.length) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PARTICIPANTS',
          message: 'One or more split participants do not belong to this group.',
        },
      });
    }

    // Execute in one transaction
    const result = await db.transaction(async (tx) => {
      const [expense] = await tx
        .insert(expenses)
        .values({
          groupId,
          title,
          totalAmount,
          date: date ? new Date(date) : new Date(),
          paidByPersonId,
          description: finalDesc,
          splitType,
          createdBy: req.user.id,
        })
        .returning();

      const splitInserts = calculatedSplits.map((s) => ({
        expenseId: expense.id,
        groupId,
        personId: s.personId,
        amount: s.amount,
        basisPoints: s.basisPoints || null,
        exactAmount: s.exactAmount || null,
      }));

      const createdSplits = await tx
        .insert(expenseSplits)
        .values(splitInserts)
        .returning();

      await recordAuditLog(
        {
          actor: req.user,
          action: 'CREATE_EXPENSE',
          entityType: 'Expense',
          entityId: expense.id,
          groupId,
          after: { ...expense, splits: createdSplits },
          ipAddress: req.ip,
        },
        tx
      );

      return { ...expense, splits: createdSplits };
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getExpenses(req, res, next) {
  try {
    const { groupId } = req.params;

    const expenseList = await db.query.expenses.findMany({
      where: and(eq(expenses.groupId, groupId), eq(expenses.isDeleted, false)),
      orderBy: [desc(expenses.date), desc(expenses.createdAt)],
      with: {
        paidByPerson: {
          columns: { id: true, name: true, isHost: true },
        },
        splits: {
          with: {
            person: {
              columns: { id: true, name: true, isHost: true },
            },
          },
        },
      },
    });

    const enrich = (exp) => {
      let cat = null;
      let st = null;
      if (exp.description) {
        const catMatch = exp.description.match(/\[cat:([^\]]+)\]/);
        if (catMatch) cat = catMatch[1];
        const statusMatch = exp.description.match(/\[status:([^\]]+)\]/);
        if (statusMatch) st = statusMatch[1];
      }
      return {
        ...exp,
        category: exp.category || cat || 'others',
        paymentStatus: exp.paymentStatus || st || 'Pending',
        status: exp.status || st || 'Pending',
      };
    };

    if (req.isHost || req.viewerPerson?.canViewAllBills) {
      return res.json({
        success: true,
        data: expenseList.map(enrich),
      });
    }

    const myPersonId = req.viewerPerson?.id;
    const filteredList = [];

    for (const exp of expenseList) {
      const isPayer = exp.paidByPersonId === myPersonId;
      const mySplit = exp.splits.find((s) => s.personId === myPersonId);

      if (isPayer || mySplit) {
        filteredList.push({
          ...exp,
          splits: exp.splits.filter((s) => s.personId === myPersonId),
        });
      }
    }

    res.json({
      success: true,
      data: filteredList.map(enrich),
    });
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const { groupId, expenseId } = req.params;
    const {
      title,
      totalAmount,
      date,
      paidByPersonId,
      description,
      splitType,
      splits: rawSplits,
      selectedPersonIds,
    } = req.body;

    await ensureGroupNotSettled(groupId);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.id, expenseId),
          eq(expenses.groupId, groupId),
          eq(expenses.isDeleted, false)
        )
      );

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found.' },
      });
    }

    const updatedTotal = totalAmount ?? existing.totalAmount;
    const updatedSplitType = splitType ?? existing.splitType;
    const updatedPayerId = paidByPersonId ?? existing.paidByPersonId;

    // Check payer
    const [payer] = await db
      .select({ id: people.id })
      .from(people)
      .where(
        and(
          eq(people.id, updatedPayerId),
          eq(people.groupId, groupId),
          eq(people.isDeleted, false)
        )
      );

    if (!payer) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PAYER', message: 'Payer does not belong to this group.' },
      });
    }

    // Fetch existing splits if not provided
    let calculatedSplits = null;
    if (rawSplits || selectedPersonIds || totalAmount || splitType) {
      let splitsInput = rawSplits;
      let personIds = selectedPersonIds;

      if (!splitsInput && !personIds) {
        const currentSplits = await db
          .select()
          .from(expenseSplits)
          .where(eq(expenseSplits.expenseId, expenseId));
        splitsInput = currentSplits;
        personIds = currentSplits.map((s) => s.personId);
      }

      calculatedSplits = processSplits(
        updatedSplitType,
        updatedTotal,
        splitsInput || [],
        personIds || []
      );

      // Mirror createExpense: every recomputed participant must belong to
      // this group. Without this, a cross-group person id slipped past
      // validation and died as a 500 on the splits foreign key instead of
      // a clean 400.
      const updateParticipantIds = calculatedSplits.map((s) => s.personId);
      if (updateParticipantIds.length > 0) {
        const validUpdateParticipants = await db
          .select({ id: people.id })
          .from(people)
          .where(
            and(
              eq(people.groupId, groupId),
              eq(people.isDeleted, false),
              inArray(people.id, updateParticipantIds)
            )
          );

        if (validUpdateParticipants.length !== updateParticipantIds.length) {
          return res.status(400).json({
            success: false,
            error: {
              code: 'INVALID_PARTICIPANTS',
              message: 'One or more split participants do not belong to this group.',
            },
          });
        }
      }
    }

    const result = await db.transaction(async (tx) => {
      let updatedDesc = description ?? existing.description;
      if (req.body.category) {
        updatedDesc = updatedDesc.replace(/\[cat:[^\]]+\]/g, '').trim();
        updatedDesc = `${updatedDesc} [cat:${req.body.category}]`.trim();
      }
      if (req.body.paymentStatus || req.body.status) {
        const st = req.body.paymentStatus || req.body.status;
        updatedDesc = updatedDesc.replace(/\[status:[^\]]+\]/g, '').trim();
        updatedDesc = `${updatedDesc} [status:${st}]`.trim();
      }

      const updateFields = {
        title: title ?? existing.title,
        totalAmount: updatedTotal,
        date: date ? new Date(date) : existing.date,
        paidByPersonId: updatedPayerId,
        description: updatedDesc,
        splitType: updatedSplitType,
      };

      const [updatedExpense] = await tx
        .update(expenses)
        .set(updateFields)
        .where(eq(expenses.id, expenseId))
        .returning();

      let finalSplits = [];
      if (calculatedSplits) {
        // Editing an expense rebuilds its splits: carry any "Cleared"
        // markers over to the same person's new share, with the forgiven
        // amount recomputed against the new share. Otherwise a host's
        // forgiveness would silently vanish on the next edit.
        const existingSplits = await tx
          .select()
          .from(expenseSplits)
          .where(eq(expenseSplits.expenseId, expenseId));
        const clearedByPerson = new Map(
          existingSplits.filter((s) => s.isCleared).map((s) => [s.personId, s])
        );
        const linkedByPerson = new Map();
        if (clearedByPerson.size > 0) {
          const linkedRows = await tx
            .select({
              personId: payments.fromPersonId,
              total: sql`COALESCE(SUM(${payments.amount}), 0)::text`.mapWith(Number),
            })
            .from(payments)
            .where(
              and(
                eq(payments.expenseId, expenseId),
                eq(payments.status, 'accepted'),
                eq(payments.isDeleted, false)
              )
            )
            .groupBy(payments.fromPersonId);
          for (const r of linkedRows) linkedByPerson.set(r.personId, r.total);
        }

        await tx.delete(expenseSplits).where(eq(expenseSplits.expenseId, expenseId));

        finalSplits = await tx
          .insert(expenseSplits)
          .values(
            calculatedSplits.map((s) => {
              const prev = clearedByPerson.get(s.personId);
              const preservedAmount = prev
                ? Math.max(0, s.amount - (linkedByPerson.get(s.personId) || 0))
                : 0;
              return {
                expenseId,
                groupId,
                personId: s.personId,
                amount: s.amount,
                basisPoints: s.basisPoints || null,
                exactAmount: s.exactAmount || null,
                // Keep the clear only if something is still left to
                // forgive; a fully-paid new share shows Paid instead.
                ...(prev && preservedAmount > 0
                  ? {
                      isCleared: true,
                      clearedReason: prev.clearedReason,
                      clearedAmount: preservedAmount,
                    }
                  : {}),
              };
            })
          )
          .returning();
      }

      await recordAuditLog(
        {
          actor: req.user,
          action: 'UPDATE_EXPENSE',
          entityType: 'Expense',
          entityId: expenseId,
          groupId,
          before: existing,
          after: { ...updatedExpense, splits: finalSplits },
          ipAddress: req.ip,
        },
        tx
      );

      return { ...updatedExpense, splits: finalSplits };
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const { groupId, expenseId } = req.params;

    await ensureGroupNotSettled(groupId);

    const [existing] = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.id, expenseId),
          eq(expenses.groupId, groupId),
          eq(expenses.isDeleted, false)
        )
      );

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found.' },
      });
    }

    const [deleted] = await db
      .update(expenses)
      .set({ isDeleted: true })
      .where(eq(expenses.id, expenseId))
      .returning();

    await recordAuditLog({
      actor: req.user,
      action: 'DELETE_EXPENSE',
      entityType: 'Expense',
      entityId: expenseId,
      groupId,
      before: existing,
      after: deleted,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Expense deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host marks one person's share of a bill "Cleared": the bill is settled
 * without a payment — adjusted against an earlier payment, or forgiven.
 * The marker lives on the person's expense split (bill status is otherwise
 * derived from amounts), and balances treat the forgiven remainder as a
 * credit to the debtor absorbed by the expense's payer, so Total Paid
 * does not change and the books still sum to zero. This person's pending
 * payment requests for the bill are closed automatically, mirroring
 * acceptPayment's auto-reject of superseded sibling requests.
 */
export async function clearExpenseSplit(req, res, next) {
  try {
    const { groupId, expenseId } = req.params;
    const { personId, reason } = req.body;

    await ensureGroupNotSettled(groupId);

    const [expense] = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.id, expenseId),
          eq(expenses.groupId, groupId),
          eq(expenses.isDeleted, false)
        )
      );

    if (!expense) {
      return res.status(404).json({
        success: false,
        error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found.' },
      });
    }

    const [split] = await db
      .select()
      .from(expenseSplits)
      .where(
        and(
          eq(expenseSplits.expenseId, expenseId),
          eq(expenseSplits.personId, personId),
          eq(expenseSplits.groupId, groupId)
        )
      );

    if (!split) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'SPLIT_NOT_FOUND',
          message: 'This person has no share of this bill.',
        },
      });
    }

    if (split.isCleared) {
      return res.status(400).json({
        success: false,
        error: { code: 'ALREADY_CLEARED', message: 'This bill is already cleared.' },
      });
    }

    const linkedAccepted = await getLinkedAcceptedTotal(db, expenseId, personId);
    const clearedAmount = Math.max(0, split.amount - linkedAccepted);

    if (clearedAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BILL_ALREADY_PAID',
          message: 'This bill is already fully paid, so there is nothing to clear.',
        },
      });
    }

    const CLEAR_REASON = 'Bill was marked cleared by the host.';
    const decidedAt = new Date();

    const result = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(expenseSplits)
        .set({
          isCleared: true,
          clearedReason: reason.trim(),
          clearedAmount,
        })
        .where(eq(expenseSplits.id, split.id))
        .returning();

      // This person's pending requests for the bill are closed: the bill
      // is settled, so they must not linger in the host inbox or be
      // accepted afterwards. Other people's requests for the same expense
      // are their own shares and are untouched.
      const closed = await tx
        .update(payments)
        .set({
          status: 'rejected',
          rejectReason: CLEAR_REASON,
          decidedBy: req.user.id,
          decidedAt,
        })
        .where(
          and(
            eq(payments.groupId, groupId),
            eq(payments.fromPersonId, personId),
            eq(payments.expenseId, expenseId),
            eq(payments.status, 'pending'),
            eq(payments.isDeleted, false)
          )
        )
        .returning();

      await recordAuditLog(
        {
          actor: req.user,
          action: 'CLEAR_BILL_SPLIT',
          entityType: 'ExpenseSplit',
          entityId: split.id,
          groupId,
          before: split,
          after: updated,
          reason: reason.trim(),
          ipAddress: req.ip,
        },
        tx
      );

      if (closed.length > 0) {
        await recordAuditLog(
          {
            actor: req.user,
            action: 'AUTO_REJECT_CLEARED_BILL_REQUESTS',
            entityType: 'Payment',
            entityId: split.id,
            groupId,
            reason: CLEAR_REASON,
            before: { closedPaymentIds: closed.map((p) => p.id) },
            after: { closedCount: closed.length },
            ipAddress: req.ip,
          },
          tx
        );
      }

      return { split: updated, closedCount: closed.length };
    });

    res.json({
      success: true,
      message: 'Bill marked cleared.',
      data: result.split,
      closedCount: result.closedCount,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Host reverses a clear: the split goes back to an ordinary share and the
 * bill returns to its amount-derived status (Pending / Half Paid / Paid).
 * Payment requests closed by the clear stay rejected — they are not
 * resurrected; the member can submit a new one if needed.
 */
export async function unclearExpenseSplit(req, res, next) {
  try {
    const { groupId, expenseId } = req.params;
    const { personId } = req.body;

    await ensureGroupNotSettled(groupId);

    const [split] = await db
      .select()
      .from(expenseSplits)
      .where(
        and(
          eq(expenseSplits.expenseId, expenseId),
          eq(expenseSplits.personId, personId),
          eq(expenseSplits.groupId, groupId)
        )
      );

    if (!split) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'SPLIT_NOT_FOUND',
          message: 'This person has no share of this bill.',
        },
      });
    }

    if (!split.isCleared) {
      return res.status(400).json({
        success: false,
        error: { code: 'NOT_CLEARED', message: 'This bill is not cleared.' },
      });
    }

    const [updated] = await db
      .update(expenseSplits)
      .set({ isCleared: false, clearedReason: '', clearedAmount: null })
      .where(eq(expenseSplits.id, split.id))
      .returning();

    await recordAuditLog({
      actor: req.user,
      action: 'UNCLEAR_BILL_SPLIT',
      entityType: 'ExpenseSplit',
      entityId: split.id,
      groupId,
      before: split,
      after: updated,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Bill is pending again.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
