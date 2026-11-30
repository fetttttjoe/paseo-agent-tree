import { useContext } from 'react';
import { Text, View } from 'react-native';
import { useWorkspaces, type PluginSidebarViewProps } from '@getpaseo/plugin/client';
import { FilterContext } from './filter';
import { LIFTED, MenuContext } from './menu-context';
import { styles } from './styles';
import { WorkspaceNode } from './workspace';

interface PinnedProps {
  view: PluginSidebarViewProps;
  collapsed: readonly string[];
  onToggle: (key: string) => void;
}

/** Pinned workspaces from every project, hoisted to the top like Paseo's own sidebar. */
export function PinnedSection({ view, collapsed, onToggle }: Readonly<PinnedProps>) {
  const menu = useContext(MenuContext);
  const filter = useContext(FilterContext);
  const pinned = useWorkspaces({
    where: (item) => item.pinnedAt !== null && (filter === null || filter.matches(item)),
    // Most recently pinned first.
    orderBy: (a, b) => (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? ''),
  });
  if (pinned.length === 0) return null;
  const lifted = menu.key !== null && pinned.some((ref) => ref.key === menu.key);
  return (
    <View style={[styles.section, lifted && LIFTED]}>
      <View style={styles.sectionHeader}>
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: view.theme.colors.foregroundMuted }]}
        >
          Pinned
        </Text>
      </View>
      {pinned.map((workspace) => (
        <WorkspaceNode
          key={workspace.key}
          reference={workspace}
          view={view}
          collapsed={collapsed.includes(workspace.key)}
          collapsedKeys={collapsed}
          onToggle={onToggle}
        />
      ))}
    </View>
  );
}
