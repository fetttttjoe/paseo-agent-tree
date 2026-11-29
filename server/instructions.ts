import type { PluginSessionOpenRequest } from '@getpaseo/plugin/server';

/** Paseo labels a worker with the agent that created it. */
const PARENT_AGENT_LABEL = 'paseo.parent-agent-id';

/** Feeds the progress bar on the workspace row; without a plan the row shows nothing. */
const PROGRESS_INSTRUCTIONS = `## Showing progress in Paseo
For any task likely to take more than 30 minutes or 5 steps, record the plan with the Progress tools before
you start: progress_start, then one progress_ticket_add per step (3 to 8 coarse steps) with a realistic
estimateMinutes. Mark a step working when you start it and done when it is finished (progress_ticket_update),
re-estimate when you learn more, and close the run with progress_finish. Skip this for short tasks.`;

export const LEAD_INSTRUCTIONS = `## Working as a swarm lead in Paseo
When a task splits into independent parts that each take more than a few minutes (separate features,
fixes, reviews or investigations), run them as Paseo worker agents instead of the Agent/Task tool:
1. Write a short plan and track it with the progress tools (progress_start, one progress_ticket_add per worker).
2. For each part that edits code, create an isolated worktree with create_workspace
   (isolation "worktree", a branchName per worker), then start the worker there with create_agent
   (workspaceId of that worktree, a clear title, a self-contained initialPrompt with the goal, constraints
   and the exact result to report back). Read-only parts can run in your own workspace.
3. Do not poll. Paseo notifies you when a worker finishes, fails or needs permission; then review its result,
   update its ticket, and steer it with send_agent_prompt if needed.
4. When a worker's result is merged or no longer needed, archive it with archive_agent.
Keep the Agent/Task tool for quick read-only lookups that finish in one step. Never start more than 6 workers
at once, and never let two workers edit the same files.

${PROGRESS_INSTRUCTIONS}`;

export const WORKER_INSTRUCTIONS = `## Working as a swarm worker in Paseo
You were started by a lead agent. Do only the task you were given, inside your own workspace. Do not start
further Paseo agents. Finish with a short report: what you changed (files, branch), how you verified it, and
anything the lead must decide.

${PROGRESS_INSTRUCTIONS}`;

/** Lead or worker instructions for interactive opens; helpers and history opens get none. */
export function swarmInstructions(request: PluginSessionOpenRequest): PluginSessionOpenRequest {
  if (request.purpose === 'history' || request.background) return request;
  const isWorker = PARENT_AGENT_LABEL in request.labels;
  const text = isWorker ? WORKER_INSTRUCTIONS : LEAD_INSTRUCTIONS;
  return { ...request, appendSystemPrompt: [...(request.appendSystemPrompt ?? []), text] };
}
