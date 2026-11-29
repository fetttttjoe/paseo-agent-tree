import { Text, View } from 'react-native';
import type { PluginTheme } from '@getpaseo/plugin';
import { useAgents, useRpc, type WorkspaceRef } from '@getpaseo/plugin/client';
import { useQuery } from '@tanstack/react-query';
import {
  progressSummaryRpc,
  SegmentState,
  type ProgressSummary,
  type Segment,
} from '../shared/progress';
import { progressStyles } from './progress-styles';
import { styles } from './styles';

// Safety net only: plan changes push updates right away (see live.ts); this also ages the timers.
const POLL_MS = 120_000;

/** "~45m", "~2h", "~2.5h": rough on purpose, estimates are not precise. */
export function formatLeft(minutes: number): string {
  if (minutes < 60) return `~${String(Math.max(5, Math.round(minutes / 5) * 5))}m`;
  return `~${String(Math.round(minutes / 30) / 2)}h`;
}

function describe(summary: ProgressSummary): string {
  const percent = Math.round(summary.done * 100);
  const state = summary.attention ? ', needs attention' : '';
  const running = summary.segments.find((segment) => segment.state === SegmentState.Running);
  const through = running ? `, about ${String(Math.round(running.progress * 100))}% through` : '';
  const step = running?.overrun === true ? `${through}, overrunning its estimate` : through;
  return `Step ${String(summary.step)} of ${String(summary.steps)}${step}, ${String(percent)}% done overall, about ${formatLeft(summary.minutesLeft)} left${state}`;
}

/**
 * The active Progress plan of a workspace's worktree, or null. Several workspaces can share one
 * checkout, so only the workspace holding the agent that started the plan shows it.
 */
export function useProgress(directory: string, workspace: WorkspaceRef) {
  const read = useRpc(progressSummaryRpc);
  const query = useQuery({
    queryKey: ['progress', directory],
    queryFn: () => read({ directory }),
    refetchInterval: POLL_MS,
  });
  const summary = query.data?.summary ?? null;
  const owner = summary?.agentId ?? null;
  const owners = useAgents({
    where: (item) => item.id === owner && item.workspace.key === workspace.key,
  });
  return summary && (owner === null || owners.length > 0) ? summary : null;
}

/** Time left as small muted text; the row shows the bar. Nothing without an active plan. */
export function ProgressLabel({
  summary,
  theme,
}: Readonly<{ summary: ProgressSummary; theme: PluginTheme }>) {
  return (
    <Text
      accessibilityLabel={describe(summary)}
      style={[styles.badge, { color: theme.colors.foregroundMuted }]}
    >
      {formatLeft(summary.minutesLeft)}
    </Text>
  );
}

interface SegmentProps {
  segment: Segment;
  theme: PluginTheme;
  attention: boolean;
}

function SegmentBar({ segment, theme, attention }: Readonly<SegmentProps>) {
  const { colors } = theme;
  const flex = { flex: segment.share };
  if (segment.state === SegmentState.Running) {
    const warn = attention || segment.overrun;
    const tint = { backgroundColor: warn ? colors.statusWarning : colors.accent };
    return (
      <View style={[progressStyles.segment, flex]}>
        <View style={[tint, progressStyles.running, { flex: segment.progress }]} />
        <View style={[tint, progressStyles.runningRest, { flex: 1 - segment.progress }]} />
      </View>
    );
  }
  const fill: Record<Exclude<SegmentState, SegmentState.Running>, string> = {
    [SegmentState.Done]: colors.accent,
    [SegmentState.Blocked]: colors.statusWarning,
    [SegmentState.Open]: colors.border,
  };
  return <View style={[progressStyles.segment, flex, { backgroundColor: fill[segment.state] }]} />;
}

/**
 * The plan as a segmented line, like the Progress panel: one segment per step, as wide as its
 * estimate. Done is solid, the running step lighter and filling with time spent, the rest dim.
 * A running step turns amber when it is blocked on you or far past its estimate.
 */
export function ProgressBar({
  summary,
  theme,
}: Readonly<{ summary: ProgressSummary; theme: PluginTheme }>) {
  return (
    <View pointerEvents="none" style={progressStyles.track}>
      {summary.segments.map((segment, index) => (
        // Segments follow the plan order and carry no ids.
        <SegmentBar key={index} segment={segment} theme={theme} attention={summary.attention} />
      ))}
    </View>
  );
}
