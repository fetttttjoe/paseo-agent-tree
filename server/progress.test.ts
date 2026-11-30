import { expect, test } from 'bun:test';
import { SegmentState } from '../shared/progress';
import { summarize } from './progress';

const NOW = Date.parse('2026-11-28T12:00:00Z');
const log = (...events: object[]) =>
  events.map((event) => JSON.stringify({ v: 1, ts: '2026-11-28T10:00:00Z', ...event })).join('\n');

test('done share and time left come from the estimates; the running step counts down', () => {
  const raw = log(
    { type: 'run.start', title: 'Plan', by: 'lead-1' },
    { type: 'ticket.add', id: 'T01', estimateMin: 60, status: 'done' },
    { type: 'ticket.add', id: 'T02', estimateMin: 180, status: 'working' },
    { type: 'ticket.add', id: 'T03', estimateMin: 60, status: 'not_started' },
    { type: 'ticket.add', id: 'T04', estimateMin: 999, status: 'skipped' },
  );
  // T02 has run 2h of its 3h: 60 left, plus T03's 60.
  expect(summarize(raw, NOW)).toEqual({
    done: 0.2,
    // Skipped T04 is left out; T02 has spent 120 of its 180 minutes.
    segments: [
      { share: 0.2, state: SegmentState.Done, progress: 0, overrun: false },
      { share: 0.6, state: SegmentState.Running, progress: 120 / 180, overrun: false },
      { share: 0.2, state: SegmentState.Open, progress: 0, overrun: false },
    ],
    minutesLeft: 120,
    step: 2,
    steps: 3,
    attention: false,
    ticker: null,
    agentId: 'lead-1',
  });
});

test('an overrunning step keeps a little time left; open questions flag attention', () => {
  const raw = log(
    { type: 'run.start', title: 'Plan' },
    { type: 'ticket.add', id: 'T01', estimateMin: 30, status: 'working' },
    { type: 'question.ask', id: 'Q1', title: 'Which API?' },
  );
  expect(summarize(raw, NOW)).toMatchObject({
    minutesLeft: 3,
    attention: true,
    // 120 minutes into a 30-minute step: well past 150%.
    segments: [{ share: 1, state: SegmentState.Running, progress: 0.9, overrun: true }],
  });
});

test('the latest "doing right now" line is kept until cleared', () => {
  const plan = [
    { type: 'run.start' },
    { type: 'ticket.add', id: 'T01', estimateMin: 30, status: 'working' },
    { type: 'ticker.set', text: 'Writing tests' },
  ];
  expect(summarize(log(...plan), NOW)?.ticker).toBe('Writing tests');
  expect(summarize(log(...plan, { type: 'ticker.clear' }), NOW)?.ticker).toBeNull();
});

test('a finished run or no run shows nothing', () => {
  expect(
    summarize(log({ type: 'run.start' }, { type: 'run.finish', outcome: 'ok' }), NOW),
  ).toBeNull();
  expect(summarize('', NOW)).toBeNull();
});
