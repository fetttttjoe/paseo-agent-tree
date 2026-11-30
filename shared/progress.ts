import { defineRpc } from '@getpaseo/plugin';
import { z } from 'zod';

export enum SegmentState {
  Done = 'done',
  Running = 'running',
  Open = 'open',
  Blocked = 'blocked',
}

/** One step of the plan, in plan order, as wide as its share of the estimated minutes. */
const segmentSchema = z.object({
  share: z.number(),
  state: z.enum(SegmentState),
  /** For a running step: time spent against its estimate, 0 to 0.9 (only "done" completes it). */
  progress: z.number(),
  /** A running step past 150% of its estimate: possibly stuck or looping. */
  overrun: z.boolean(),
});

export type Segment = z.infer<typeof segmentSchema>;

export const progressSummarySchema = z.object({
  /** Done share of the plan's estimated minutes, 0 to 1. */
  done: z.number(),
  segments: z.array(segmentSchema),
  minutesLeft: z.number(),
  /** 1-based position of the step being worked on, or of the next one. */
  step: z.number(),
  steps: z.number(),
  /** Something blocked, stuck or an open question. */
  attention: z.boolean(),
  /** What the agent says it is doing right now, if it keeps that line. */
  ticker: z.string().nullable(),
  /** The Paseo agent that started the plan, so only its workspace shows it. */
  agentId: z.string().nullable(),
});

export type ProgressSummary = z.infer<typeof progressSummarySchema>;

/** The active Progress plan of the worktree containing `directory`, if any. */
export const progressSummaryRpc = defineRpc({
  name: 'progress.summary',
  input: z.object({ directory: z.string().min(1) }),
  output: z.object({ summary: progressSummarySchema.nullable() }),
});
