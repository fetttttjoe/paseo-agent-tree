import type { AgentRef, PluginSidebarViewProps } from '@getpaseo/plugin/client';

type OpenAgent = (reference: AgentRef) => void;

// shortcut: composer popovers get no navigation prop, so the sidebar view (always mounted on
// desktop) shares its own. Without a mounted sidebar the popover rows cannot open agents and
// only offer Allow/Deny; upgrade if Paseo adds navigation to PluginButtonContentProps.
let current: OpenAgent | null = null;

export function shareNavigation(navigation: PluginSidebarViewProps['navigation']): () => void {
  const open: OpenAgent = (reference) => {
    navigation.openAgent(reference);
  };
  current = open;
  return () => {
    if (current === open) current = null;
  };
}

export function openAgent(): OpenAgent | null {
  return current;
}
