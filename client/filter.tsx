import { createContext, useMemo } from 'react';
import { TextInput, View } from 'react-native';
import type { PluginTheme, PluginWorkspaceSnapshot } from '@getpaseo/plugin';
import { useAgents } from '@getpaseo/plugin/client';
import { Icon } from '@getpaseo/plugin/client/ui';
import { IconButton } from './row';
import { filterStyles } from './filter-styles';
import { ICON_SIZE } from './styles';

const ESCAPE = 'Escape';

export interface Filter {
  matches: (workspace: PluginWorkspaceSnapshot) => boolean;
}

/** Null when the filter is empty: the tree then shows its normal, limited and nested view. */
export const FilterContext = createContext<Filter | null>(null);

/** Matches a workspace by its own name or the name of any agent in it. */
export function useFilter(query: string): Filter | null {
  const needle = query.trim().toLowerCase();
  // Grouped by workspace, so each group key is a workspace holding a matching agent.
  const byWorkspace = useAgents({
    where: (item) => needle !== '' && (item.title ?? '').toLowerCase().includes(needle),
    groupBy: (item) => item.workspace.key,
  });
  return useMemo(() => {
    if (needle === '') return null;
    const keys = new Set(byWorkspace.map((group) => group.key));
    return {
      matches: (workspace) =>
        (workspace.title ?? workspace.name).toLowerCase().includes(needle) ||
        keys.has(workspace.ref.key),
    };
  }, [needle, byWorkspace]);
}

interface BarProps {
  query: string;
  theme: PluginTheme;
  onChange: (query: string) => void;
}

/** A slim filter field at the top of the sidebar; Escape or the clear button empties it. */
export function FilterBar({ query, theme, onChange }: Readonly<BarProps>) {
  const { colors } = theme;
  return (
    <View style={filterStyles.bar}>
      <Icon name="Search" size={ICON_SIZE} color={colors.foregroundMuted} />
      <TextInput
        value={query}
        onChangeText={onChange}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === ESCAPE) onChange('');
        }}
        placeholder="Filter"
        placeholderTextColor={colors.foregroundMuted}
        accessibilityLabel="Filter workspaces and agents"
        style={[filterStyles.input, { color: colors.foreground }]}
      />
      {query !== '' && (
        <IconButton
          icon="X"
          label="Clear filter"
          theme={theme}
          onPress={() => {
            onChange('');
          }}
        />
      )}
    </View>
  );
}
