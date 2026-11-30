import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import type { RpcInput } from '@getpaseo/plugin';
import { z } from 'zod';
import { SegmentState, type ProgressSummary, type progressSummaryRpc } from '../shared/progress';
import { orNull } from './subagents';

enum Status {
  NotStarted = 'not_started',
  Working = 'working',
  Blocked = 'blocked',
  Done = 'done',
  Skipped = 'skipped',
}

enum EventType {
  RunStart = 'run.start',
  RunFinish = 'run.finish',
  TicketAdd = 'ticket.add',
  TicketUpdate = 'ticket.update',
  TicketRemove = 'ticket.remove',
  StuckSet = 'stuck.set',
  StuckClear = 'stuck.clear',
  QuestionAsk = 'question.ask',
  QuestionAnswer = 'question.answer',
  QuestionRemove = 'question.remove',
  TickerSet = 'ticker.set',
  TickerClear = 'ticker.clear',
}

const TICKET_EVENTS: ReadonlySet<EventType> = new Set([
  EventType.TicketAdd,
  EventType.TicketUpdate,
  EventType.TicketRemove,
]);
const OPENS: ReadonlySet<EventType> = new Set([EventType.StuckSet, EventType.QuestionAsk]);
const CLOSES: ReadonlySet<EventType> = new Set([
  EventType.StuckClear,
  EventType.QuestionAnswer,
  EventType.QuestionRemove,
]);

/** Time spent credits a running step up to this share of its estimate; only "done" completes it. */
const MAX_CREDIT = 0.9;

/** A running step past this multiple of its estimate is flagged as overrunning. */
const OVERRUN = 1.5;

// shortcut: reads the Progress plugin's own event log (v1, ~/.local/state/paseo-progress); it has no
// public API for other plugins. Events this summary ignores (activity, deliverables, ticker) fail the
// schema and are skipped; update if Progress changes its format.
const eventSchema = z.object({
  ts: z.string(),
  by: z.string().optional(),
  type: z.enum(EventType),
  id: z.string().optional(),
  text: z.string().optional(),
  estimateMin: z.number().optional(),
  status: z.enum(Status).optional(),
});

type ProgressEvent = z.infer<typeof eventSchema>;

interface Ticket {
  estimate: number;
  status: Status;
  workingSince: number | null;
}

/** Where the Progress plugin keeps one folder per worktree. */
export const progressHome = () => join(homedir(), '.local', 'state', 'paseo-progress');

/** Progress keys a worktree by its git root: `<name>-<first 8 hex of sha1(real path)>`. */
async function stateFolder(directory: string): Promise<string> {
  let root = resolve(directory);
  while (!existsSync(join(root, '.git')) && dirname(root) !== root) root = dirname(root);
  if (!existsSync(join(root, '.git'))) root = resolve(directory);
  const real = await realpath(root);
  const hash = createHash('sha1').update(real).digest('hex').slice(0, 8);
  return join(progressHome(), `${basename(real)}-${hash}`);
}

function parseEvents(raw: string): ProgressEvent[] {
  return raw.split('\n').flatMap((line) => {
    if (line.trim() === '') return [];
    try {
      const parsed = eventSchema.safeParse(JSON.parse(line));
      return parsed.success ? [parsed.data] : [];
    } catch (error) {
      if (error instanceof SyntaxError) return [];
      throw error;
    }
  });
}

function workingSince(event: ProgressEvent, status: Status, previous: Ticket | undefined) {
  if (status !== Status.Working) return null;
  if (previous?.status === Status.Working) return previous.workingSince;
  return Date.parse(event.ts);
}

function applyTicket(tickets: Map<string, Ticket>, event: ProgressEvent): void {
  const { id } = event;
  if (id === undefined) return;
  if (event.type === EventType.TicketRemove) {
    tickets.delete(id);
    return;
  }
  const previous = tickets.get(id);
  if (!previous && event.type !== EventType.TicketAdd) return;
  tickets.set(id, nextTicket(event, previous));
}

function nextTicket(event: ProgressEvent, previous: Ticket | undefined): Ticket {
  const status = event.status ?? previous?.status ?? Status.NotStarted;
  return {
    estimate: event.estimateMin ?? previous?.estimate ?? 0,
    status,
    workingSince: workingSince(event, status, previous),
  };
}

/** Folds one run's events into its tickets and open stuck items or questions; null once finished. */
function replay(run: readonly ProgressEvent[]) {
  const tickets = new Map<string, Ticket>();
  const open = new Set<string>();
  for (const event of run) {
    if (event.type === EventType.RunFinish) return null;
    if (TICKET_EVENTS.has(event.type)) applyTicket(tickets, event);
    if (OPENS.has(event.type) && event.id) open.add(event.id);
    if (CLOSES.has(event.type) && event.id) open.delete(event.id);
  }
  return { tickets, open };
}

/** The run's latest "doing right now" line, or null when cleared or never set. */
function lastTicker(run: readonly ProgressEvent[]): string | null {
  const event = run.findLast(
    (item) => item.type === EventType.TickerSet || item.type === EventType.TickerClear,
  );
  const text = event?.type === EventType.TickerSet ? (event.text?.trim() ?? '') : '';
  return text === '' ? null : text;
}

/** Replays the current run; null when there is none or it finished. */
export function summarize(raw: string, now: number): ProgressSummary | null {
  const events = parseEvents(raw);
  const start = events.map((event) => event.type).lastIndexOf(EventType.RunStart);
  const state = start === -1 ? null : replay(events.slice(start));
  if (state === null) return null;
  const counted = [...state.tickets.values()].filter((ticket) => ticket.status !== Status.Skipped);
  if (counted.length === 0) return null;
  const run = events.slice(start);
  return {
    ...totals(counted, state.open.size > 0, now),
    ticker: lastTicker(run),
    agentId: events[start]?.by ?? null,
  };
}

/** Minutes a running step has been running; 0 otherwise. */
function spent(ticket: Ticket, now: number): number {
  return ticket.workingSince === null ? 0 : Math.max(0, (now - ticket.workingSince) / 60_000);
}

/** Minutes of a running step's estimate already covered by time spent, capped at MAX_CREDIT. */
function credit(ticket: Ticket, now: number): number {
  return Math.min(ticket.estimate * MAX_CREDIT, spent(ticket, now));
}

const segmentState: Record<Status, SegmentState> = {
  [Status.Done]: SegmentState.Done,
  [Status.Working]: SegmentState.Running,
  [Status.NotStarted]: SegmentState.Open,
  [Status.Blocked]: SegmentState.Blocked,
  [Status.Skipped]: SegmentState.Open,
};

function sum(tickets: readonly Ticket[], minutes: (ticket: Ticket) => number): number {
  return tickets.reduce((total, ticket) => total + minutes(ticket), 0);
}

function totals(
  counted: Ticket[],
  openItems: boolean,
  now: number,
): Omit<ProgressSummary, 'agentId' | 'ticker'> {
  const total = sum(counted, (ticket) => ticket.estimate);
  const done = counted.filter((ticket) => ticket.status === Status.Done);
  const open = counted.filter((ticket) => ticket.status !== Status.Done);
  // Without estimates every step gets the same width.
  const share = (ticket: Ticket) => (total === 0 ? 1 / counted.length : ticket.estimate / total);
  return {
    done: sum(done, share),
    segments: counted.map((ticket) => ({
      share: share(ticket),
      state: segmentState[ticket.status],
      progress: ticket.estimate === 0 ? 0 : credit(ticket, now) / ticket.estimate,
      overrun: ticket.estimate > 0 && spent(ticket, now) > ticket.estimate * OVERRUN,
    })),
    minutesLeft: Math.round(sum(open, (ticket) => ticket.estimate - credit(ticket, now))),
    step: Math.min(done.length + 1, counted.length),
    steps: counted.length,
    attention: openItems || counted.some((ticket) => ticket.status === Status.Blocked),
  };
}

export async function progressSummary({ directory }: RpcInput<typeof progressSummaryRpc>) {
  const folder = await orNull(stateFolder(directory));
  if (folder === null) return { summary: null };
  const raw = await orNull(readFile(join(folder, 'progress.jsonl'), 'utf8'));
  return { summary: raw === null ? null : summarize(raw, Date.now()) };
}
