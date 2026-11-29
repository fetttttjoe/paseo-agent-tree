import { expect, test } from 'bun:test';
import type { PluginSessionOpenRequest } from '@getpaseo/plugin/server';
import { LEAD_INSTRUCTIONS, swarmInstructions, WORKER_INSTRUCTIONS } from './instructions';

const base: PluginSessionOpenRequest = {
  agentId: 'a1',
  workspaceId: 'w1',
  provider: 'claude',
  cwd: '/work',
  reason: 'create',
  purpose: 'interactive',
  title: null,
  background: false,
  labels: {},
  metadata: {},
  tools: [],
  env: {},
  mcpServers: {},
};

test('top-level agents get lead instructions, after existing ones', () => {
  const result = swarmInstructions({ ...base, appendSystemPrompt: ['house rules'] });
  expect(result.appendSystemPrompt).toEqual(['house rules', LEAD_INSTRUCTIONS]);
});

test('agents started by another agent get worker instructions', () => {
  const result = swarmInstructions({ ...base, labels: { 'paseo.parent-agent-id': 'lead' } });
  expect(result.appendSystemPrompt).toEqual([WORKER_INSTRUCTIONS]);
});

test('background helpers and history opens are left alone', () => {
  expect(swarmInstructions({ ...base, background: true })).toEqual({ ...base, background: true });
  expect(swarmInstructions({ ...base, purpose: 'history' }).appendSystemPrompt).toBeUndefined();
});
