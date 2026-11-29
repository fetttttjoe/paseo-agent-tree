import { defineSubscription } from '@getpaseo/plugin';
import { z } from 'zod';

export enum ChangeKind {
  Subagents = 'subagents',
  Progress = 'progress',
}

/** Tells the sidebar which local data changed, so it refetches now instead of on its next poll. */
export const changesWatch = defineSubscription({
  name: 'changes.watch',
  input: z.object({}),
  event: z.object({ kind: z.enum(ChangeKind) }),
});
