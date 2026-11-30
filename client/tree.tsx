import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import {
  useAgents,
  useProjects,
  useSettings,
  type PluginSidebarViewProps,
} from '@getpaseo/plugin/client';
import { collapsedWorkspaces } from '../shared/preferences';
import { dropdownStyles } from './dropdown-styles';
import { FilterBar, FilterContext, useFilter } from './filter';
import { useLiveUpdates } from './live';
import { MenuContext, type OpenMenu } from './menu-context';
import { shareNavigation, shareWaiting } from './navigation';
import { needsYou } from './status';
import { PinnedSection } from './pinned';
import { ProjectNode } from './project';
import { styles } from './styles';
import { onOutsidePress } from './web';

/** Feeds the "next agent that needs you" command with the current waiting list. */
function useShareWaiting(openAgentKey: string | null): void {
  const waiting = useAgents({
    where: (item) => needsYou(item) && item.ref.key !== openAgentKey,
    orderBy: ['lastActivityAt', 'asc'],
  });
  useEffect(() => {
    shareWaiting(waiting);
  }, [waiting]);
}

/** Collapsed project and workspace keys, saved per device so they survive app restarts. */
function useCollapsed() {
  const settings = useSettings(collapsedWorkspaces);
  const collapsed = settings.status === 'ready' ? settings.values.collapsed : [];
  const toggle = useCallback(
    (key: string) => {
      if (settings.status !== 'ready') return;
      const current = settings.values.collapsed;
      const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
      void settings.save({ collapsed: next }, settings.revision);
    },
    [settings],
  );
  return { collapsed, toggle };
}

function useOpenMenu(): OpenMenu {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    if (key === null) return undefined;
    return onOutsidePress(() => {
      setKey(null);
    });
  }, [key]);
  return useMemo(
    () => ({
      key,
      open: setKey,
      close: () => {
        setKey(null);
      },
    }),
    [key],
  );
}

export function AgentTree(view: Readonly<PluginSidebarViewProps>) {
  const projects = useProjects({ orderBy: 'displayName' });
  const { collapsed, toggle } = useCollapsed();
  const menu = useOpenMenu();
  useLiveUpdates();
  const { navigation } = view;
  useEffect(() => shareNavigation(navigation), [navigation]);
  useShareWaiting(view.active.agent?.key ?? null);
  const [query, setQuery] = useState('');
  const filter = useFilter(query);
  return (
    <FilterContext.Provider value={filter}>
      <MenuContext.Provider value={menu}>
        {/* Extra room at the bottom so a menu under the last row is not cut off. */}
        <ScrollView
          contentContainerStyle={[styles.list, menu.key !== null && dropdownStyles.menuRoom]}
        >
          {menu.key !== null && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              onPress={menu.close}
              style={[StyleSheet.absoluteFill, dropdownStyles.backdrop]}
            />
          )}
          <FilterBar query={query} theme={view.theme} onChange={setQuery} />
          <PinnedSection view={view} collapsed={collapsed} onToggle={toggle} />
          {projects.map((reference) => (
            <ProjectNode
              key={reference.key}
              reference={reference}
              view={view}
              collapsed={collapsed}
              onToggle={toggle}
            />
          ))}
        </ScrollView>
      </MenuContext.Provider>
    </FilterContext.Provider>
  );
}
