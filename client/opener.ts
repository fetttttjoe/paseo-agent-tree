import { createContext } from 'react';
import type { PluginOpenScreenInput } from '@getpaseo/plugin/client';

export enum ScreenId {
  Subagent = 'subagent',
}

/** Sidebar views get no openScreen prop, so the plugin entry provides the client's. */
export const ScreenOpener = createContext<(input: PluginOpenScreenInput) => void>(() => undefined);
