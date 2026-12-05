import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { eq, and } from 'drizzle-orm';
import { app } from '../server.js';
import { db } from '../config/db.js';
import { users, groups, people, expenses, expenseSplits, payments } from '../models/index.js';
import { createGroupWithHost } from '../services/groupService.js';
import { calculateEqualSplits } from '../services/splitService.js';
import { calculateGroupBalances } from '../services/balanceService.js';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

async function makeGroupWithBill({ expenseTotal = 20000 } = {}) {
  const [host] = await db
    .insert(users)
    .values({ name: 'Host Clear', username: 'host_clear', email: 'host_clear@test.com', passwordHash: 'hash' })
    .returning();

  const { group, hostPerson } = await createGroupWithHost({ name: 'Clear Group', user: host });

  const [friendUser] = await db
    .insert(users)
    .values({ name: 'Friend Clear', username: 'friend_clear', email: 'friend_clear@test.com', passwordHash: 'hash' })
    .returning();

  const [friendPerson] = await db
    .insert(people)
    .values({
      groupId: group.id,
      name: 'Karan Clear',
      linkedUserId: friendUser.id,
      isHost: false,
    })
    .returning();

  // Host pays, split equally: each owes half.
  const [exp] = await db
    .insert(expenses)
    .values({
      groupId: group.id,
      title: 'Clear Test Bill',
      totalAmount: expenseTotal,
      paidByPersonId: hostPerson.id,
      createdBy: host.id,
    })
    .returning();

  const splits = calculateEqualSplits(expenseTotal, [hostPerson.id, friendPerson.id]);
  await db.insert(expenseSplits).values(
    splits.map((s) => ({
      expenseId: exp.id,
      groupId: group.id,
      personId: s.personId,
      amount: s.amount,
    }))
  );

  return {
    host,
    hostPerson,
    friendUser,
    friendPerson,
    group,
    exp,
    share: expenseTotal / 2,
    hostToken: jwt.sign({ userId: host.id }, env.JWT_SECRET),
    friendToken: jwt.sign({ userId: friendUser.id }, env.JWT_SECRET),
  };
}

describe('clearFlow: host-only Cleared bill status', () => {
  it('rejects a clear from a non-host and requires a reason', async () => {
    const ctx = await makeGroupWithBill();

    const friendRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.friendToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });
    expect(friendRes.status).toBe(403);
    expect(friendRes.body.error.code).toBe('FORBIDDEN');

    const noReasonRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: '   ' });
    expect(noReasonRes.status).toBe(400);
    expect(noReasonRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('clears a pending bill: left becomes 0, Total Paid unchanged, books still balance', async () => {
    const ctx = await makeGroupWithBill();

    const clearRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });

    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.isCleared).toBe(true);
    expect(clearRes.body.data.clearedReason).toBe('Forgiven');
    expect(clearRes.body.data.clearedAmount).toBe(ctx.share);
    expect(clearRes.body.closedCount).toBe(0);

    // Balances: the friend owes nothing now, Total Paid did not move
    // (no money changed hands), and the host absorbed the loss so the
    // books still sum to zero and the group can settle.
    const balances = await calculateGroupBalances(ctx.group.id);
    const karanBal = balances.people.find((p) => p.id === ctx.friendPerson.id);
    const hostBal = balances.people.find((p) => p.id === ctx.hostPerson.id);
    expect(karanBal.remainingToPay).toBe(0);
    expect(karanBal.net).toBe(0);
    expect(hostBal.remainingToPay).toBe(0);
    expect(hostBal.groupOwesYou).toBe(0);
    expect(hostBal.net).toBe(0);
    expect(balances.summary.totalReceived).toBe(0);
    expect(balances.summary.totalSpent).toBe(20000);
    expect(balances.summary.netSumCheck).toBe(0);
    expect(balances.summary.isSettledReady).toBe(true);

    // The flag and reason travel with the expenses fetch.
    const expRes = await request(app)
      .get(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`]);
    expect(expRes.status).toBe(200);
    const exp = expRes.body.data.find((e) => e.id === ctx.exp.id);
    const split = exp.splits.find((s) => s.personId === ctx.friendPerson.id);
    expect(split.isCleared).toBe(true);
    expect(split.clearedReason).toBe('Forgiven');
    expect(split.clearedAmount).toBe(ctx.share);

    // Clearing again is rejected.
    const againRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });
    expect(againRes.status).toBe(400);
    expect(againRes.body.error.code).toBe('ALREADY_CLEARED');
  });

  it('clears only the forgiven remainder of a half-paid bill', async () => {
    const ctx = await makeGroupWithBill();

    // Host records ₹40 of the ₹100 share as an accepted linked payment.
    const payRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        expenseId: ctx.exp.id,
        amount: 4000,
        mode: 'online',
      });
    expect(payRes.status).toBe(201);
    expect(payRes.body.data.status).toBe('accepted');

    const clearRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Adjusted against earlier payment' });
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.clearedAmount).toBe(6000);

    const balances = await calculateGroupBalances(ctx.group.id);
    const karanBal = balances.people.find((p) => p.id === ctx.friendPerson.id);
    expect(karanBal.remainingToPay).toBe(0);
    expect(karanBal.net).toBe(0);
    // Total Paid is still just the ₹40 actually paid.
    expect(balances.summary.totalReceived).toBe(4000);
    expect(balances.summary.netSumCheck).toBe(0);
  });

  it('closes only that person’s pending requests for the bill when cleared', async () => {
    const ctx = await makeGroupWithBill();

    // A second member, for scoping checks.
    const [otherPerson] = await db
      .insert(people)
      .values({ groupId: ctx.group.id, name: 'Charlie Clear', isHost: false })
      .returning();

    // Karan's pending request linked to the bill.
    const karanReq = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', [`splittrack_token=${ctx.friendToken}`])
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        expenseId: ctx.exp.id,
        amount: ctx.share,
        mode: 'online',
      });
    expect(karanReq.status).toBe(201);
    expect(karanReq.body.data.status).toBe('pending');

    // Karan's unlinked pending payment (no bill attached).
    const karanUnlinked = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', [`splittrack_token=${ctx.friendToken}`])
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000,
        mode: 'cash',
      });
    expect(karanUnlinked.status).toBe(201);
    expect(karanUnlinked.body.data.status).toBe('pending');

    // Charlie's pending request linked to the SAME bill (his own share
    // does not exist, so record it as host on his behalf: host payments
    // are accepted, so submit it as a pending request via the host
    // accept flow instead — use a direct insert to keep it pending).
    const [charlieReq] = await db
      .insert(payments)
      .values({
        groupId: ctx.group.id,
        fromPersonId: otherPerson.id,
        toPersonId: ctx.hostPerson.id,
        expenseId: ctx.exp.id,
        amount: 5000,
        mode: 'online',
        status: 'pending',
        createdByType: 'friend',
        createdBy: ctx.friendUser.id,
      })
      .returning();

    const clearRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.closedCount).toBe(1);

    const [karanPayment] = await db
      .select()
      .from(payments)
      .where(eq(payments.id, karanReq.body.data.id));
    expect(karanPayment.status).toBe('rejected');
    expect(karanPayment.rejectReason).toBe('Bill was marked cleared by the host.');

    // Untouched: Karan's unlinked request and Charlie's request.
    const [unlinkedPayment] = await db
      .select()
      .from(payments)
      .where(eq(payments.id, karanUnlinked.body.data.id));
    expect(unlinkedPayment.status).toBe('pending');

    const [charliePayment] = await db
      .select()
      .from(payments)
      .where(eq(payments.id, charlieReq.id));
    expect(charliePayment.status).toBe('pending');
  });

  it('unclearing restores the bill to Pending', async () => {
    const ctx = await makeGroupWithBill();

    await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });

    let balances = await calculateGroupBalances(ctx.group.id);
    expect(balances.people.find((p) => p.id === ctx.friendPerson.id).remainingToPay).toBe(0);

    const unclearRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/unclear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id });
    expect(unclearRes.status).toBe(200);
    expect(unclearRes.body.data.isCleared).toBe(false);
    expect(unclearRes.body.data.clearedReason).toBe('');
    expect(unclearRes.body.data.clearedAmount).toBe(null);

    balances = await calculateGroupBalances(ctx.group.id);
    const karanBal = balances.people.find((p) => p.id === ctx.friendPerson.id);
    expect(karanBal.remainingToPay).toBe(ctx.share);
    expect(balances.summary.isSettledReady).toBe(false);

    // Unclearing again is rejected; a non-host cannot unclear either.
    const againRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/unclear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id });
    expect(againRes.status).toBe(400);
    expect(againRes.body.error.code).toBe('NOT_CLEARED');

    const friendRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/unclear`)
      .set('Cookie', [`splittrack_token=${ctx.friendToken}`])
      .send({ personId: ctx.friendPerson.id });
    expect(friendRes.status).toBe(403);
  });

  it('recording a payment against a cleared bill reopens it', async () => {
    const ctx = await makeGroupWithBill();

    await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses/${ctx.exp.id}/clear`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({ personId: ctx.friendPerson.id, reason: 'Forgiven' });

    // Host records the full share as a linked payment afterwards.
    const payRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', [`splittrack_token=${ctx.hostToken}`])
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        expenseId: ctx.exp.id,
        amount: ctx.share,
        mode: 'online',
      });
    expect(payRes.status).toBe(201);
    expect(payRes.body.data.status).toBe('accepted');

    const [split] = await db
      .select()
      .from(expenseSplits)
      .where(
        and(
          eq(expenseSplits.expenseId, ctx.exp.id),
          eq(expenseSplits.personId, ctx.friendPerson.id)
        )
      );
    expect(split.isCleared).toBe(false);

    const balances = await calculateGroupBalances(ctx.group.id);
    const karanBal = balances.people.find((p) => p.id === ctx.friendPerson.id);
    expect(karanBal.remainingToPay).toBe(0);
    expect(balances.summary.totalReceived).toBe(ctx.share);
    expect(balances.summary.netSumCheck).toBe(0);
  });
});
