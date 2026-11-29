import { useState } from 'react';
import { Text, View } from 'react-native';
import type { PluginTheme, PluginWorkspaceSnapshot } from '@getpaseo/plugin';
import { useAgents, useWorkspace, type WorkspaceRef } from '@getpaseo/plugin/client';
import { Icon, TextInput, useToast } from '@getpaseo/plugin/client/ui';
import { useClearedSubagents } from './cleared';
import { dropdownStyles } from './dropdown-styles';
import { LabelsRow } from './labels-row';
import { Row } from './row';
import { ICON_SIZE } from './styles';
import { MENU_TEST_ID } from './web';
import { useWorkspaceActions } from './workspace-actions';

enum Page {
  Main = 'main',
  Rename = 'rename',
  Labels = 'labels',
}

interface ItemProps {
  label: string;
  icon: string;
  onPress: () => void;
  theme: PluginTheme;
  /** Text and icon colour; defaults to the foreground. */
  color?: string;
  /** Opens a second step inside the card. */
  submenu?: boolean;
}

/** A menu item like Paseo's: leading Lucide icon, label, optional submenu chevron. */
function Item({ label, icon, onPress, theme, color, submenu = false }: Readonly<ItemProps>) {
  const tint = color ?? theme.colors.foreground;
  const muted = theme.colors.foregroundMuted;
  return (
    <Row theme={theme} accessibilityRole="menuitem" onPress={onPress} style={dropdownStyles.item}>
      <Icon name={icon} size={ICON_SIZE} color={color ?? muted} />
      <Text numberOfLines={1} style={[dropdownStyles.itemText, { color: tint }]}>
        {label}
      </Text>
      {submenu && <Icon name="ChevronRight" size={ICON_SIZE} color={muted} />}
    </Row>
  );
}

function Divider({ theme }: Readonly<{ theme: PluginTheme }>) {
  return <View style={[dropdownStyles.divider, { backgroundColor: theme.colors.border }]} />;
}

interface StepProps {
  title: string;
  theme: PluginTheme;
  onBack: () => void;
}

function Back({ title, theme, onBack }: Readonly<StepProps>) {
  return (
    <Item
      label={title}
      icon="ChevronLeft"
      onPress={onBack}
      theme={theme}
      color={theme.colors.foregroundMuted}
    />
  );
}

function RenamePage(
  props: Readonly<StepProps & { name: string; onRename: (name: string) => void }>,
) {
  const [name, setName] = useState(props.name);
  return (
    <View style={dropdownStyles.page}>
      <Back title={props.title} theme={props.theme} onBack={props.onBack} />
      <TextInput
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={() => {
          props.onRename(name);
        }}
      />
    </View>
  );
}

interface CardProps {
  reference: WorkspaceRef;
  theme: PluginTheme;
  onClose: () => void;
}

/** Hides the finished subagents of every agent in the workspace, then closes the menu. */
function useClearFinished(reference: WorkspaceRef, onClose: () => void) {
  const agents = useAgents({ where: (item) => item.workspace.key === reference.key });
  const { clear } = useClearedSubagents();
  const toast = useToast();
  return () => {
    clear(agents.map((agent) => agent.key)).then(onClose, (error: unknown) => {
      toast.error(error instanceof Error ? error.message : String(error));
    });
  };
}

/** A Paseo-style menu card floating under the workspace row. */
export function WorkspaceDropdown({ reference, theme, onClose }: Readonly<CardProps>) {
  const workspace = useWorkspace(reference);
  const actions = useWorkspaceActions(reference, onClose);
  const clearFinished = useClearFinished(reference, onClose);
  const [page, setPage] = useState(Page.Main);
  const { colors } = theme;
  if (!workspace) return null;
  const back = () => {
    setPage(Page.Main);
  };
  const card = [
    dropdownStyles.card,
    { backgroundColor: colors.surface1, borderColor: colors.border },
  ];
  return (
    <View accessibilityRole="menu" testID={MENU_TEST_ID} style={card}>
      {page === Page.Main && (
        <MainPage
          workspace={workspace}
          theme={theme}
          actions={actions}
          onPage={setPage}
          onClearFinished={clearFinished}
        />
      )}
      {page === Page.Rename && (
        <RenamePage
          title="Rename"
          name={workspace.title ?? workspace.name}
          theme={theme}
          onRename={actions.rename}
          onBack={back}
        />
      )}
      {page === Page.Labels && (
        <View style={dropdownStyles.page}>
          <Back title="Labels" theme={theme} onBack={back} />
          <LabelsRow assigned={workspace.labels} theme={theme} onChange={actions.setLabel} />
        </View>
      )}
    </View>
  );
}

interface MainProps {
  workspace: PluginWorkspaceSnapshot;
  theme: PluginTheme;
  actions: ReturnType<typeof useWorkspaceActions>;
  onPage: (page: Page) => void;
  onClearFinished: () => void;
}

function mainItems({ workspace, theme, actions, onPage, onClearFinished }: MainProps): ItemProps[] {
  const { branch, directory } = workspace;
  const pinned = workspace.pinnedAt !== null;
  const item = (label: string, icon: string, onPress: () => void, submenu = false): ItemProps => ({
    label,
    icon,
    onPress,
    theme,
    submenu,
  });
  const branchItem =
    branch === null
      ? []
      : [
          item('Copy branch name', 'GitBranch', () => {
            actions.copy(branch, 'branch name');
          }),
        ];
  return [
    item(
      'Rename',
      'Pencil',
      () => {
        onPage(Page.Rename);
      },
      true,
    ),
    item(pinned ? 'Unpin' : 'Pin', pinned ? 'PinOff' : 'Pin', () => {
      actions.setPinned(!pinned);
    }),
    item('Copy path', 'Copy', () => {
      actions.copy(directory, 'path');
    }),
    ...branchItem,
    item('Open in file manager', 'FolderOpen', () => {
      actions.openFolder(directory);
    }),
    item(
      'Labels',
      'Tag',
      () => {
        onPage(Page.Labels);
      },
      true,
    ),
    item('Clear finished subagents', 'Eraser', onClearFinished),
  ];
}

function MainPage(props: Readonly<MainProps>) {
  const [confirmArchive, setConfirmArchive] = useState(false);
  const archive = () => {
    if (confirmArchive) props.actions.archive();
    else setConfirmArchive(true);
  };
  return (
    <View>
      {mainItems(props).map((item) => (
        <Item key={item.label} {...item} />
      ))}
      <Divider theme={props.theme} />
      <Item
        label={confirmArchive ? 'Click again to archive' : 'Archive'}
        icon="Archive"
        theme={props.theme}
        color={props.theme.colors.statusDanger}
        onPress={archive}
      />
    </View>
  );
}
