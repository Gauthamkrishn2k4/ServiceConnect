import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REQUEST_STATUSES } from '../types';
import { CUSTOMER_CANCELLABLE, canProviderTransition, isActiveBookingStatus } from './statusTransitions';

test('provider can accept or reject a pending request', () => {
  assert.equal(canProviderTransition('PENDING', 'ACCEPTED'), true);
  assert.equal(canProviderTransition('PENDING', 'REJECTED'), true);
});

test('provider cannot skip steps', () => {
  assert.equal(canProviderTransition('PENDING', 'IN_PROGRESS'), false);
  assert.equal(canProviderTransition('PENDING', 'COMPLETED'), false);
  assert.equal(canProviderTransition('ACCEPTED', 'COMPLETED'), false);
});

test('accepted -> in progress -> completed is the only forward path', () => {
  assert.equal(canProviderTransition('ACCEPTED', 'IN_PROGRESS'), true);
  assert.equal(canProviderTransition('IN_PROGRESS', 'COMPLETED'), true);
  assert.equal(canProviderTransition('IN_PROGRESS', 'ACCEPTED'), false);
});

test('a rejected request can never be completed (spec example)', () => {
  assert.equal(canProviderTransition('REJECTED', 'COMPLETED'), false);
});

test('terminal states have no exits', () => {
  for (const terminal of ['REJECTED', 'COMPLETED', 'CANCELLED'] as const) {
    for (const target of REQUEST_STATUSES) {
      assert.equal(canProviderTransition(terminal, target), false, `${terminal} -> ${target}`);
    }
  }
});

test('customers can only cancel pending or accepted requests', () => {
  assert.deepEqual([...CUSTOMER_CANCELLABLE].sort(), ['ACCEPTED', 'PENDING']);
});

test('only pending, accepted and in-progress requests hold a slot', () => {
  assert.equal(isActiveBookingStatus('PENDING'), true);
  assert.equal(isActiveBookingStatus('ACCEPTED'), true);
  assert.equal(isActiveBookingStatus('IN_PROGRESS'), true);
  assert.equal(isActiveBookingStatus('COMPLETED'), false);
  assert.equal(isActiveBookingStatus('CANCELLED'), false);
  assert.equal(isActiveBookingStatus('REJECTED'), false);
});
