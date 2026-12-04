import test from 'node:test';
import assert from 'node:assert/strict';
import { getBillStatusKey, getBillStatusPillClass } from '../billStatus.js';

test('maps each bill status to its pill key, including Cleared', () => {
  assert.equal(getBillStatusKey('Paid'), 'paid');
  assert.equal(getBillStatusKey('Half Paid'), 'half');
  assert.equal(getBillStatusKey('Cleared'), 'cleared');
  assert.equal(getBillStatusKey('Pending'), 'pending');
  assert.equal(getBillStatusKey('anything else'), 'pending');
});

test('Cleared gets a violet pill, distinct from green Paid', () => {
  const cleared = getBillStatusPillClass('cleared');
  const paid = getBillStatusPillClass('paid');
  assert.match(cleared, /violet/);
  assert.doesNotMatch(cleared, /emerald/);
  assert.match(paid, /emerald/);
  assert.doesNotMatch(paid, /violet/);
  assert.notEqual(cleared, paid);
});

test('every status key has a pill class', () => {
  for (const key of ['paid', 'half', 'cleared', 'pending', 'unknown']) {
    const cls = getBillStatusPillClass(key);
    assert.equal(typeof cls, 'string');
    assert.ok(cls.length > 0, `${key} should have a class`);
  }
});
