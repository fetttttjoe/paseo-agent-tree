import type { PluginServerContext } from '@getpaseo/plugin/server';
import { openFolder } from './server/folder';
import { swarmInstructions } from './server/instructions';
import { progressSummary } from './server/progress';
import { listSubagents } from './server/subagents';
import { subagentTranscript } from './server/transcript';
import { watchChanges } from './server/watch';
import { changesWatch } from './shared/changes';
import { openFolderRpc } from './shared/folder';
import { progressSummaryRpc } from './shared/progress';
import { listSubagentsRpc, subagentTranscriptRpc } from './shared/subagents';

export default function contribute(server: PluginServerContext) {
  server.handle(listSubagentsRpc, listSubagents);
  server.handle(subagentTranscriptRpc, subagentTranscript);
  server.handle(openFolderRpc, openFolder);
  server.handle(progressSummaryRpc, progressSummary);
  server.handle(changesWatch, (_input, context) => {
    watchChanges((event) => context.push(event), context.signal);
  });
  server.addHook('agent.open.before', ({ request }) => Promise.resolve(swarmInstructions(request)));
  return () => undefined;
}
