Agent tree is a sidebar view for Paseo that shows each workspace with its agents and their subagents
underneath, so a swarm of agents stays readable at a glance.

## What it shows

- Projects, then workspaces, then agents. Agents started by another agent nest under it; worker
  workspaces nest under the workspace that created them. Pinned workspaces sit in a Pinned section.
- Claude Code Task subagents under the agent that ran them. Clicking one opens its conversation.
- A segmented progress line on workspaces whose agent keeps a plan in the Progress plugin: one
  segment per step, sized by its estimate, with the time left. A step far past its estimate turns
  amber. The open workspace also shows the agent's "doing right now" line.
- A filter field at the top that narrows the tree to workspaces whose name, or an agent's name,
  matches.
- A Command Center item, "Go to next agent that needs you", that opens the agent waiting longest.
- A "need you" pill beside Tasks and Subagents in every chat, listing other agents waiting on a
  permission, a question or a failure, with Allow and Deny for plain tool requests.
- A right-click menu per workspace: rename, pin, copy path or branch, open in the file manager,
  labels, clear finished subagents, archive.

## Agent instructions

When an agent opens, the plugin appends short instructions: top-level agents may split large work
into Paseo worker agents in their own worktrees; workers do only their task and report back; longer
tasks keep a plan with estimates in the Progress plugin.

## Setup

Requires Paseo 0.18 or later. Select "Workspaces with agents" in Settings, Sidebar. The progress line
needs the Progress plugin.

## Data it reads

All local, on the daemon host, read only: Paseo's agent records (to find an agent's Claude session),
Claude Code's subagent files in the Claude projects folder, and the Progress plugin's plan files. These
are not public APIs, so an update to Paseo, Claude Code or Progress can hide subagents or the progress
line until the plugin is adapted. Nothing is sent over the network.

## What it changes

Only what you trigger: workspace title, pin, labels and archive through Paseo, answers to permission
requests you click, and its own device settings (collapsed rows, cleared subagents).
