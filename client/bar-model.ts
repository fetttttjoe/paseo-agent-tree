import { SegmentState, type ProgressSummary, type Segment } from '../shared/progress';

/** "~45m", "~2h", "~2.5h": rough on purpose, estimates are not precise. */
export function formatLeft(minutes: number): string {
  if (minutes < 60) return `~${String(Math.max(5, Math.round(minutes / 5) * 5))}m`;
  return `~${String(Math.round(minutes / 30) / 2)}h`;
}

function describe(summary: ProgressSummary): string {
  const percent = Math.round(summary.done * 100);
  const state = summary.attention ? ', needs attention' : '';
  const running = summary.segments.find((segment) => segment.state === SegmentState.Running);
  const through = running ? `, about ${String(Math.round(running.progress * 100))}% through` : '';
  const step = running?.overrun === true ? `${through}, overrunning its estimate` : through;
  return `Step ${String(summary.step)} of ${String(summary.steps)}${step}, ${String(percent)}% done overall, about ${formatLeft(summary.minutesLeft)} left${state}`;
}

/** What the row draws: segments, the short label on the right and the screen-reader text. */
export interface BarModel {
  segments: readonly Segment[];
  attention: boolean;
  label: string;
  description: string;
}

/** A Progress plan: segments sized by estimate, time left as the label. */
export function planBar(summary: ProgressSummary): BarModel {
  return {
    segments: summary.segments,
    attention: summary.attention,
    label: formatLeft(summary.minutesLeft),
    description: describe(summary),
  };
}

/**
 * The current batch of Task subagents when there is no plan: one equal segment each, done solid
 * and running lighter, "done/total" as the label. Needs at least two to be worth a bar.
 */
export function batchBar(batch: readonly { finished: boolean }[]): BarModel | null {
  if (batch.length < 2) return null;
  const done = batch.filter((item) => item.finished).length;
  return {
    segments: batch.map((item) => ({
      share: 1 / batch.length,
      state: item.finished ? SegmentState.Done : SegmentState.Running,
      progress: 0,
      overrun: false,
    })),
    attention: false,
    label: `${String(done)}/${String(batch.length)}`,
    description: `${String(done)} of ${String(batch.length)} subagents done`,
  };
}
