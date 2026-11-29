import { expect, test } from 'bun:test';
import { EntryKind } from '../shared/subagents';
import { parseTranscript } from './transcript';

const lines = [
  { message: { role: 'user', content: 'Review PR 12' } },
  { attachment: { type: 'hook_success' } },
  {
    message: {
      role: 'assistant',
      content: [
        { type: 'text', text: 'Looking at the diff.' },
        { type: 'tool_use', name: 'Bash', input: { command: 'git diff main' } },
        { type: 'thinking', thinking: 'hidden' },
      ],
    },
  },
];

test('keeps prompts, replies and tool steps, skipping other lines and a partial last line', () => {
  const raw = `${lines.map((line) => JSON.stringify(line)).join('\n')}\n{"message":{"ro`;
  expect(parseTranscript(raw)).toEqual([
    { kind: EntryKind.Prompt, text: 'Review PR 12' },
    { kind: EntryKind.Text, text: 'Looking at the diff.' },
    { kind: EntryKind.Tool, text: 'Bash · git diff main' },
  ]);
});
