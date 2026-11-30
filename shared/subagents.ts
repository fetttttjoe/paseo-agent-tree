import { defineRpc } from '@getpaseo/plugin';
import { z } from 'zod';

export enum EntryKind {
  Prompt = 'prompt',
  Text = 'text',
  Tool = 'tool',
}

export const subagentSchema = z.object({
  id: z.string(),
  description: z.string(),
  agentType: z.string(),
  finished: z.boolean(),
  startedAt: z.number(),
});

export type Subagent = z.infer<typeof subagentSchema>;

const entrySchema = z.object({ kind: z.enum(EntryKind), text: z.string() });

export type TranscriptEntry = z.infer<typeof entrySchema>;

/** Claude Code Task subagents of one Paseo agent, newest first. */
export const listSubagentsRpc = defineRpc({
  name: 'subagents.list',
  input: z.object({ agentId: z.string() }),
  output: z.object({
    subagents: z.array(subagentSchema),
    /** When the user last wrote to the agent (ms); later subagents are the current batch. */
    batchStart: z.number().nullable(),
  }),
});

/** One subagent's conversation; the id format keeps reads inside its session folder. */
export const subagentTranscriptRpc = defineRpc({
  name: 'subagents.transcript',
  input: z.object({ agentId: z.string(), subagentId: z.string().regex(/^agent-[a-z0-9]+$/) }),
  output: z.object({ entries: z.array(entrySchema), finished: z.boolean() }),
});
