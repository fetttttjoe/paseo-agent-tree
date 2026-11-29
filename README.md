# Agent tree

A [Paseo](https://paseo.sh) sidebar view that shows every workspace with its agents and subagents
nested underneath, plus a progress line per plan and a "need you" pill for blocked agents.
See [OVERVIEW.md](OVERVIEW.md) for what it shows and which local files it reads.

## Develop

Requires [bun](https://bun.sh) and Paseo 0.18+ with plugins enabled.

```sh
bun install
paseo plugin install "$PWD"      # once
paseo plugin reload agent-tree   # after each change
```

Then select "Workspaces with agents" in Settings, Sidebar.

## Checks

```sh
bun run typecheck && bun run lint && bun run format:check && bun test
```

## Layout

| Path      | Runs in       | Holds                                                       |
| --------- | ------------- | ----------------------------------------------------------- |
| `client/` | the Paseo app | sidebar tree, menus, progress line, "need you" pill         |
| `server/` | the daemon    | RPCs reading subagent, transcript and progress files; hooks |
| `shared/` | both          | zod contracts for the RPCs and settings                     |
