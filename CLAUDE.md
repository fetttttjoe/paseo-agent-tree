# Agent tree: notes for agents

- Paseo plugin; contract in the Paseo plugin docs (`public-docs/plugins/` of the Paseo repo). Only use
  `@getpaseo/plugin` entries; never Paseo internals.
- Client code (`client/`) must run on web and native: React Native primitives only. DOM code lives
  only in `client/web.ts`, gated on `Platform.OS === 'web'`, typed with guards.
- Strict TypeScript and ESLint (strictTypeChecked, sonarjs, complexity 10, 50 lines per function,
  300 per file, 4 params). No casts, no `as const`, no disables, no rule overrides. String enums for
  value sets.
- Unofficial file formats (Claude subagents, Paseo agent records, Progress log) are read only in
  `server/`, validated with zod, and marked with `shortcut:` comments.
- Before calling work done: `bun run typecheck && bun run lint && bun run format:check && bun test`,
  then `paseo plugin reload agent-tree`.
