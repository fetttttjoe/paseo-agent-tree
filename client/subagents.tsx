import type { PluginTheme } from '@getpaseo/plugin';
import { useAgent, useRpc, type AgentRef } from '@getpaseo/plugin/client';
import { useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { listSubagentsRpc, type Subagent } from '../shared/subagents';
import { useClearedSubagents } from './cleared';
import { Row } from './row';
import { isActive } from './status';
import { styles } from './styles';

// Safety net only: file changes push updates right away (see live.ts).
const POLL_MS = 30_000;

interface SubagentRowProps {
  subagent: Subagent;
  theme: PluginTheme;
  /** Opens the subagent's conversation screen. */
  onPress: () => void;
}

export function SubagentRow({ subagent, theme, onPress }: Readonly<SubagentRowProps>) {
  const { colors } = theme;
  const tone = subagent.finished ? colors.foregroundMuted : colors.accent;
  return (
    <Row
      theme={theme}
      accessibilityRole="button"
      accessibilityLabel={`Subagent ${subagent.description}, ${subagent.finished ? 'done' : 'running'}`}
      onPress={onPress}
    >
      <View style={[styles.ring, { borderColor: tone }]} />
      <Text
        numberOfLines={1}
        style={[styles.label, styles.grow, { color: colors.foregroundMuted }]}
      >
        {subagent.description}
      </Text>
    </Row>
  );
}

/**
 * Claude Code Task subagents of an agent, polled while the agent or a subagent runs.
 * Running ones are always visible; finished ones only when `includeDone` (the open agent).
 */
export function useSubagents(reference: AgentRef, includeDone: boolean) {
  const status = useAgent(reference, (agent) => agent.status);
  const list = useRpc(listSubagentsRpc);
  const query = useQuery({
    queryKey: ['subagents', reference.key],
    queryFn: () => list({ agentId: reference.id }),
    refetchInterval: (current) => {
      const live = current.state.data?.subagents.some((item) => !item.finished) ?? false;
      return isActive(status) || live ? POLL_MS : false;
    },
  });
  const all = query.data?.subagents ?? [];
  const running = all.filter((item) => !item.finished);
  const cutoff = useClearedSubagents().clearedAt(reference.key);
  const done = all.filter((item) => item.finished && item.startedAt > cutoff);
  // The batch ignores "clear finished": it is the work since your last message, cleared or not.
  const batchStart = query.data?.batchStart ?? null;
  const batch =
    batchStart === null
      ? []
      : all
          .filter((item) => item.startedAt >= batchStart)
          .sort((a, b) => a.startedAt - b.startedAt);
  return {
    visible: includeDone ? [...running, ...done] : running,
    doneCount: done.length,
    batch,
    working: isActive(status) || running.length > 0,
  };
}
