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

test('Cleared gets a muted slate-blue (info) pill, distinct from sage Paid', () => {
  const cleared = getBillStatusPillClass('cleared');
  const paid = getBillStatusPillClass('paid');
  // `.status.settled` renders in info slate blue; `.status.paid` in
  // success sage — the colour lives in the CSS, the classes must differ.
  assert.match(cleared, /settled/);
  assert.doesNotMatch(cleared, /paid/);
  assert.match(paid, /paid/);
  assert.doesNotMatch(paid, /settled/);
  assert.notEqual(cleared, paid);
  // Neumorphic inset wells: no tinted fills, no borders.
  assert.doesNotMatch(cleared, /bg-|border/);
  assert.doesNotMatch(paid, /bg-|border/);
});

test('every status key has a pill class', () => {
  for (const key of ['paid', 'half', 'cleared', 'pending', 'unknown']) {
    const cls = getBillStatusPillClass(key);
    assert.equal(typeof cls, 'string');
    assert.ok(cls.length > 0, `${key} should have a class`);
  }
});
