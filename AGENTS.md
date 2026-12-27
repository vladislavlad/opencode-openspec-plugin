# AGENTS.md

OpenCode 2 TUI plugin for browsing OpenSpec specs, reviewing changes and running workflows in the sidebar or fullscreen workspace. Bun bundles SolidJS JSX compiled by `@opentui/solid`.

## Commands

Run these checks before finishing.

- `bun run lint` runs oxlint. Use `bun run lint:fix` for automatic fixes.
- `bun run typecheck` checks TypeScript.
- `bun run build` bundles the plugin to `dist/index.js`.
- `bun run test` includes render tests with `--preload @opentui/solid/preload`.
- `bunx --no-install openspec validate --all --strict` checks main specs and active changes, including projects where every change has been archived.

## Layout

- `src/index.tsx` checks the OpenCode version, registers workflow commands and selects the integration. Hosts without the panel API keep the `sidebar.content` slot. The package exports the built entry through `./tui`.
- `src/features/commands.ts` registers `/opsx-config` and `/opsx-baseline` and reports baseline availability.
- `src/features/workspace.tsx` registers `/openspec-view` and `/openspec-sidebar`, persists visibility and shares one model between `sidebar.content` and `session.panel` per session and project location.
- `createSidebarModel` in `src/sidebar.tsx` owns project polling, navigation, the busy gate and workflow actions. Components handle local interaction state such as focus, drafts and selection. Load change documents and archive history on demand.
- `src/lib/openspec.ts` reads a flat summary. Walk `specs/` recursively and preserve each capability’s full relative path. Use the server’s path rules from `project-files.ts`.
- `src/lib/config.ts` handles the `plugin` block, including setup checkpoints, tooling version and update flags. Prefer `openspec/config.yaml` and respect an existing `openspec/config.yml`.

## Capability ↔ module

Each capability under `openspec/specs/` owns its behavior, prompts and widgets.
Moving a capability into or out of an area changes its ID. Keep this map current.
Module paths are relative to `src/`.

| Capability | Modules |
| --- | --- |
| `openspec-parsing` | `lib/openspec`, `lib/openspec-tooling`, `lib/spec-driven`, `lib/change-docs`, `lib/change-review`, `lib/code-fence` |
| `plugin-lifecycle` | `index.tsx`, `lib/location`, `lib/project-files`, `lib/local-fs`, `lib/config`, `lib/delete-change` |
| `update-flow` | `lib/updates`, `lib/version`, `lib/version-history`, `lib/migrations`, `lib/update-prompt`, `components/update-flow` |
| `init-flow` | `lib/init-prompts`, `components/init-flow` |
| `project-config` | `lib/config-prompt` |
| `spec-derivation` | `lib/derive-prompt` |
| `prompt-style` | `lib/prompt-style` |
| `slash-commands` | `features/commands`, `features/workspace` |
| `sidebar-ui` | `sidebar.tsx` |
| `fullscreen-workspace` | `features/workspace`, `components/workspace`, `components/workspace-composer`, `components/agent`, `components/workspace-review`, `lib/requirement-diff` |
| `settings-view` | `components/settings`, settings navigation and action gates in `sidebar.tsx` |
| `spec-search` | `lib/search`, `components/search` |
| `change-tracking-ui` | `components/changes`, `components/review` |
| `specs-browser-ui` | `components/specs` |
| `ui-primitives` | `components/primitives`, `lib/theme` |
| `prompt-sending` | `lib/send-prompt`, `components/command-dialog`, `lib/archive-prompt`, `lib/command-template`, `lib/command-markdown` |

## Workflow
- Build features as OpenSpec changes under `openspec/changes/`. Use the OpenSpec skills; follow `openspec/config.yaml` rules.
- `openspec validate <change> --strict` before a change is done.
- Не править файлы в `openspec/specs/` – это делают только `/opsx-sync-specs` и `/opsx-archive`, или по явной просьбе пользователя. Требования живут в дельтах change'а (`openspec/changes/<name>/specs/`) до синхронизации.

## Conventions
- The plugin never shells out. Route project writes through `lib/local-fs.ts`. On `false` or `null`, fall back to an agent prompt so remote projects still work. Leave shell commands, interactive steps, `cli.json` edits and spec derivation to the agent.
- The plugin owns `plugin.init.in-progress`. The agent records completed stages in `plugin.init.done` and writes `plugin.update-in-progress`.
- For user-facing behavior, add one entry per release to `MIGRATIONS` in `src/lib/migrations.ts`. Follow its header for `releaseNotes` and leave `instructions` empty if there are no post-update steps. Skip internal-only changes.
- The explicit `plugin.update-in-progress` range takes precedence over `version-history.last` in OpenCode storage. The latter catches manual upgrades. Local builds embed the manifest version too, so rebuilding with a new version can trigger Complete Update. See [the release runbook](docs/releasing.md) before tagging.
- Start agent turns through `submitPrompt` or the editable `sendPrompt` flow under the shared busy gate. Reply to pending questions through `api.data.session.form.reply` or `cancel` for the original session and location. Leave permissions and unsupported forms to chat.
- The shared transport selects Plan for `/opsx-explore` and Build for every other agent action, using the user's selected model/variant captured before preparation. The inline editor and sidebar dialog show that selection; cancellation never changes session settings. Await agent/model selection before dispatch and never restore the old agent while the turn is running.
- Plugin slash actions resolve configured templates through server APIs before session mutation, expand arguments and send text with `session.prompt`. Do not use `session.command`: native agent/model/subagent metadata overrides our policy after selection. Unavailable/empty templates and shell interpolation must fail visibly without a native fallback or temporary command registration.
- Project command reads keep the captured project's scope so symlink targets inside the project stay readable. Validate markdown with gray-matter and the pinned V2 field rules before selecting a source; skip invalid definitions, and never execute JavaScript frontmatter. Keep native schema parity tests when changing this parser.

## Gotchas
- Plugin version = `package.json` `version`, baked into `__PLUGIN_VERSION__` by `build.ts`. Legacy tooling versions come from the `generatedBy` stamp. For unstamped skills, Settings uses the verified project version and offers Refresh only when verification or repair is needed.
- Never import `@opentui/solid/jsx-runtime` – it spawns a second Solid instance whose effects never flush. JSX goes through `@opentui/solid`'s transform (see `build.ts`).
- `spec-driven.ts` owns parsing the schema (`### Requirement:`, `#### Scenario:`) and `stripSyntax` for the search index. Another schema gets its own module. Components only know how to *highlight* SHALL / WHEN·THEN, not how to parse them.
- The prompt modules (`prompt-style`, `config-prompt`, `derive-prompt`, `init-prompts`, `update-prompt`) may import from `lib/config.ts` and `lib/updates.ts`, never the other way – those two must stay free of prompt text. Among themselves only `init-prompts` imports the others, because the init turn embeds the config and derive bodies.
- Keep polling and workflow gates in the shared model. Extract testable decisions such as `setupStage`, `needsInit` and `decideMigration` into plain functions outside `sidebar.tsx`.
