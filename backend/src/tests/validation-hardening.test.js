import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../server.js';
import { db } from '../config/db.js';
import { users, groups, people, expenses, expenseSplits, payments } from '../models/index.js';
import { createGroupWithHost } from '../services/groupService.js';
import env from '../config/env.js';

/**
 * Regression tests for backend validation hardening (Dec 2026):
 * API calls that bypass the frontend must be rejected with clear 400s.
 * Nothing here changes the 106 pre-existing tests; these are additive.
 */

function tokenFor(userId) {
  return jwt.sign({ userId }, env.JWT_SECRET);
}
function cookieFor(userId) {
  return [`splittrack_token=${tokenFor(userId)}`];
}

async function makeUser(username, name) {
  const [user] = await db
    .insert(users)
    .values({ name, username, email: `${username}@test.com`, passwordHash: 'hash' })
    .returning();
  return user;
}

async function makeGroupWithFriend() {
  const host = await makeUser('valhard_host', 'Val Host');
  const { group, hostPerson } = await createGroupWithHost({ name: 'Validation Group', user: host });

  const friendUser = await makeUser('valhard_friend', 'Val Friend');
  const [friendPerson] = await db
    .insert(people)
    .values({ groupId: group.id, name: 'Val Friend', linkedUserId: friendUser.id, isHost: false })
    .returning();

  // A second group, to prove cross-group references are rejected.
  const otherHost = await makeUser('valhard_other', 'Other Host');
  const { group: otherGroup, hostPerson: otherHostPerson } = await createGroupWithHost({
    name: 'Other Group',
    user: otherHost,
  });

  return { host, group, hostPerson, friendUser, friendPerson, otherGroup, otherHostPerson };
}

function validExpenseBody(ctx, overrides = {}) {
  return {
    title: 'Dinner',
    totalAmount: 10000,
    date: new Date().toISOString(),
    paidByPersonId: ctx.hostPerson.id,
    category: 'food',
    paymentStatus: 'Pending',
    status: 'Pending',
    description: 'Team dinner',
    splitType: 'equal',
    selectedPersonIds: [ctx.hostPerson.id, ctx.friendPerson.id],
    splits: [],
    ...overrides,
  };
}

describe('validation hardening: expenses', () => {
  it('rejects an unknown category', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(validExpenseBody(ctx, { category: 'travel' }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a faked Cleared status on create', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(validExpenseBody(ctx, { paymentStatus: 'Cleared', status: 'Cleared' }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects garbage and impossible dates', async () => {
    const ctx = await makeGroupWithFriend();
    for (const badDate of ['not-a-date', '2026-02-30', '2026-13-01']) {
      const res = await request(app)
        .post(`/api/groups/${ctx.group.id}/expenses`)
        .set('Cookie', cookieFor(ctx.host.id))
        .send(validExpenseBody(ctx, { date: badDate }));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('rejects zero, negative, fractional, and absurd totals', async () => {
    const ctx = await makeGroupWithFriend();
    for (const badTotal of [0, -500, 100.5, 1000000001]) {
      const res = await request(app)
        .post(`/api/groups/${ctx.group.id}/expenses`)
        .set('Cookie', cookieFor(ctx.host.id))
        .send(validExpenseBody(ctx, { totalAmount: badTotal }));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('rejects exact splits that do not sum to the total', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(
        validExpenseBody(ctx, {
          splitType: 'exact',
          selectedPersonIds: [],
          splits: [
            { personId: ctx.hostPerson.id, amount: 6000 },
            { personId: ctx.friendPerson.id, amount: 3000 },
          ],
        })
      );
    expect(res.status).toBe(400);
  });

  it('rejects percentage splits that do not sum to 100%', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(
        validExpenseBody(ctx, {
          splitType: 'percentage',
          selectedPersonIds: [],
          splits: [
            { personId: ctx.hostPerson.id, basisPoints: 6000 },
            { personId: ctx.friendPerson.id, basisPoints: 3000 },
          ],
        })
      );
    expect(res.status).toBe(400);
  });

  it('rejects a payer from another group', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(validExpenseBody(ctx, { paidByPersonId: ctx.otherHostPerson.id }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_PAYER');
  });

  it('accepts a fully valid expense', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(validExpenseBody(ctx));
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Dinner');
  });

  it('rejects cross-group split participants on update', async () => {
    const ctx = await makeGroupWithFriend();
    const created = await request(app)
      .post(`/api/groups/${ctx.group.id}/expenses`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send(validExpenseBody(ctx));
    expect(created.status).toBe(201);

    const res = await request(app)
      .patch(`/api/groups/${ctx.group.id}/expenses/${created.body.data.id}`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send({
        splitType: 'exact',
        splits: [{ personId: ctx.otherHostPerson.id, amount: 10000 }],
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_PARTICIPANTS');
  });
});

describe('validation hardening: payments', () => {
  it('rejects sender == receiver', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send({
        fromPersonId: ctx.hostPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000,
        mode: 'online',
      });
    expect(res.status).toBe(400);
  });

  it('rejects an absurd amount and a garbage date', async () => {
    const ctx = await makeGroupWithFriend();
    const huge = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000000001,
        mode: 'cash',
      });
    expect(huge.status).toBe(400);

    const badDate = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send({
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000,
        mode: 'cash',
        date: 'yesterday-ish',
      });
    expect(badDate.status).toBe(400);
  });

  it('rejects a sender from another group', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post(`/api/groups/${ctx.group.id}/payments`)
      .set('Cookie', cookieFor(ctx.host.id))
      .send({
        fromPersonId: ctx.otherHostPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000,
        mode: 'cash',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_MEMBERS');
  });

  it('rejects a huge friend payment', async () => {
    const ctx = await makeGroupWithFriend();
    const res = await request(app)
      .post('/api/friend/payments')
      .set('Cookie', cookieFor(ctx.friendUser.id))
      .send({ groupId: ctx.group.id, amount: 1000000001, mode: 'online' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('validation hardening: groups, auth, admin', () => {
  it('rejects a group with an invalid date', async () => {
    const host = await makeUser('valhard_grouphost', 'Group Host');
    const res = await request(app)
      .post('/api/groups')
      .set('Cookie', cookieFor(host.id))
      .send({ name: 'Bad Date Group', date: '31-02-2026', description: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 (not 500) for a garbage group id on analytics', async () => {
    const host = await makeUser('valhard_analytics', 'Analytics Host');
    const res = await request(app)
      .get('/api/groups/not-a-uuid/analytics')
      .set('Cookie', cookieFor(host.id));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('registers via shareToken and links the profile (token is not stripped)', async () => {
    const ctx = await makeGroupWithFriend();
    // An unlinked member: the share-link register path only claims
    // profiles that are not already linked to an account.
    const [unlinkedPerson] = await db
      .insert(people)
      .values({ groupId: ctx.group.id, name: 'Unlinked Member', isHost: false })
      .returning();
    const linkRes = await request(app)
      .post(`/api/groups/${ctx.group.id}/people/${unlinkedPerson.id}/share-link`)
      .set('Cookie', cookieFor(ctx.host.id));
    expect(linkRes.status).toBe(200);
    const rawToken = linkRes.body.data.rawToken;
    expect(rawToken).toBeTruthy();

    // Fresh user registering from the share link.
    const res = await request(app).post('/api/auth/register').send({
      name: 'Share Link User',
      username: 'valhard_shareuser',
      password: 'StrongPass123',
      shareToken: rawToken,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.claimed).toBeDefined();
    expect(res.body.data.claimed.personId).toBe(unlinkedPerson.id);
  });

  it('rejects an admin status toggle without isActive (no silent deactivation)', async () => {
    const [admin] = await db
      .insert(users)
      .values({ name: 'Admin Val', username: 'valhard_admin', email: 'valhard_admin@test.com', passwordHash: 'hash', role: 'admin' })
      .returning();
    const target = await makeUser('valhard_target', 'Target User');
    const res = await request(app)
      .patch(`/api/admin/users/${target.id}/status`)
      .set('Cookie', cookieFor(admin.id))
      .send({ reason: 'Testing validation', currentPassword: 'whatever' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an admin payment override with a bogus status and an expense override with a non-numeric amount', async () => {
    const [admin] = await db
      .insert(users)
      .values({ name: 'Admin Val2', username: 'valhard_admin2', email: 'valhard_admin2@test.com', passwordHash: 'hash', role: 'admin' })
      .returning();
    const ctx = await makeGroupWithFriend();

    const [exp] = await db
      .insert(expenses)
      .values({
        groupId: ctx.group.id,
        title: 'Override Me',
        totalAmount: 5000,
        paidByPersonId: ctx.hostPerson.id,
        createdBy: ctx.host.id,
      })
      .returning();
    await db.insert(expenseSplits).values({
      expenseId: exp.id,
      groupId: ctx.group.id,
      personId: ctx.friendPerson.id,
      amount: 5000,
    });
    const [payment] = await db
      .insert(payments)
      .values({
        groupId: ctx.group.id,
        fromPersonId: ctx.friendPerson.id,
        toPersonId: ctx.hostPerson.id,
        amount: 1000,
        mode: 'cash',
        status: 'pending',
        createdByType: 'host',
        createdBy: ctx.host.id,
      })
      .returning();

    const badStatus = await request(app)
      .post(`/api/admin/payments/${payment.id}/override`)
      .set('Cookie', cookieFor(admin.id))
      .send({ action: 'edit', status: 'bogus', reason: 'Testing validation', password: 'whatever' });
    expect(badStatus.status).toBe(400);
    expect(badStatus.body.error.code).toBe('VALIDATION_ERROR');

    const badAmount = await request(app)
      .post(`/api/admin/expenses/${exp.id}/override`)
      .set('Cookie', cookieFor(admin.id))
      .send({ action: 'edit', totalAmount: 'abc', reason: 'Testing validation', password: 'whatever' });
    expect(badAmount.status).toBe(400);
    expect(badAmount.body.error.code).toBe('VALIDATION_ERROR');
  });
});
