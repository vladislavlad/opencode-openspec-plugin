# OpenCode OpenSpec plugin

A terminal sidebar for [OpenCode](https://opencode.ai) that keeps
[OpenSpec](https://openspec.dev) specifications and changes next to your chat.

- **Specs** let you browse capabilities and search requirements and scenarios.
- **Changes** show proposals, design notes and live task progress.
- **Workflow actions** let you explore, propose, apply and archive from the sidebar.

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

## Upgrade from OpenCode 1

1. Upgrade OpenCode to a compatible 2.x release. OpenCode can migrate the old global `tui.json` to `cli.json` on first launch.
2. In the global `cli.json` under `plugins`, replace the V1 package with `@vladislavlad/opencode-v2-openspec-plugin@latest`. Keep any existing plugin options. Add the V2 entry if the V1 entry is absent.
3. Reopen OpenCode in your project. V2 reads the existing `openspec/` directory and setup checkpoints. Use **Complete Update** if it appears.

Use **Settings → Refresh OpenSpec** to refresh existing workflow skills. For a
manual refresh, review `openspec update --dry-run`, then run `openspec update`
from the project. See the [OpenCode migration guide](https://opencode.ai/docs/migrate-v1).

## First run

Open a project session and choose **Init** in the sidebar. The setup turn checks
for OpenSpec CLI 2.2 or newer, installs the project skills, asks about your
project and offers to derive baseline specs. You can skip deriving specs and
start with **Explore** or **Propose**. If setup stops, **Resume** continues from
the last completed stage.

The [OpenSpec installation guide](https://openspec.dev/docs/installation) covers
standalone binaries. The npm distribution of the CLI requires Node.js 22.20 or newer.

## Commands

| Command | What it does |
| --- | --- |
| `/opsx-config` | Set project context and rules in `openspec/config.yaml` or an existing `openspec/config.yml`. |
| `/opsx-baseline` | Derive specs from the implementation or refresh the existing baseline. Run `/opsx-config` first. |

OpenSpec 2.2 and newer install workflow skills under `.agents/skills/`. Use
`/openspec` to route a request or call a skill such as `/openspec-propose` directly.
The sidebar supports configured legacy `/opsx-*` command templates too.

## Using the sidebar

**Specifications** groups capabilities by their folders under `openspec/specs/`.
Search matches words across the spec name, purpose, requirements and scenarios.
Open a matching spec to see the requirements and expand their scenarios.

**Changes** shows active and completed work. Open a card to see task groups, the
proposal and design. Nested tasks and ordered lists keep their structure. Only
`[x]` and `[X]` count as complete. Completed cards offer **Archive** after review.

**Actions** use your selected model and variant. Explore runs in **Plan**.
Propose, Apply, Archive, Init, Config, Baseline and updates run in **Build**.
Explore, Propose, Apply and Update open an editable command dialog that shows
the execution settings. The main draft stays intact when you run or cancel it.
Delete asks for confirmation. Actions wait for the active turn to finish.

The sidebar reads templates from OpenCode's ordered configuration sources,
including project command files that link to templates elsewhere in the project.
Command metadata and executable frontmatter do not control the sidebar action.
Shell interpolation in sidebar templates is unsupported. Commands run directly
from the OpenCode composer use the host's normal behavior.

## Setup and updates

Baseline derivation offers an **Overview** or **Deep** scan. You can choose
whether to use subagents and how many may run per batch. The same options are
available through `/opsx-baseline`. After Init, use **Retry commands** if OpenCode
could not reload the new skills.

In **Settings**, **Update** prepares a newer plugin version for the next launch.
**Refresh OpenSpec** updates the project skills, reloads them in the current
session and records the verified CLI version. Run it if the tooling version
shows **Not checked**. After restarting with a new plugin version, **Complete
Update** applies any migration steps and shows the release notes.

## Development

```sh
bun install --frozen-lockfile
bun run lint
bun run typecheck
bun run build
bun run test
```

Builds produce `dist/index.js` and use OpenCode's OpenTUI and Solid runtime.
To try a local build, add the absolute package directory to the global `plugins`
array in `cli.json`. See [AGENTS.md](AGENTS.md) for the code layout and
the [release runbook](docs/releasing.md) for the V1 and V2 release process.

## License

[MIT](LICENSE) © Vladislav Kartashov
