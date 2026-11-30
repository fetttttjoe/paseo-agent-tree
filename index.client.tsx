import type { PluginClientContext, PluginSidebarViewProps } from '@getpaseo/plugin/client';
import { openNextWaiting } from './client/navigation';
import { followNeedsYou } from './client/needs-you-pill';
import { ScreenId, ScreenOpener } from './client/opener';
import { SubagentScreen } from './client/transcript';
import { AgentTree } from './client/tree';

export default function contribute(client: PluginClientContext) {
  const openScreen = client.openScreen.bind(client);
  function SidebarView(props: Readonly<PluginSidebarViewProps>) {
    return (
      <ScreenOpener.Provider value={openScreen}>
        <AgentTree {...props} />
      </ScreenOpener.Provider>
    );
  }
  const cleanups = [
    followNeedsYou(client),
    client.addCommandCenterItem({
      id: 'next-needs-you',
      title: 'Go to next agent that needs you',
      icon: 'BellRing',
      keywords: ['waiting', 'permission', 'blocked', 'attention', 'approve'],
      context: 'global',
      onSelect: openNextWaiting,
    }),
    client.addScreen({
      id: ScreenId.Subagent,
      title: (params) => params['title'] ?? 'Subagent',
      Component: SubagentScreen,
    }),
    client.addSidebarView({
      id: 'agent-tree',
      title: 'Workspaces with agents',
      Component: SidebarView,
    }),
  ];
  return () => {
    for (const cleanup of cleanups) void cleanup();
  };
}
