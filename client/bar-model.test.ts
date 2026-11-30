import { expect, test } from 'bun:test';
import { SegmentState } from '../shared/progress';
import { batchBar, formatLeft } from './bar-model';

test('a subagent batch becomes equal segments with a done/total label', () => {
  const bar = batchBar([{ finished: true }, { finished: true }, { finished: false }]);
  expect(bar?.label).toBe('2/3');
  expect(bar?.segments.map((segment) => segment.state)).toEqual([
    SegmentState.Done,
    SegmentState.Done,
    SegmentState.Running,
  ]);
  expect(bar?.segments[0]?.share).toBeCloseTo(1 / 3);
});

test('a single subagent is not worth a bar', () => {
  expect(batchBar([{ finished: false }])).toBeNull();
});

test('time left is rounded on purpose', () => {
  expect(formatLeft(42)).toBe('~40m');
  expect(formatLeft(150)).toBe('~2.5h');
});
