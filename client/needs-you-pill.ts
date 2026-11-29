import type { PluginCleanup } from '@getpaseo/plugin';
import type {
  PluginButton,
  PluginButtonRegistration,
  PluginClientContext,
} from '@getpaseo/plugin/client';
import { NeedsYouPopover } from './needs-you';
import { needsYou } from './status';

const PILL_ID = 'needs-you';

interface Tracked {
  workspaceId: string | null;
  waiting: boolean;
  hidden: boolean;
}

interface AgentLike {
  id: string;
  workspaceId?: string | null | undefined;
  background?: boolean | undefined;
  archivedAt?: string | null | undefined;
  requiresAttention?: boolean | undefined;
  attentionReason?: string | null | undefined;
}

function tracked(agent: AgentLike): Tracked {
  return {
    workspaceId: agent.workspaceId ?? null,
    waiting: needsYou(agent),
    hidden: agent.background === true || (agent.archivedAt ?? null) !== null,
  };
}

/** The pill for one agent's composer: how many other agents are blocked on you. */
function pillButton(agents: ReadonlyMap<string, Tracked>, agentId: string): PluginButton {
  let others = 0;
  for (const [id, agent] of agents) if (id !== agentId && agent.waiting) others += 1;
  return {
    title: 'Agents waiting on you',
    icon: 'BellRing',
    label: `${String(others)} need you`,
    visible: others > 0,
    behavior: { kind: 'popover', Content: NeedsYouPopover },
  };
}

/** One pill per visible agent, updated in place; pills of gone or hidden agents are removed. */
class Pills {
  private readonly pills = new Map<string, PluginButtonRegistration>();

  constructor(private readonly client: PluginClientContext) {}

  sync(agents: ReadonlyMap<string, Tracked>): void {
    for (const [id, agent] of agents) {
      const existing = this.pills.get(id);
      if (agent.hidden || agent.workspaceId === null) this.drop(id);
      else if (existing) existing.update(pillButton(agents, id));
      else {
        const button = pillButton(agents, id);
        const contribution = { id: PILL_ID, workspaceId: agent.workspaceId, agentId: id, button };
        this.pills.set(id, this.client.addComposerPill(contribution));
      }
    }
    for (const id of this.pills.keys()) if (!agents.has(id)) this.drop(id);
  }

  clear(): void {
    for (const pill of this.pills.values()) pill.remove();
    this.pills.clear();
  }

  private drop(id: string): void {
    this.pills.get(id)?.remove();
    this.pills.delete(id);
  }
}

/**
 * Keeps a "N need you" pill beside Tasks and Subagents in every agent's composer. Follows the agent
 * directory with an owned list subscription, like Paseo's local-plugin example.
 */
export function followNeedsYou(client: PluginClientContext): PluginCleanup {
  const agents = new Map<string, Tracked>();
  const pills = new Pills(client);
  const lifetime = new AbortController();
  let stopped = false;
  const sync = () => {
    if (!stopped) pills.sync(agents);
  };
  void client.paseo.agents
    .list({ subscribe: {}, signal: lifetime.signal })
    .then(({ subscription }) => {
      subscription.subscribe({
        snapshot: ({ entries }) => {
          agents.clear();
          for (const { agent } of entries) agents.set(agent.id, tracked(agent));
          sync();
        },
        update: (message) => {
          if (message.type !== 'agent_update') return;
          const update = message.payload;
          if (update.kind === 'remove') agents.delete(update.agentId);
          else agents.set(update.agent.id, tracked(update.agent));
          sync();
        },
      });
      return undefined;
    })
    .catch((error: unknown) => {
      if (!stopped) console.error('Agent observation failed', error);
    });
  return () => {
    stopped = true;
    lifetime.abort();
    pills.clear();
  };
}
