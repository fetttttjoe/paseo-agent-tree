import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = await mkdtemp(join(tmpdir(), 'agent-tree-'));
process.env['PASEO_HOME'] = join(root, 'paseo');
process.env['CLAUDE_CONFIG_DIR'] = join(root, 'claude');
const { listSubagents } = await import('./subagents');

const agentDir = join(root, 'paseo', 'agents', 'group');
const subDir = join(root, 'claude', 'projects', '-work-my-app', 'session-1', 'subagents');
await mkdir(agentDir, { recursive: true });
await mkdir(subDir, { recursive: true });
await writeFile(
  join(agentDir, 'agent-1.json'),
  JSON.stringify({
    cwd: '/work/my.app',
    persistence: { sessionId: 'session-1' },
    lastUserMessageAt: '2026-11-28T10:00:00.000Z',
  }),
);
await writeFile(
  join(subDir, 'agent-a.meta.json'),
  JSON.stringify({ description: 'Review', agentType: 'Explore', finished: true }),
);
await writeFile(join(subDir, 'agent-b.meta.json'), JSON.stringify({ description: 'Fix' }));
await writeFile(join(subDir, 'agent-b.jsonl'), '{}');

afterAll(() => rm(root, { recursive: true }));

test('lists the Task subagents of a Paseo agent from its Claude session', async () => {
  const result = await listSubagents({ agentId: 'agent-1' });
  const { subagents } = result;
  const byId = new Map(subagents.map((item) => [item.id, item]));
  expect(subagents).toHaveLength(2);
  expect(byId.get('agent-a')).toMatchObject({ description: 'Review', finished: true });
  expect(byId.get('agent-b')).toMatchObject({ agentType: 'agent', finished: false });
  expect(result.batchStart).toBe(Date.parse('2026-11-28T10:00:00.000Z'));
});

test('returns no subagents for an unknown agent', async () => {
  expect(await listSubagents({ agentId: 'missing' })).toEqual({ subagents: [], batchStart: null });
});
