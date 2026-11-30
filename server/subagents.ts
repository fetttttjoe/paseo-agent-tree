import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { RpcInput } from '@getpaseo/plugin';
import { z } from 'zod';
import type { listSubagentsRpc, Subagent } from '../shared/subagents';

enum FsError {
  Missing = 'ENOENT',
}

const META_SUFFIX = '.meta.json';
const paseoHome = () => process.env['PASEO_HOME'] ?? join(homedir(), '.paseo');
export const claudeHome = () => process.env['CLAUDE_CONFIG_DIR'] ?? join(homedir(), '.claude');

// shortcut: reads Paseo's and Claude Code's on-disk formats (no public API exposes the Claude
// session id or Task subagents), update the schemas if either app changes its storage.
const agentRecordSchema = z.object({
  cwd: z.string(),
  persistence: z.object({ sessionId: z.string() }).nullish(),
  lastUserMessageAt: z.string().nullish(),
});
const metaSchema = z.object({
  description: z.string().default(''),
  agentType: z.string().default('agent'),
  finished: z.boolean().default(false),
});

function isMissing(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === FsError.Missing;
}

/** Runs a read and maps "file or folder does not exist" to null; other errors propagate. */
export async function orNull<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

/** Claude Code names a project folder after its cwd with every non-alphanumeric char as "-". */
function projectDirName(cwd: string): string {
  return cwd.replace(/[^a-zA-Z0-9]/g, '-');
}

interface AgentSession {
  dir: string;
  /** When the user last wrote to the agent: subagents started since then form the current batch. */
  batchStart: number | null;
}

async function findAgentSession(agentId: string): Promise<AgentSession | null> {
  const root = join(paseoHome(), 'agents');
  const groups = (await orNull(readdir(root))) ?? [];
  const records = await Promise.all(
    groups.map((group) => orNull(readFile(join(root, group, `${agentId}.json`), 'utf8'))),
  );
  const raw = records.find((record) => record !== null);
  if (raw === undefined) return null;
  const record = agentRecordSchema.parse(JSON.parse(raw));
  if (!record.persistence) return null;
  const project = projectDirName(record.cwd);
  const lastMessage = record.lastUserMessageAt ? Date.parse(record.lastUserMessageAt) : NaN;
  return {
    dir: join(claudeHome(), 'projects', project, record.persistence.sessionId, 'subagents'),
    batchStart: Number.isNaN(lastMessage) ? null : lastMessage,
  };
}

export async function findSubagentDir(agentId: string): Promise<string | null> {
  return (await findAgentSession(agentId))?.dir ?? null;
}

export async function readSubagent(dir: string, file: string): Promise<Subagent | null> {
  const path = join(dir, file);
  const [raw, info] = await Promise.all([readFile(path, 'utf8'), stat(path)]);
  const meta = metaSchema.safeParse(JSON.parse(raw));
  if (!meta.success) {
    console.error(`Skipping ${path}: ${meta.error.message}`);
    return null;
  }
  return { id: file.slice(0, -META_SUFFIX.length), ...meta.data, startedAt: info.birthtimeMs };
}

export async function listSubagents({ agentId }: RpcInput<typeof listSubagentsRpc>) {
  const session = await findAgentSession(agentId);
  const dir = session?.dir ?? null;
  const files = dir === null ? [] : ((await orNull(readdir(dir))) ?? []);
  const metas = files.filter((file) => file.endsWith(META_SUFFIX));
  const all = await Promise.all(metas.map((file) => readSubagent(dir ?? '', file)));
  const subagents = all.filter((item) => item !== null).sort((a, b) => b.startedAt - a.startedAt);
  return { subagents, batchStart: session?.batchStart ?? null };
}
