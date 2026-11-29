import { useSubscription } from '@getpaseo/plugin/client';
import { useQueryClient } from '@tanstack/react-query';
import { ChangeKind, changesWatch } from '../shared/changes';

/** Query key prefix refreshed by each kind of change. */
const queryOf: Record<ChangeKind, string> = {
  [ChangeKind.Subagents]: 'subagents',
  [ChangeKind.Progress]: 'progress',
};

const NO_INPUT = {};

/** Refetches subagents or progress the moment the daemon sees their files change. */
export function useLiveUpdates(): void {
  const queries = useQueryClient();
  useSubscription(changesWatch, NO_INPUT, (event) => {
    void queries.invalidateQueries({ queryKey: [queryOf[event.kind]] });
  });
}
