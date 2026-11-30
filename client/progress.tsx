import { Text, View } from 'react-native';
import type { PluginTheme } from '@getpaseo/plugin';
import { useAgents, useRpc, type WorkspaceRef } from '@getpaseo/plugin/client';
import { useQuery } from '@tanstack/react-query';
import { progressSummaryRpc, SegmentState, type Segment } from '../shared/progress';
import type { BarModel } from './bar-model';
import { progressStyles } from './progress-styles';
import { styles } from './styles';

// Safety net only: plan changes push updates right away (see live.ts); this also ages the timers.
const POLL_MS = 120_000;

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
export function ProgressLabel({ bar, theme }: Readonly<{ bar: BarModel; theme: PluginTheme }>) {
  return (
    <Text
      accessibilityLabel={bar.description}
      style={[styles.badge, { color: theme.colors.foregroundMuted }]}
    >
      {bar.label}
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
  // Open is muted text at low opacity, not `border`: that grey matches a selected row and vanished.
  const fill: Record<Exclude<SegmentState, SegmentState.Running>, string> = {
    [SegmentState.Done]: colors.accent,
    [SegmentState.Blocked]: colors.statusWarning,
    [SegmentState.Open]: colors.foregroundMuted,
  };
  const open = segment.state === SegmentState.Open ? progressStyles.open : null;
  return (
    <View style={[progressStyles.segment, flex, open, { backgroundColor: fill[segment.state] }]} />
  );
}

/**
 * The plan as a segmented line, like the Progress panel: one segment per step, as wide as its
 * estimate. Done is solid, the running step lighter and filling with time spent, the rest dim.
 * A running step turns amber when it is blocked on you or far past its estimate.
 */
export function ProgressBar({ bar, theme }: Readonly<{ bar: BarModel; theme: PluginTheme }>) {
  return (
    <View pointerEvents="none" style={progressStyles.track}>
      {bar.segments.map((segment, index) => (
        // Segments follow the plan order and carry no ids.
        <SegmentBar key={index} segment={segment} theme={theme} attention={bar.attention} />
      ))}
    </View>
  );
}
