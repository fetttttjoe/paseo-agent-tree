import { defineSettings } from '@getpaseo/plugin';
import { z } from 'zod';

export const collapsedWorkspaces = defineSettings({
  id: 'collapsed-workspaces',
  scope: 'device',
  version: 1,
  schema: z.object({ collapsed: z.array(z.string()).default([]) }),
});

/** Per agent key: finished subagents started at or before this time (ms) are hidden. */
export const clearedSubagents = defineSettings({
  id: 'cleared-subagents',
  scope: 'device',
  version: 1,
  schema: z.object({ clearedAt: z.record(z.string(), z.number()).default({}) }),
});
