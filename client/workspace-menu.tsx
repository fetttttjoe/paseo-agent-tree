import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  useWorkspace,
  type PluginSidebarViewProps,
  type WorkspaceRef,
} from '@getpaseo/plugin/client';
import { Modal, TextInput } from '@getpaseo/plugin/client/ui';
import { LabelsRow } from './labels-row';
import { menuStyles } from './menu-styles';
import { useWorkspaceActions } from './workspace-actions';

interface MenuProps {
  reference: WorkspaceRef;
  view: PluginSidebarViewProps;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  color: string;
  disabled: boolean;
}

function MenuButton({ label, onPress, color, disabled }: Readonly<ButtonProps>) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={menuStyles.button}
    >
      <Text style={[menuStyles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

function RenameRow(
  props: Readonly<{
    title: string;
    color: string;
    busy: boolean;
    onRename: (name: string) => void;
  }>,
) {
  const [name, setName] = useState(props.title);
  const submit = () => {
    props.onRename(name);
  };
  return (
    <View style={menuStyles.renameRow}>
      <TextInput
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        style={menuStyles.input}
      />
      <MenuButton label="Rename" onPress={submit} color={props.color} disabled={props.busy} />
    </View>
  );
}

/** The old sidebar's workspace menu, minus what plugins cannot do (read state, multi-select). */
export function WorkspaceMenu({ reference, view, open, onOpenChange }: Readonly<MenuProps>) {
  const workspace = useWorkspace(reference);
  const { colors } = view.theme;
  const [confirmArchive, setConfirmArchive] = useState(false);
  const actions = useWorkspaceActions(reference, () => {
    onOpenChange(false);
  });
  if (!workspace) return null;
  const title = workspace.title ?? workspace.name;
  const pinned = workspace.pinnedAt !== null;
  const { busy } = actions;
  const item = (label: string, onPress: () => void, color = colors.foreground) => (
    <MenuButton label={label} onPress={onPress} color={color} disabled={busy} />
  );
  const { branch, directory } = workspace;
  return (
    <Modal title={title} open={open} onOpenChange={onOpenChange}>
      <Modal.Content>
        <RenameRow title={title} color={colors.accent} busy={busy} onRename={actions.rename} />
        {item(pinned ? 'Unpin' : 'Pin', () => {
          actions.setPinned(!pinned);
        })}
        {item('Copy path', () => {
          actions.copy(directory, 'path');
        })}
        {branch !== null &&
          item('Copy branch name', () => {
            actions.copy(branch, 'branch name');
          })}
        {item('Open in file manager', () => {
          actions.openFolder(directory);
        })}
        <LabelsRow assigned={workspace.labels} theme={view.theme} onChange={actions.setLabel} />
        <View style={[menuStyles.divider, { backgroundColor: colors.border }]} />
        {item(
          confirmArchive ? 'Tap again to archive' : 'Archive',
          () => {
            if (confirmArchive) actions.archive();
            else setConfirmArchive(true);
          },
          colors.statusDanger,
        )}
      </Modal.Content>
    </Modal>
  );
}
