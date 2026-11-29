import { useCallback, useContext, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  useAgent,
  useAgents,
  type AgentRef,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from '@getpaseo/plugin/client';
import type { PluginAgentSnapshot } from '@getpaseo/plugin';
import { ScreenId, ScreenOpener } from './opener';
import { Row } from './row';
import { agentDotColor, isShown } from './status';
import { styles } from './styles';
import { SubagentRow, useSubagents } from './subagents';

export interface AgentProps {
  reference: AgentRef;
  workspace: WorkspaceRef;
  view: PluginSidebarViewProps;
}

function AgentRow({ reference, view, doneCount }: Readonly<AgentProps & { doneCount: number }>) {
  const agent = useAgent(reference);
  const { navigation, active, theme } = view;
  const { colors } = theme;
  const open = useCallback(() => {
    navigation.openAgent(reference);
  }, [navigation, reference]);
  if (!agent) return null;
  const name = agent.title ?? agent.provider;
  const selected = active.agent?.key === reference.key;
  return (
    <Row
      theme={theme}
      selected={selected}
      accessibilityRole="button"
      accessibilityLabel={`Open agent ${name}, ${agent.status}`}
      onPress={open}
    >
      <View style={[styles.dot, { backgroundColor: agentDotColor(agent, colors) }]} />
      <Text numberOfLines={1} style={[styles.label, styles.grow, { color: colors.foreground }]}>
        {name}
      </Text>
      {doneCount > 0 && (
        <Text style={[styles.badge, { color: colors.foregroundMuted }]}>
          {`✓ ${String(doneCount)}`}
        </Text>
      )}
    </Row>
  );
}

/** Task subagents and spawned agents of one agent, as a list of nodes. */
export function useAgentChildren({ reference, workspace, view }: AgentProps, open: boolean) {
  const { visible, doneCount } = useSubagents(reference, open);
  const openScreen = useContext(ScreenOpener);
  const spawned = useAgents({
    where: (item) =>
      item.parentAgent?.key === reference.key &&
      item.workspace.key === workspace.key &&
      isShown(item),
    orderBy: 'createdAt',
  });
  const nodes: ReactNode[] = [
    ...visible.map((item) => (
      <SubagentRow
        key={item.id}
        subagent={item}
        theme={view.theme}
        onPress={() => {
          openScreen({
            screenId: ScreenId.Subagent,
            params: { agentId: reference.id, subagentId: item.id, title: item.description },
          });
        }}
      />
    )),
    ...spawned.map((child) => (
      <AgentBranch key={child.key} reference={child} workspace={workspace} view={view} />
    )),
  ];
  return { nodes, doneCount };
}

export function AgentBranch(props: Readonly<AgentProps>) {
  const open = props.view.active.agent?.key === props.reference.key;
  const { nodes, doneCount } = useAgentChildren(props, open);
  const guide = { borderLeftColor: props.view.theme.colors.border };
  return (
    <View>
      <AgentRow {...props} doneCount={doneCount} />
      {nodes.length > 0 && <View style={[styles.branch, guide]}>{nodes}</View>}
    </View>
  );
}

/** Top-level agents of a workspace: shown agents whose parent is not shown in it. */
export function useRootAgents(workspace: WorkspaceRef) {
  const inWorkspace = (item: PluginAgentSnapshot) =>
    item.workspace.key === workspace.key && isShown(item);
  const shown = new Set(useAgents({ where: inWorkspace }).map((ref) => ref.key));
  return useAgents({
    where: (item) =>
      inWorkspace(item) && !(item.parentAgent !== null && shown.has(item.parentAgent.key)),
    orderBy: 'createdAt',
  });
}
