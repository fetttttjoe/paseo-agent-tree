import { useCallback } from 'react';
import { useSettings } from '@getpaseo/plugin/client';
import { clearedSubagents } from '../shared/preferences';

/** "Clear finished subagents", remembered per device so it survives restarts. */
export function useClearedSubagents() {
  const settings = useSettings(clearedSubagents);
  const clearedAt = useCallback(
    (agentKey: string) =>
      settings.status === 'ready' ? (settings.values.clearedAt[agentKey] ?? 0) : 0,
    [settings],
  );
  const clear = useCallback(
    async (agentKeys: readonly string[]) => {
      if (settings.status !== 'ready') return;
      const now = Date.now();
      const next = {
        ...settings.values.clearedAt,
        ...Object.fromEntries(agentKeys.map((key) => [key, now])),
      };
      await settings.save({ clearedAt: next }, settings.revision);
    },
    [settings],
  );
  return { clearedAt, clear };
}
