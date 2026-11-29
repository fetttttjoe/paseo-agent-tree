import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RpcInput } from '@getpaseo/plugin';
import { z } from 'zod';
import { EntryKind, type subagentTranscriptRpc, type TranscriptEntry } from '../shared/subagents';
import { findSubagentDir, orNull, readSubagent } from './subagents';

enum Role {
  User = 'user',
  Assistant = 'assistant',
}

enum BlockType {
  Text = 'text',
  ToolUse = 'tool_use',
}

const MAX_ENTRIES = 300;
const MAX_TEXT = 4000;
const MAX_TOOL = 140;
const TOOL_DETAIL_KEYS = ['description', 'command', 'file_path', 'pattern', 'url', 'query'];

// shortcut: Claude Code's transcript format is not a public API; unknown lines are skipped.
const textBlockSchema = z.object({ type: z.literal(BlockType.Text), text: z.string().min(1) });
const toolBlockSchema = z.object({
  type: z.literal(BlockType.ToolUse),
  name: z.string().min(1),
  input: z.record(z.string(), z.unknown()).optional(),
});
const lineSchema = z.object({
  message: z.object({
    role: z.enum(Role),
    content: z.union([z.string(), z.array(z.unknown())]),
  }),
});

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function toolLine(name: string, input: Record<string, unknown> = {}): string {
  const detail = TOOL_DETAIL_KEYS.map((key) => input[key]).find((v) => typeof v === 'string');
  return clip(typeof detail === 'string' ? `${name} · ${detail}` : name, MAX_TOOL);
}

function lineEntries(role: Role, content: z.infer<typeof lineSchema>['message']['content']) {
  const textKind = role === Role.User ? EntryKind.Prompt : EntryKind.Text;
  if (typeof content === 'string') return [{ kind: textKind, text: clip(content, MAX_TEXT) }];
  return content.flatMap((block): TranscriptEntry[] => {
    const text = textBlockSchema.safeParse(block);
    if (text.success) return [{ kind: textKind, text: clip(text.data.text, MAX_TEXT) }];
    const tool = toolBlockSchema.safeParse(block);
    if (tool.success)
      return [{ kind: EntryKind.Tool, text: toolLine(tool.data.name, tool.data.input) }];
    return [];
  });
}

/** A running subagent can leave a half-written last line; skip only that kind of failure. */
function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export function parseTranscript(raw: string): TranscriptEntry[] {
  const entries = raw.split('\n').flatMap((line) => {
    if (line.trim() === '') return [];
    const parsed = lineSchema.safeParse(parseLine(line));
    return parsed.success ? lineEntries(parsed.data.message.role, parsed.data.message.content) : [];
  });
  return entries.slice(-MAX_ENTRIES);
}

export async function subagentTranscript({
  agentId,
  subagentId,
}: RpcInput<typeof subagentTranscriptRpc>) {
  const dir = await findSubagentDir(agentId);
  if (dir === null) return { entries: [], finished: true };
  const [raw, meta] = await Promise.all([
    orNull(readFile(join(dir, `${subagentId}.jsonl`), 'utf8')),
    orNull(readSubagent(dir, `${subagentId}.meta.json`)),
  ]);
  return { entries: raw === null ? [] : parseTranscript(raw), finished: meta?.finished ?? true };
}
