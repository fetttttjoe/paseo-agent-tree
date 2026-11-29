import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import type { PluginTheme } from '@getpaseo/plugin';
import { Icon } from '@getpaseo/plugin/client/ui';
import { ICON_SIZE, styles } from './styles';

interface RowProps extends Omit<PressableProps, 'style' | 'children'> {
  theme: PluginTheme;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** A sidebar row with Paseo's hover, press and selected backgrounds. */
export function Row({
  theme,
  selected = false,
  style,
  children,
  ...pressable
}: Readonly<RowProps>) {
  const [hovered, setHovered] = useState(false);
  const { colors } = theme;
  return (
    <Pressable
      {...pressable}
      onHoverIn={() => {
        setHovered(true);
      }}
      onHoverOut={() => {
        setHovered(false);
      }}
      style={({ pressed }) => [
        styles.row,
        style,
        (selected || pressed) && { backgroundColor: colors.surface2 },
        hovered && !selected && !pressed && { backgroundColor: colors.surface1 },
      ]}
    >
      {children}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: string;
  label: string;
  theme: PluginTheme;
  onPress: () => void;
  testID?: string;
}

/** A small Lucide icon button for trailing row actions. */
export function IconButton({ icon, label, theme, onPress, testID }: Readonly<IconButtonProps>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={styles.iconButton}
      {...(testID === undefined ? {} : { testID })}
    >
      <Icon name={icon} size={ICON_SIZE} color={theme.colors.foregroundMuted} />
    </Pressable>
  );
}
