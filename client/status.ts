import type { PluginAgentSnapshot, PluginTheme, WorkspaceIndicator } from '@getpaseo/plugin';

type Colors = PluginTheme['colors'];
type Tone = keyof Colors;
type Status = PluginAgentSnapshot['status'];
type Attention = NonNullable<PluginAgentSnapshot['attentionReason']>;

const statusTone: Record<Status, Tone> = {
  initializing: 'accent',
  running: 'accent',
  error: 'statusDanger',
  idle: 'foregroundMuted',
  closed: 'foregroundMuted',
};

const attentionTone: Record<Attention, Tone> = {
  error: 'statusDanger',
  permission: 'statusWarning',
  finished: 'statusSuccess',
};

const workspaceTone: Record<WorkspaceIndicator, Tone> = {
  needs_input: 'statusWarning',
  failed: 'statusDanger',
  running: 'accent',
  attention: 'statusSuccess',
  done: 'foregroundMuted',
};

const activeStatuses: ReadonlySet<Status> = new Set(['initializing', 'running']);
const hiddenStatuses: ReadonlySet<Status> = new Set(['closed']);

/** Attention (needs you) wins over the raw run status. */
export function agentDotColor(agent: PluginAgentSnapshot, colors: Colors): string {
  const reason = agent.attentionReason;
  return colors[reason === null ? statusTone[agent.status] : attentionTone[reason]];
}

export function workspaceDotColor(indicator: WorkspaceIndicator, colors: Colors): string {
  return colors[workspaceTone[indicator]];
}

export function isActive(status: Status | null): boolean {
  return status !== null && activeStatuses.has(status);
}

/** Closed agents are history, not work in progress, so the tree leaves them out. */
export function isShown(agent: PluginAgentSnapshot): boolean {
  return !hiddenStatuses.has(agent.status);
}

const busyIndicators: ReadonlySet<WorkspaceIndicator> = new Set([
  'needs_input',
  'failed',
  'running',
  'attention',
]);

/** Running, failed or waiting on you: never tucked away behind "more". */
export function isBusy(indicator: WorkspaceIndicator): boolean {
  return busyIndicators.has(indicator);
}

const blockingReasons: ReadonlySet<string> = new Set(['permission', 'error']);

/** Blocked on you (a permission, question or failure), as opposed to merely finished. */
export function needsYou(agent: {
  requiresAttention?: boolean | undefined;
  attentionReason?: string | null | undefined;
  background?: boolean | undefined;
  archivedAt?: string | null | undefined;
}): boolean {
  const reason = agent.attentionReason ?? null;
  return (
    agent.requiresAttention === true &&
    reason !== null &&
    blockingReasons.has(reason) &&
    agent.background !== true &&
    (agent.archivedAt ?? null) === null
  );
}
