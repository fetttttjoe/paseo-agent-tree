import { watch, type FSWatcher } from 'node:fs';
import { sep } from 'node:path';
import type { SubscriptionEvent } from '@getpaseo/plugin';
import { ChangeKind, type changesWatch } from '../shared/changes';
import { progressHome } from './progress';
import { claudeHome } from './subagents';

const BATCH_MS = 400;
const SUBAGENT_DIR = `${sep}subagents${sep}`;
const SUBAGENT_META = '.meta.json';
const PROGRESS_LOG = 'progress.jsonl';

type Push = (event: SubscriptionEvent<typeof changesWatch>) => Promise<void>;

/** Recursive OS file events for a folder; null when it does not exist (yet). */
function watchFolder(folder: string, onFile: (name: string) => void): FSWatcher | null {
  try {
    const watcher = watch(folder, { recursive: true }, (_event, name) => {
      if (name !== null) onFile(name);
    });
    watcher.on('error', (error) => {
      console.error(`Watching ${folder} failed`, error);
    });
    return watcher;
  } catch (error) {
    console.error(`Cannot watch ${folder}`, error);
    return null;
  }
}

/**
 * Pushes "subagents" when a subagent starts or finishes (its meta file) and "progress" when a plan
 * changes, batched briefly. Transcript writes are ignored: they are constant and change nothing shown.
 */
export function watchChanges(push: Push, signal: AbortSignal): void {
  const pending = new Set<ChangeKind>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    timer = undefined;
    for (const kind of pending) {
      push({ kind }).catch((error: unknown) => {
        console.error('Change push failed', error);
      });
    }
    pending.clear();
  };
  const mark = (kind: ChangeKind) => {
    pending.add(kind);
    timer ??= setTimeout(flush, BATCH_MS);
  };
  const watchers = [
    watchFolder(`${claudeHome()}${sep}projects`, (name) => {
      if (name.includes(SUBAGENT_DIR) && name.endsWith(SUBAGENT_META)) mark(ChangeKind.Subagents);
    }),
    watchFolder(progressHome(), (name) => {
      if (name.endsWith(PROGRESS_LOG)) mark(ChangeKind.Progress);
    }),
  ];
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timer);
      for (const watcher of watchers) watcher?.close();
    },
    { once: true },
  );
}
