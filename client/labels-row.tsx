import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { PluginTheme } from '@getpaseo/plugin';
import { useWorkspaces } from '@getpaseo/plugin/client';
import { TextInput } from '@getpaseo/plugin/client/ui';
import { menuStyles } from './menu-styles';

interface LabelsProps {
  assigned: readonly string[];
  theme: PluginTheme;
  onChange: (label: string, assigned: boolean) => void;
}

/** Toggle chips for every label in use, plus a field to create one. */
export function LabelsRow({ assigned, theme, onChange }: Readonly<LabelsProps>) {
  const { colors } = theme;
  const groups = useWorkspaces({ groupBy: (item) => item.labels });
  const all = [...new Set([...groups.map((group) => group.key), ...assigned])].sort((a, b) =>
    a.localeCompare(b),
  );
  const [draft, setDraft] = useState('');
  const add = () => {
    const label = draft.trim();
    if (label === '') return;
    onChange(label, true);
    setDraft('');
  };
  return (
    <View style={menuStyles.section}>
      <Text style={[menuStyles.sectionTitle, { color: colors.foregroundMuted }]}>Labels</Text>
      <View style={menuStyles.chips}>
        {all.map((label) => {
          const on = assigned.includes(label);
          return (
            <Pressable
              key={label}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => {
                onChange(label, !on);
              }}
              style={[menuStyles.chip, { borderColor: on ? colors.accent : colors.border }]}
            >
              <Text style={{ color: on ? colors.accent : colors.foregroundMuted }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        placeholder="New label"
      />
    </View>
  );
}
