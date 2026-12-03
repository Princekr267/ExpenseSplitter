import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../server.js';
import { db } from '../config/db.js';
import { users, groups, people, expenses, expenseSplits } from '../models/index.js';
import { createGroupWithHost } from '../services/groupService.js';
import { calculateEqualSplits } from '../services/splitService.js';
import { calculateGroupBalances } from '../services/balanceService.js';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

describe('paymentFlow: Friend Submission, Host Inbox (Accept/Reject), & Resubmission Lifecycle', () => {
  it('manages full payment lifecycle: submit (pending) -> reject with reason -> edit & resubmit -> accept', async () => {
    // 1. Host creates group
    const [host] = await db
      .insert(users)
      .values({ name: 'Vikram Host', username: 'host_flow', email: 'host_flow@test.com', passwordHash: 'hash' })
      .returning();

    const { group, hostPerson } = await createGroupWithHost({ name: 'Road Trip', user: host });

    // 2. Friend account registered and linked to profile
    const [friendUser] = await db
      .insert(users)
      .values({ name: 'Karan Friend', username: 'karan_flow', email: 'karan_flow@test.com', passwordHash: 'hash' })
      .returning();

    const [friendPerson] = await db
      .insert(people)
      .values({
        groupId: group.id,
        name: 'Karan Patel',
        linkedUserId: friendUser.id,
        isHost: false,
      })
      .returning();

    // 3. Host pays ₹200.00 (20000 paise) split equally between Host and Karan (₹100 each)
    const [exp] = await db
      .insert(expenses)
      .values({
        groupId: group.id,
        title: 'Highway Toll & Fuel',
        totalAmount: 20000,
        paidByPersonId: hostPerson.id,
        createdBy: host.id,
      })
      .returning();

    const splits = calculateEqualSplits(20000, [hostPerson.id, friendPerson.id]);
    await db.insert(expenseSplits).values(
      splits.map((s) => ({
        expenseId: exp.id,
        groupId: group.id,
        personId: s.personId,
        amount: s.amount,
      }))
    );

    // Initial check: Karan owes ₹100.00 (10000 paise)
    let balances = await calculateGroupBalances(group.id);
    let karanBal = balances.people.find((p) => p.id === friendPerson.id);
    expect(karanBal.remainingToPay).toBe(10000);

    const friendToken = jwt.sign({ userId: friendUser.id }, env.JWT_SECRET);
    const hostToken = jwt.sign({ userId: host.id }, env.JWT_SECRET);

    // 4. Friend submits a payment of ₹100.00 (10000 paise)
    const submitRes = await request(app)
      .post('/api/friend/payments')
      .set('Cookie', [`splittrack_token=${friendToken}`])
      .send({
        groupId: group.id,
        amount: 10000,
        mode: 'online',
        reference: 'UPI/98129038',
        description: 'Settled via Google Pay',
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe('pending');
    const paymentId = submitRes.body.data.id;

    // Check: balance must STILL be 10000 paise because payment is pending!
    balances = await calculateGroupBalances(group.id);
    karanBal = balances.people.find((p) => p.id === friendPerson.id);
    expect(karanBal.remainingToPay).toBe(10000);
    expect(balances.summary.totalPending).toBe(10000);

    // 5. Host views pending payments inbox
    const pendingRes = await request(app)
      .get(`/api/groups/${group.id}/payments/pending`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);

    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data).toHaveLength(1);
    expect(pendingRes.body.data[0].id).toBe(paymentId);

    // 6. Host rejects payment (requires reason)
    const rejectWithoutReason = await request(app)
      .post(`/api/groups/${group.id}/payments/${paymentId}/reject`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({});
    expect(rejectWithoutReason.status).toBe(400);

    const rejectRes = await request(app)
      .post(`/api/groups/${group.id}/payments/${paymentId}/reject`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({ reason: 'UPI reference not found in bank statement' });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('rejected');
    expect(rejectRes.body.data.rejectReason).toBe('UPI reference not found in bank statement');

    // 7. Friend edits and resubmits the rejected payment
    const resubmitRes = await request(app)
      .patch(`/api/friend/payments/${paymentId}`)
      .set('Cookie', [`splittrack_token=${friendToken}`])
      .send({
        groupId: group.id,
        reference: 'UPI/CORRECT_REF_99999',
        description: 'Resubmitted with correct transaction reference',
      });

    expect(resubmitRes.status).toBe(200);
    expect(resubmitRes.body.data.status).toBe('pending');
    expect(resubmitRes.body.data.rejectReason).toBe('');

    // 8. Host accepts the resubmitted payment
    const acceptRes = await request(app)
      .post(`/api/groups/${group.id}/payments/${paymentId}/accept`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');

    // 9. Balance now immediately updates: Karan is fully settled (₹0)!
    balances = await calculateGroupBalances(group.id);
    karanBal = balances.people.find((p) => p.id === friendPerson.id);
    expect(karanBal.remainingToPay).toBe(0);
    expect(karanBal.net).toBe(0);
    expect(balances.summary.isSettledReady).toBe(true);
    expect(balances.summary.netSumCheck).toBe(0);
  });

  it('allows friend to submit payment for self to other member via group payment endpoint', async () => {
    const [host] = await db
      .insert(users)
      .values({ name: 'Host Arjun', username: 'host_group_pay', email: 'host_group_pay@test.com', passwordHash: 'hash' })
      .returning();

    const { group, hostPerson } = await createGroupWithHost({ name: 'Dinner Group', user: host });

    const [friendUser] = await db
      .insert(users)
      .values({ name: 'Friend Bob', username: 'bob_group_pay', email: 'bob_group_pay@test.com', passwordHash: 'hash' })
      .returning();

    const [bobPerson] = await db
      .insert(people)
      .values({
        groupId: group.id,
        name: 'Bob',
        linkedUserId: friendUser.id,
        isHost: false,
      })
      .returning();

    const [otherPerson] = await db
      .insert(people)
      .values({
        groupId: group.id,
        name: 'Charlie',
        isHost: false,
      })
      .returning();

    const friendToken = jwt.sign({ userId: friendUser.id }, env.JWT_SECRET);
    const hostToken = jwt.sign({ userId: host.id }, env.JWT_SECRET);

    // Friend cannot submit payment on behalf of Charlie
    const badRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${friendToken}`])
      .send({
        fromPersonId: otherPerson.id,
        toPersonId: hostPerson.id,
        amount: 5000,
        mode: 'online',
      });
    expect(badRes.status).toBe(403);
    expect(badRes.body.error.code).toBe('UNAUTHORIZED_SENDER');

    // Friend can submit payment for himself to host -> created as pending
    const friendRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${friendToken}`])
      .send({
        fromPersonId: bobPerson.id,
        toPersonId: hostPerson.id,
        amount: 5000,
        mode: 'online',
      });
    expect(friendRes.status).toBe(201);
    expect(friendRes.body.data.status).toBe('pending');

    // Host can record payment between any two members -> created as accepted
    const hostRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: otherPerson.id,
        toPersonId: hostPerson.id,
        amount: 3000,
        mode: 'cash',
      });
    expect(hostRes.status).toBe(201);
    expect(hostRes.body.data.status).toBe('accepted');
  });

  it('records a payment linked to a specific bill via expenseId, and rejects invalid links', async () => {
    const [host] = await db
      .insert(users)
      .values({ name: 'Host Meera', username: 'host_bill_link', email: 'host_bill_link@test.com', passwordHash: 'hash' })
      .returning();

    const { group, hostPerson } = await createGroupWithHost({ name: 'Bill Link Group', user: host });

    const [friendPerson] = await db
      .insert(people)
      .values({ groupId: group.id, name: 'Dev', isHost: false })
      .returning();

    // Two bills, both split equally between host and Dev (Rs. 100 each).
    const [expA] = await db
      .insert(expenses)
      .values({
        groupId: group.id,
        title: 'Groceries',
        totalAmount: 20000,
        paidByPersonId: hostPerson.id,
        createdBy: host.id,
      })
      .returning();
    const [expB] = await db
      .insert(expenses)
      .values({
        groupId: group.id,
        title: 'Internet',
        totalAmount: 20000,
        paidByPersonId: hostPerson.id,
        createdBy: host.id,
      })
      .returning();
    for (const exp of [expA, expB]) {
      const splits = calculateEqualSplits(20000, [hostPerson.id, friendPerson.id]);
      await db.insert(expenseSplits).values(
        splits.map((s) => ({
          expenseId: exp.id,
          groupId: group.id,
          personId: s.personId,
          amount: s.amount,
        }))
      );
    }

    // A bill Dev has no share of (host only).
    const [expHostOnly] = await db
      .insert(expenses)
      .values({
        groupId: group.id,
        title: 'Host Only',
        totalAmount: 10000,
        paidByPersonId: hostPerson.id,
        createdBy: host.id,
      })
      .returning();
    await db.insert(expenseSplits).values({
      expenseId: expHostOnly.id,
      groupId: group.id,
      personId: hostPerson.id,
      amount: 10000,
    });

    const hostToken = jwt.sign({ userId: host.id }, env.JWT_SECRET);

    // 1. Linked payment: Dev pays Rs. 100 against the Internet bill only.
    const linkedRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        expenseId: expB.id,
        amount: 10000,
        date: new Date().toISOString(),
        mode: 'online',
        description: 'Internet bill',
      });
    expect(linkedRes.status).toBe(201);
    expect(linkedRes.body.data.expenseId).toBe(expB.id);
    expect(linkedRes.body.data.status).toBe('accepted');

    // 2. The link survives a read: GET payments returns expenseId.
    const listRes = await request(app)
      .get(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(listRes.status).toBe(200);
    const stored = listRes.body.data.find((p) => p.id === linkedRes.body.data.id);
    expect(stored.expenseId).toBe(expB.id);

    // 3. Linking to a bill the sender has no share of is rejected.
    const noShareRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        expenseId: expHostOnly.id,
        amount: 5000,
        mode: 'online',
      });
    expect(noShareRes.status).toBe(400);
    expect(noShareRes.body.error.code).toBe('INVALID_EXPENSE_LINK');

    // 4. Linking to a bill that does not exist in this group is rejected.
    const ghostRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        expenseId: '00000000-0000-4000-8000-000000000000',
        amount: 5000,
        mode: 'online',
      });
    expect(ghostRes.status).toBe(400);
    expect(ghostRes.body.error.code).toBe('INVALID_EXPENSE_LINK');

    // 5. A payment without expenseId still works and stores null.
    const unlinkedRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        amount: 5000,
        mode: 'cash',
      });
    expect(unlinkedRes.status).toBe(201);
    expect(unlinkedRes.body.data.expenseId).toBeNull();

    // 6. The linkage itself does not change balances: Dev paid Rs. 150 of Rs. 200 owed.
    const balances = await calculateGroupBalances(group.id);
    const devBal = balances.people.find((p) => p.id === friendPerson.id);
    expect(devBal.remainingToPay).toBe(5000);
  });

  it('lets the host undo an accepted payment; non-host gets 403, pending gets 400, re-undo gets 404', async () => {
    const [host] = await db
      .insert(users)
      .values({ name: 'Host Undo', username: 'host_undo', email: 'host_undo@test.com', passwordHash: 'hash' })
      .returning();

    const { group, hostPerson } = await createGroupWithHost({ name: 'Undo Group', user: host });

    const [friendUser] = await db
      .insert(users)
      .values({ name: 'Friend Undo', username: 'friend_undo', email: 'friend_undo@test.com', passwordHash: 'hash' })
      .returning();

    const [friendPerson] = await db
      .insert(people)
      .values({
        groupId: group.id,
        name: 'Uma',
        linkedUserId: friendUser.id,
        isHost: false,
      })
      .returning();

    const hostToken = jwt.sign({ userId: host.id }, env.JWT_SECRET);
    const friendToken = jwt.sign({ userId: friendUser.id }, env.JWT_SECRET);

    // 1. Host records an accepted payment: Uma pays Rs. 50 to the host.
    const recordRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        amount: 5000,
        mode: 'online',
      });
    expect(recordRes.status).toBe(201);
    expect(recordRes.body.data.status).toBe('accepted');
    const acceptedId = recordRes.body.data.id;

    // 2. A non-host member cannot undo it.
    const forbiddenRes = await request(app)
      .delete(`/api/groups/${group.id}/payments/${acceptedId}`)
      .set('Cookie', [`splittrack_token=${friendToken}`]);
    expect(forbiddenRes.status).toBe(403);

    // 3. Friend submits a second payment, which stays pending.
    const pendingRes = await request(app)
      .post(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${friendToken}`])
      .send({
        fromPersonId: friendPerson.id,
        toPersonId: hostPerson.id,
        amount: 3000,
        mode: 'cash',
      });
    expect(pendingRes.status).toBe(201);
    expect(pendingRes.body.data.status).toBe('pending');
    const pendingId = pendingRes.body.data.id;

    // 4. Undoing a pending payment is rejected: pending goes through Reject.
    const pendingUndoRes = await request(app)
      .delete(`/api/groups/${group.id}/payments/${pendingId}`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(pendingUndoRes.status).toBe(400);
    expect(pendingUndoRes.body.error.code).toBe('PAYMENT_NOT_ACCEPTED');

    // 5. Host undoes the accepted payment.
    const undoRes = await request(app)
      .delete(`/api/groups/${group.id}/payments/${acceptedId}`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(undoRes.status).toBe(200);
    expect(undoRes.body.success).toBe(true);

    // 6. A later list omits the undone payment but still shows the pending one.
    const listRes = await request(app)
      .get(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.map((p) => p.id)).not.toContain(acceptedId);
    expect(listRes.body.data.map((p) => p.id)).toContain(pendingId);

    // 7. Undoing the same payment again finds nothing to undo.
    const reUndoRes = await request(app)
      .delete(`/api/groups/${group.id}/payments/${acceptedId}`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(reUndoRes.status).toBe(404);
    expect(reUndoRes.body.error.code).toBe('PAYMENT_NOT_FOUND');
  });

  // Shared setup for the request-supersede tests: a group with a host and
  // one linked friend, plus bills split equally between them (the friend
  // owes half of each bill).
  async function setupBillGroup({ username, bills }) {
    const [host] = await db
      .insert(users)
      .values({ name: `Host ${username}`, username: `host_${username}`, email: `host_${username}@test.com`, passwordHash: 'hash' })
      .returning();

    const { group, hostPerson } = await createGroupWithHost({ name: `Group ${username}`, user: host });

    const [friendUser] = await db
      .insert(users)
      .values({ name: `Friend ${username}`, username: `friend_${username}`, email: `friend_${username}@test.com`, passwordHash: 'hash' })
      .returning();

    const [friendPerson] = await db
      .insert(people)
      .values({
        groupId: group.id,
        name: `Friend ${username}`,
        linkedUserId: friendUser.id,
        isHost: false,
      })
      .returning();

    const createdBills = [];
    for (const bill of bills) {
      const [exp] = await db
        .insert(expenses)
        .values({
          groupId: group.id,
          title: bill.title,
          totalAmount: bill.totalAmount,
          paidByPersonId: hostPerson.id,
          createdBy: host.id,
        })
        .returning();
      const splits = calculateEqualSplits(bill.totalAmount, [hostPerson.id, friendPerson.id]);
      await db.insert(expenseSplits).values(
        splits.map((s) => ({
          expenseId: exp.id,
          groupId: group.id,
          personId: s.personId,
          amount: s.amount,
        }))
      );
      createdBills.push(exp);
    }

    return {
      host,
      hostPerson,
      friendUser,
      friendPerson,
      group,
      bills: createdBills,
      hostToken: jwt.sign({ userId: host.id }, env.JWT_SECRET),
      friendToken: jwt.sign({ userId: friendUser.id }, env.JWT_SECRET),
    };
  }

  it('member can send multiple requests for the same bill; accepting one auto-rejects the rest and settles the bill once', async () => {
    const { group, hostPerson, friendPerson, bills, hostToken, friendToken } =
      await setupBillGroup({ username: 'multi_req', bills: [{ title: 'Bus', totalAmount: 20000 }] });
    const bus = bills[0];

    // Friend owes Rs. 100 for the Bus bill.
    let balances = await calculateGroupBalances(group.id);
    expect(balances.people.find((p) => p.id === friendPerson.id).remainingToPay).toBe(10000);

    const submit = (amount) =>
      request(app)
        .post(`/api/groups/${group.id}/payments`)
        .set('Cookie', [`splittrack_token=${friendToken}`])
        .send({
          fromPersonId: friendPerson.id,
          toPersonId: hostPerson.id,
          expenseId: bus.id,
          amount,
          mode: 'online',
        });

    // Multiple requests for the same bill are allowed: both are created.
    const firstRes = await submit(10000);
    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.status).toBe('pending');

    const secondRes = await submit(6000);
    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.status).toBe('pending');

    // Host accepts the first request.
    const acceptRes = await request(app)
      .post(`/api/groups/${group.id}/payments/${firstRes.body.data.id}/accept`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');
    expect(acceptRes.body.supersededCount).toBe(1);

    // The second request is auto-rejected with the supersede reason.
    const listRes = await request(app)
      .get(`/api/groups/${group.id}/payments`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    const second = listRes.body.data.find((p) => p.id === secondRes.body.data.id);
    expect(second.status).toBe('rejected');
    expect(second.rejectReason).toBe('Another request for this bill was accepted.');

    // The bill is settled exactly once: only the accepted Rs. 100 counts.
    balances = await calculateGroupBalances(group.id);
    const friendBal = balances.people.find((p) => p.id === friendPerson.id);
    expect(friendBal.acceptedSentPaymentsTotal).toBe(10000);
    expect(friendBal.remainingToPay).toBe(0);
  });

  it('accepting a request for bill A leaves a pending request for bill B untouched', async () => {
    const { group, hostPerson, friendPerson, bills, hostToken, friendToken } =
      await setupBillGroup({
        username: 'two_bills',
        bills: [
          { title: 'Groceries', totalAmount: 20000 },
          { title: 'Internet', totalAmount: 20000 },
        ],
      });
    const [groceries, internet] = bills;

    const submitFor = (expenseId) =>
      request(app)
        .post(`/api/groups/${group.id}/payments`)
        .set('Cookie', [`splittrack_token=${friendToken}`])
        .send({
          fromPersonId: friendPerson.id,
          toPersonId: hostPerson.id,
          expenseId,
          amount: 10000,
          mode: 'online',
        });

    const resA = await submitFor(groceries.id);
    expect(resA.status).toBe(201);
    const resB = await submitFor(internet.id);
    expect(resB.status).toBe(201);

    const acceptRes = await request(app)
      .post(`/api/groups/${group.id}/payments/${resA.body.data.id}/accept`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.supersededCount).toBe(0);

    const pendingRes = await request(app)
      .get(`/api/groups/${group.id}/payments/pending`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.map((p) => p.id)).toEqual([resB.body.data.id]);
  });

  it('accepting an unlinked payment supersedes nothing', async () => {
    const { group, hostPerson, friendPerson, hostToken, friendToken } =
      await setupBillGroup({ username: 'unlinked', bills: [] });

    const submitUnlinked = (amount) =>
      request(app)
        .post(`/api/groups/${group.id}/payments`)
        .set('Cookie', [`splittrack_token=${friendToken}`])
        .send({
          fromPersonId: friendPerson.id,
          toPersonId: hostPerson.id,
          amount,
          mode: 'cash',
        });

    const firstRes = await submitUnlinked(5000);
    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.status).toBe('pending');
    const secondRes = await submitUnlinked(3000);
    expect(secondRes.status).toBe(201);

    const acceptRes = await request(app)
      .post(`/api/groups/${group.id}/payments/${firstRes.body.data.id}/accept`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.supersededCount).toBe(0);

    const pendingRes = await request(app)
      .get(`/api/groups/${group.id}/payments/pending`)
      .set('Cookie', [`splittrack_token=${hostToken}`]);
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.map((p) => p.id)).toEqual([secondRes.body.data.id]);
  });
});
