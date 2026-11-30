import { useCallback, useContext, useState } from 'react';
import { Text, View } from 'react-native';
import type { PluginWorkspaceSnapshot } from '@getpaseo/plugin';
import { Icon } from '@getpaseo/plugin/client/ui';
import {
  useProject,
  useWorkspaces,
  type PluginSidebarViewProps,
  type ProjectRef,
  type WorkspaceRef,
} from '@getpaseo/plugin/client';
import { FilterContext } from './filter';
import { LIFTED, MenuContext } from './menu-context';
import { IconButton, Row } from './row';
import { isBusy } from './status';
import { ICON_SIZE, styles } from './styles';
import { WorkspaceNode } from './workspace';

const RECENT_LIMIT = 5;

interface ProjectProps {
  reference: ProjectRef;
  view: PluginSidebarViewProps;
  collapsed: readonly string[];
  onToggle: (key: string) => void;
}

function recency(item: PluginWorkspaceSnapshot): string {
  return item.lastPromptAt ?? item.createdAt ?? '';
}

/** Unpinned top-level workspaces: the latest few plus every busy or open one; the rest behind "more". */
function useVisibleWorkspaces(project: ProjectRef, active: WorkspaceRef | null) {
  const filter = useContext(FilterContext);
  const inProject = (item: PluginWorkspaceSnapshot) => item.project.key === project.key;
  const keys = new Set(useWorkspaces({ where: inProject }).map((ref) => ref.key));
  // Worker workspaces nest under the workspace whose agent created them; a filter lists every
  // match flat instead.
  const topLevel = (item: PluginWorkspaceSnapshot) =>
    item.pinnedAt === null &&
    !(item.parentWorkspace !== null && keys.has(item.parentWorkspace.key));
  const all = useWorkspaces({
    where: (item) => inProject(item) && (filter ? filter.matches(item) : topLevel(item)),
    orderBy: (a, b) => recency(b).localeCompare(recency(a)),
  });
  const important = new Set(
    useWorkspaces({
      where: (item) => inProject(item) && isBusy(item.indicator),
    }).map((ref) => ref.key),
  );
  const visible = filter
    ? all
    : all.filter(
        (ref, index) => index < RECENT_LIMIT || important.has(ref.key) || ref.key === active?.key,
      );
  return { all, visible, total: filter ? all.length : keys.size };
}

function ProjectHeading(props: Readonly<ProjectProps & { title: string; folded: boolean }>) {
  const { reference, view, onToggle, title, folded } = props;
  const toggle = useCallback(() => {
    onToggle(reference.key);
  }, [onToggle, reference.key]);
  const create = useCallback(() => {
    view.navigation.openProject(reference);
  }, [view.navigation, reference]);
  const { theme } = view;
  return (
    <Row
      theme={theme}
      accessibilityRole="button"
      accessibilityLabel={`${folded ? 'Expand' : 'Collapse'} project ${title}`}
      onPress={toggle}
    >
      <Text numberOfLines={1} style={[styles.heading, { color: theme.colors.foregroundMuted }]}>
        {title}
      </Text>
      {folded && <Icon name="ChevronRight" size={ICON_SIZE} color={theme.colors.foregroundMuted} />}
      <View style={styles.grow} />
      <IconButton icon="Plus" label={`New workspace in ${title}`} theme={theme} onPress={create} />
    </Row>
  );
}

export function ProjectNode(props: Readonly<ProjectProps>) {
  const { reference, view, collapsed, onToggle } = props;
  const project = useProject(reference);
  const menu = useContext(MenuContext);
  const [showAll, setShowAll] = useState(false);
  const toggleAll = useCallback(() => {
    setShowAll((open) => !open);
  }, []);
  const { all, visible, total } = useVisibleWorkspaces(reference, view.active.workspace);
  // Keep a project whose workspaces are all pinned: its row owns the new-workspace button.
  if (!project || total === 0) return null;
  const folded = collapsed.includes(reference.key);
  const shown = showAll ? all : visible;
  const hidden = all.length - visible.length;
  const muted = { color: view.theme.colors.foregroundMuted };
  const lifted = menu.key !== null && shown.some((ref) => ref.key === menu.key);
  return (
    <View style={[styles.section, lifted && LIFTED]}>
      <ProjectHeading {...props} title={project.displayName} folded={folded} />
      {!folded &&
        shown.map((workspace) => (
          <WorkspaceNode
            key={workspace.key}
            reference={workspace}
            view={view}
            collapsed={collapsed.includes(workspace.key)}
            collapsedKeys={collapsed}
            onToggle={onToggle}
          />
        ))}
      {!folded && hidden > 0 && (
        <Row theme={view.theme} accessibilityRole="button" onPress={toggleAll}>
          <Text style={[styles.more, muted]}>
            {showAll ? 'Show less' : `${String(hidden)} more`}
          </Text>
        </Row>
      )}
    </View>
  );
}
