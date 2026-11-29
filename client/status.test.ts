import { expect, test } from 'bun:test';
import { needsYou } from './status';

const waiting = { requiresAttention: true, attentionReason: 'permission' };

test('permissions, questions and failures need you', () => {
  expect(needsYou(waiting)).toBe(true);
  expect(needsYou({ requiresAttention: true, attentionReason: 'error' })).toBe(true);
});

test('finished agents do not; neither do background or archived ones', () => {
  expect(needsYou({ requiresAttention: true, attentionReason: 'finished' })).toBe(false);
  expect(needsYou({ ...waiting, background: true })).toBe(false);
  expect(needsYou({ ...waiting, archivedAt: '2026-11-27T10:00:00Z' })).toBe(false);
  expect(needsYou({ ...waiting, requiresAttention: false })).toBe(false);
});
