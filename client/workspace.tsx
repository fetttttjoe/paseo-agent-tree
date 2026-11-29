import { useCallback, useContext, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { WorkspaceIndicator } from '@getpaseo/plugin';
import {
  useWorkspace,
  useWorkspaces,
  type AgentRef,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from '@getpaseo/plugin/client';
import { AgentBranch, useAgentChildren, useRootAgents } from './agents';
import { ProgressBar, ProgressLabel, useProgress } from './progress';
import { IconButton, Row } from './row';
import { workspaceDotColor } from './status';
import { contextMenuProps, MENU_TEST_ID } from './web';
import { floatingMenus, LIFTED, MenuContext } from './menu-context';
import { WorkspaceDropdown } from './workspace-dropdown';
import { WorkspaceMenu } from './workspace-menu';
import { styles } from './styles';

interface WorkspaceProps {
  reference: WorkspaceRef;
  view: PluginSidebarViewProps;
  collapsed: boolean;
  collapsedKeys: readonly string[];
  onToggle: (key: string) => void;
}

interface HeaderProps extends WorkspaceProps {
  title: string;
  indicator: WorkspaceIndicator;
  childCount: number;
  directory: string;
}

type Colors = PluginSidebarViewProps['theme']['colors'];

interface ActionsProps {
  title: string;
  theme: PluginSidebarViewProps['theme'];
  expandable: boolean;
  collapsed: boolean;
  selected: boolean;
  onToggle: () => void;
  onMenu: () => void;
}

/** Trailing controls: the actions button on the open workspace, then the fold chevron. */
function RowActions({
  title,
  theme,
  expandable,
  collapsed,
  selected,
  ...on
}: Readonly<ActionsProps>) {
  return (
    <>
      {selected && (
        <IconButton
          icon="Ellipsis"
          label={`Actions for ${title}`}
          theme={theme}
          onPress={on.onMenu}
          testID={`${MENU_TEST_ID}-toggle`}
        />
      )}
      {expandable && (
        <IconButton
          icon={collapsed ? 'ChevronRight' : 'ChevronDown'}
          label={`${collapsed ? 'Expand' : 'Collapse'} ${title}`}
          theme={theme}
          onPress={on.onToggle}
        />
      )}
    </>
  );
}

/** Desktop: the floating card (one open at a time). Phones: the dialog. */
function useRowMenu(key: string) {
  const menu = useContext(MenuContext);
  const [dialogOpen, setDialogOpen] = useState(false);
  const showMenu = useCallback(() => {
    if (!floatingMenus) setDialogOpen(true);
    else if (menu.key === key) menu.close();
    else menu.open(key);
  }, [menu, key]);
  return { menu, floating: floatingMenus && menu.key === key, dialogOpen, setDialogOpen, showMenu };
}

function WorkspaceTitle(
  props: Readonly<{ title: string; indicator: WorkspaceIndicator; colors: Colors }>,
) {
  const dot = { backgroundColor: workspaceDotColor(props.indicator, props.colors) };
  return (
    <>
      <View style={[styles.dot, dot]} />
      <Text
        numberOfLines={1}
        style={[styles.title, styles.grow, { color: props.colors.foreground }]}
      >
        {props.title}
      </Text>
    </>
  );
}

function WorkspaceHeader({ reference, view, collapsed, onToggle, ...info }: Readonly<HeaderProps>) {
  const { navigation, active, theme } = view;
  const { colors } = theme;
  const { menu, floating, dialogOpen, setDialogOpen, showMenu } = useRowMenu(reference.key);
  const open = useCallback(() => {
    navigation.openWorkspace(reference);
  }, [navigation, reference]);
  const toggle = useCallback(() => {
    onToggle(reference.key);
  }, [onToggle, reference.key]);
  const selected = active.workspace?.key === reference.key;
  const progress = useProgress(info.directory, reference);
  return (
    <View style={floating && LIFTED}>
      <Row
        theme={theme}
        selected={selected}
        accessibilityRole="button"
        accessibilityLabel={`Open ${info.title}. Right-click or long press for actions`}
        onPress={open}
        onLongPress={showMenu}
        {...contextMenuProps(showMenu)}
        style={styles.workspaceRow}
      >
        <WorkspaceTitle title={info.title} indicator={info.indicator} colors={colors} />
        {progress && <ProgressLabel summary={progress} theme={theme} />}
        <RowActions
          title={info.title}
          theme={theme}
          expandable={info.childCount > 0}
          collapsed={collapsed}
          selected={selected}
          onToggle={toggle}
          onMenu={showMenu}
        />
        {dialogOpen && (
          <WorkspaceMenu
            reference={reference}
            view={view}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          />
        )}
        {progress && <ProgressBar summary={progress} theme={theme} />}
      </Row>
      {floating && <WorkspaceDropdown reference={reference} theme={theme} onClose={menu.close} />}
    </View>
  );
}

/** Worker workspaces created by this workspace's agents, nested as children. */
function useChildWorkspaces({
  reference,
  view,
  collapsedKeys,
  onToggle,
}: Readonly<WorkspaceProps>) {
  const children = useWorkspaces({
    // Pinned children live in the Pinned section instead.
    where: (item) => item.parentWorkspace?.key === reference.key && item.pinnedAt === null,
    orderBy: 'createdAt',
  });
  const nodes = children.map((child) => (
    <WorkspaceNode
      key={child.key}
      reference={child}
      view={view}
      collapsed={collapsedKeys.includes(child.key)}
      collapsedKeys={collapsedKeys}
      onToggle={onToggle}
    />
  ));
  return { keys: children.map((child) => child.key), nodes };
}

function Shell(props: Readonly<WorkspaceProps & { nodes: ReactNode[] }>) {
  const { reference, view, collapsed } = props;
  const workspace = useWorkspace(reference);
  const menu = useContext(MenuContext);
  const childWorkspaces = useChildWorkspaces(props);
  if (!workspace) return null;
  const nodes = [...props.nodes, ...childWorkspaces.nodes];
  const childMenuOpen = menu.key !== null && childWorkspaces.keys.includes(menu.key);
  const guide = { borderLeftColor: view.theme.colors.border };
  return (
    <View style={(menu.key === reference.key || childMenuOpen) && LIFTED}>
      <WorkspaceHeader
        {...props}
        title={workspace.title ?? workspace.name}
        indicator={workspace.indicator}
        directory={workspace.directory}
        childCount={nodes.length}
      />
      {!collapsed && nodes.length > 0 && <View style={[styles.branch, guide]}>{nodes}</View>}
    </View>
  );
}

/** One agent: its row would repeat the workspace title, so show only its children. */
function SoloWorkspace(props: Readonly<WorkspaceProps & { agent: AgentRef }>) {
  const { agent, reference, view } = props;
  const agentProps = { reference: agent, workspace: reference, view };
  const { nodes } = useAgentChildren(agentProps, view.active.workspace?.key === reference.key);
  return <Shell {...props} nodes={nodes} />;
}

export function WorkspaceNode(props: Readonly<WorkspaceProps>) {
  const { reference, view } = props;
  const roots = useRootAgents(reference);
  const [only] = roots;
  if (roots.length === 1 && only !== undefined) return <SoloWorkspace {...props} agent={only} />;
  const nodes = roots.map((agent) => (
    <AgentBranch key={agent.key} reference={agent} workspace={reference} view={view} />
  ));
  return <Shell {...props} nodes={nodes} />;
}
