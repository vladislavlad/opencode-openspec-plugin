# OpenCode OpenSpec plugin

Browse [OpenSpec](https://openspec.dev) specs and track changes in the
[OpenCode](https://opencode.ai) sidebar. Click **⌜⌟ Expand** or run `/openspec-view`
to review a diff, answer the agent’s questions and return to the same chat.

## Quick install

OpenCode 2.4.1 or newer within the 2.x line is required. Use an OpenCode build
for [Windows, Linux or macOS](https://opencode.ai/docs/#system-requirements).

```sh
opencode plugin add @vladislavlad/opencode-v2-openspec-plugin@latest
```

Reopen OpenCode and open a project session. If you use OpenCode 1, follow the
[V1 installation guide](docs/v1.md) for its separate npm package.

<details>
<summary>Manual installation</summary>

Add the package to the existing `plugins` array in the global `cli.json`.
Run `opencode debug paths config` to find the default configuration directory.
Use `OPENCODE_CONFIG_DIR` if it overrides that directory. If
`OPENCODE_CLI_CONFIG_CONTENT` defines `plugins`, edit that array.

```json
{
  "plugins": ["@vladislavlad/opencode-v2-openspec-plugin@latest"]
}
```

Keep your other plugins and settings. You can replace `latest` with a specific
release to pin it.

</details>

## Upgrade

**Already on OpenCode 2?** Open **Settings → Check Versions** in the OpenSpec
sidebar. Choose **Update** next to **Plugin version**, reopen OpenCode and
select **Complete Update** if prompted. You can update OpenSpec tooling separately.

### Upgrade from OpenCode 1

1. Upgrade OpenCode to a compatible 2.x release. OpenCode can migrate the old global `tui.json` to `cli.json` on first launch.
2. In the global `cli.json` under `plugins`, replace the V1 package with `@vladislavlad/opencode-v2-openspec-plugin@latest`. Keep any existing plugin options. Add the V2 entry if the V1 entry is absent.
3. Reopen OpenCode in your project. V2 reads the existing `openspec/` directory and setup checkpoints. Use **Complete Update** if it appears.

Use **Settings → Check Versions** to see whether the project needs a refresh or
update. For a manual refresh, review `openspec update --dry-run`, then run `openspec update`
from the project. See the [OpenCode migration guide](https://opencode.ai/docs/migrate-v1).

## First run

If your project already has specs, open **Specifications** or select a change
to inspect it. You can jump straight to [Review](#review-and-archive).

For a new project, choose **Init** in the sidebar. The agent checks for
OpenSpec CLI 2.2 or newer, installs workflow skills, asks about your project
and offers to derive baseline specs. You can skip that step and start with
**Explore** or **Propose**. If setup stops, **Resume** continues from the
last completed stage.

The [OpenSpec installation guide](https://openspec.dev/docs/installation) covers
standalone binaries. The npm distribution of the CLI requires Node.js 22.20 or newer.

## Commands

| Command | What it does |
| --- | --- |
| `/openspec-view` | Open the fullscreen workspace for this session. |
| `/openspec-sidebar` | Hide or show the OpenSpec sidebar block and remember the choice. |
| `/opsx-config` | Set project context and rules in `openspec/config.yaml` or an existing `openspec/config.yml`. |
| `/opsx-baseline` | Derive specs from the implementation or refresh the existing baseline. Run `/opsx-config` first. |

The two `/openspec-` commands control the UI locally. Hiding the OpenSpec
block leaves Context, MCP and OpenCode’s `session.sidebar` setting alone.
You can still open `/openspec-view`. On hosts without the panel API, the
plugin keeps the sidebar and omits both UI commands.

OpenSpec 2.2 and newer install workflow skills under `.agents/skills/`. Use
`/openspec` to route a request or call a skill such as `/openspec-propose`
directly. The plugin also supports configured legacy `/opsx-*` templates.

## Fullscreen workspace

Click **⌜⌟ Expand** beside **Settings**, run `/openspec-view` or choose
**OpenSpec: Open fullscreen workspace** in the **OpenSpec UI** palette group.
On narrow terminals, **Browse** and **View** switch between the list and the
document.

Click the magnifier to search change names and spec text. Select a spec to
read its requirements, scenarios or Markdown source. Select a change to open
**Proposal**, **Design**, **Tasks** or **Review**. Use **← overview** to clear
the selection.

| Key | While browsing |
| --- | --- |
| `/` | Focus search. |
| `↑` `↓` and `Enter` | Select and open an item. |
| `Tab` | Switch tabs. |
| `←` `→` | Cycle through affected files in Review. |
| `Page Up` / `Page Down` | Scroll the document. |
| `Esc` | Return to chat when no input, question or dialog is active. |

### Work with the agent

The panel below the document previews the latest reply. Click **Ask anything…**
or **Reply** to write in the current session. The bottom row shows the agent,
model, provider and variant on the left. On the right, moving dots replace
`idle` during a turn. Context usage looks like `8.5K (3%)` when the limit is
known. A dash means there’s no measurement yet.

**Explore**, **Propose**, **Apply** and **Update** open the editor here.
From the sidebar, they open a dialog. Press `Enter` to send, `Shift+Enter`
for a new line, `Ctrl+C` to clear the focused editor or `Esc` to cancel.
Click outside the inline editor to browse and click back to resume. Send or
cancel the draft before starting another workflow. Closing the workspace
discards the inline draft. Your main chat draft stays intact.

**Questions** replaces the status row and animation for a single yes/no
question or a choice of up to five options. Click an answer or use `↑` `↓`
and `Enter`. Choose **Type your own answer** when offered. `Esc` leaves text
editing first, then dismisses the question from the list. Choose **← chat**
to leave it pending. Handle permissions and more complex forms in chat.

## Review and archive

1. Open a change and select **Review** to see added, modified, removed and
   renamed requirements by capability. Expand a requirement to read its text
   and scenarios. Renames show both names.
2. From the sidebar, click **Open panel** to continue in fullscreen Review.
   Click the path between **‹** and **›** to search affected files. Use the
   arrows to move between them.
3. Choose **Diff** to compare a requirement with the current spec at that
   exact capability path. Choose **Proposed** to read the delta on its own.
4. When all tasks are done, choose **Archive** on the change. From the
   overview, the action uses completed changes matching the filter and asks
   you to pick one if several match.

The Archive action asks the agent to run `openspec validate <name> --strict --type change`
before syncing or archiving, stop on failure, revalidate changed inputs and
check each affected main spec after sync. The agent runs these checks in the
project environment. The plugin cannot enforce them or lock project files.

**Looking for a past change?** Expand **▶ Archive** in the left pane. This
read-only list opens the saved documents. Archived reviews show the recorded
proposal without a diff because the archive has no pre-change baseline.

## Using the sidebar

**Specifications** groups capabilities by folder under `openspec/specs/`.
Search matches words across the spec name, purpose, requirements and scenarios.

**Changes** shows active and completed work. Open a card for its proposal,
design, task groups and review. Nested tasks and ordered lists keep their
structure. The card loads documents on demand and refreshes after the agent
finishes. Use **Retry reading change** after a read error. Reopen the card
after external edits.

**Task progress** is independent of agent activity. Pending tasks have no
symbol. **Apply** asks the agent to mark the current task `[~]`, which shows
a spinner that stays still in archived changes. Only `[x]` and `[X]` count
as complete and show a checkmark.

**Actions** use your selected model and variant. Explore runs in **Plan**.
Propose, Apply, Archive, Init, Config, Baseline and updates run in **Build**.
If editing a command changes its agent, confirm the new selection before sending.
Delete asks for confirmation. Actions wait for the active turn to finish.

The sidebar reads templates from OpenCode's ordered configuration sources,
including project command files that link to templates elsewhere in the project.
Command metadata and executable frontmatter do not control the sidebar action.
Shell interpolation in sidebar templates is unsupported. Commands run directly
from the OpenCode composer use the host's normal behavior.

## Setup and updates

Baseline derivation offers an **Overview** or **Deep** scan. You can choose
whether to use subagents and how many may run per batch. The same options are
available through `/opsx-baseline`. After Init or Refresh, the sidebar rechecks
the catalog automatically while OpenCode loads the skills. If OpenCode rejects
the reload, use **Retry commands** to try again.

### Settings

| Action | When to use it |
| --- | --- |
| **Check Versions** | Recheck project tooling and registry versions without starting an agent turn. |
| **Update** | Update the plugin or tooling when a newer version is available. |
| **Update All** | Update both components when both have newer versions. |
| **Refresh OpenSpec** | Verify or repair tooling when no tooling update takes precedence. |
| **Complete Update** | After restarting, apply pending migration steps and see the release notes. |

The project tooling version comes from the last successful setup or refresh,
with older skill stamps as a fallback. Refresh reloads the skills in the current
session and records the verified CLI version.

The refresh prompt uses `openspec version --json` to identify the active CLI
and checks the update plan once. It skips optional global changes when the
project has its own skills. It asks the agent to report the result briefly
and get confirmation before removing or replacing another tool's files.

### Recover from a read error

The sidebar reads project data every 3 seconds during a turn, every 15 seconds
while idle and when a turn finishes. If a read fails, the last successful view
stays visible. Actions that depend on it remain disabled until the project is
readable again. Wait for the next poll or choose **Retry reading** or
**Check Versions**. If the first read fails, **Retry reading** appears and **Init**
stays hidden until the plugin knows the project state.

## Development

```sh
bun install --frozen-lockfile
bun run lint
bun run typecheck
bun run build
bun run test
bunx --no-install openspec validate --all --strict
npm pack --dry-run
```

Builds produce `dist/index.js` and use OpenCode's OpenTUI and Solid runtime.
To try a local build, add the absolute package directory to the global `plugins`
array in `cli.json`. See [AGENTS.md](AGENTS.md) for the code layout and
the [release runbook](docs/releasing.md) for the V1 and V2 release process.

## License

[MIT](LICENSE) © Vladislav Kartashov
