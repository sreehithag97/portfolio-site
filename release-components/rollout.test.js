import test from 'node:test';
import assert from 'node:assert/strict';
import { isInRollout, rolloutBucket } from './rollout.js';

test('coverage is stable, monotonic, and respects the switch', () => {
  const accounts = Array.from({ length: 200 }, (_, index) => 'account-' + index);
  const included = (account, percentage, enabled = true) =>
    isInRollout({ flag: 'checkout-v2', account, percentage, enabled });
  const initial = accounts.filter(account => included(account, 30));
  assert.ok(initial.length > 0 && initial.length < accounts.length);
  assert.deepEqual(accounts.filter(account => included(account, 30)), initial);
  assert.ok(initial.every(account => included(account, 60)));
  assert.ok(accounts.every(account => included(account, 100)));
  assert.ok(accounts.every(account => !included(account, 0) && !included(account, 100, false)));
  assert.equal(included('', 100), false);
  assert.ok(accounts.every(account => rolloutBucket('checkout-v2', account) < 100));
});
