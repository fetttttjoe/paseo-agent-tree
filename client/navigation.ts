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

let waiting: readonly AgentRef[] = [];

/** The sidebar keeps this current: agents blocked on you, longest waiting first, minus the open one. */
export function shareWaiting(agents: readonly AgentRef[]): void {
  waiting = agents;
}

/** Opens the agent that has waited longest for you; the error text is shown as a toast. */
export function openNextWaiting(): void {
  const open = current;
  if (open === null) throw new Error('Open the Agent tree sidebar to jump between agents.');
  const [next] = waiting;
  if (next === undefined) throw new Error('Nobody is waiting on you.');
  open(next);
}
