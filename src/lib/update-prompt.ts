// The update turn: bump the plugin and/or the openspec CLI. Everything here needs a shell or an
// edit outside `openspec/`, so it stays with the agent.
import { CLI_PKG, MIN_OPENCODE_VERSION, PLUGIN_PKG } from "./updates"
import { OPENSPEC_SKILLS } from "./openspec-tooling"
import { PROJECT_CONFIG_RULE } from "./prompt-style"

// What an update turn should touch. Plugin carries `current` so the agent can stamp the migration
// flag; CLI only needs the target. Fields are independent – Update All passes both.
export interface UpdateTargets {
  plugin?: { current: string; next: string }
  cli?: { next: string }
}

// The plugin is bumped by editing its `cli.json` specifier (opencode reinstalls on restart), the CLI
// by a global install + `openspec update`. Only the plugin block writes the migration flag.
export function buildUpdatePrompt(t: UpdateTargets): string {
  const parts = ["Update the OpenSpec tooling as described below. Do ONLY the steps listed – do not touch anything else.", PROJECT_CONFIG_RULE]
  if (t.plugin) {
    parts.push(
      "",
      "## Update the plugin",
      `1. Find the global OpenCode V2 \`cli.json\`: use \`OPENCODE_CONFIG_DIR/cli.json\` when overridden, otherwise \`$XDG_CONFIG_HOME/opencode/cli.json\` or \`~/.config/opencode/cli.json\`. There is no project-local CLI config. Check \`OPENCODE_CLI_CONFIG_CONTENT\` too: if its plugins override owns this entry, explain that override and stop instead of editing an ineffective file. The \`"plugins"\` array contains "${PLUGIN_PKG}" (optionally with a \`@version\` suffix). Entries are strings or objects with \`package\` and \`options\`; edit only the package specifier and preserve options, comments and other entries. Do not edit V1 \`tui.json\` or the server \`opencode.json\`.`,
      `   - If that entry is a local filesystem path or file URL, this is a dev checkout: SKIP the plugin update and tell me so. V2 loads local CLI plugins by package directory, using a physical tui entrypoint.`,
      `2. Confirm OpenCode is >=${MIN_OPENCODE_VERSION} and <3.0.0; stop and explain if it is not. Set the specifier to \`"${PLUGIN_PKG}@${t.plugin.next}"\`.`,
      "3. In the selected project configuration, add this block. Preserve all other fields and comments. Set `schema: spec-driven` if creating the file.",
      "```yaml",
      "plugin:",
      "  update-in-progress:",
      `    old: ${t.plugin.current}`,
      `    new: ${t.plugin.next}`,
      "```",
    )
  }
  if (t.cli) {
    parts.push(
      "",
      "## Refresh OpenSpec",
      "Do all four steps in order. This task requires editing the project YAML even when the CLI is current. Filter output locally to version, install metadata, counts, failures and risky paths. Do not dump full JSON or config, read source, Git history, caches or skill bodies. No web research or template comparisons.",
      `1. Run \`openspec version --json\`. Keep ${t.cli.next} or newer. Only if older, use install.scope and install.packageManager to upgrade this copy. For global npm use Node.js >=22.20.0 and \`npm i -g ${CLI_PKG}@${t.cli.next}\`. For standalone use \`openspec install ${t.cli.next}\`. For other global managers use the reported manager. Stop if scope or owner is unclear. Verify the active version after upgrading.`,
      "2. Run `openspec update --dry-run --json` once. Keep the existing skills scope. With project skills, skip the optional global preview (globalSkills.write=possible), even with asks=true. Check only affected paths for edits, including actual global writes. Stop on failures, possible loss of customizations or a plan to delete a required workflow without replacement. Ask before removing or replacing another tool's files. Never use --force.",
      "3. Run `openspec update` noninteractively only for pending changes in the active scope.",
      `   Before proceeding, verify SKILL.md by file existence in the active scope (.agents/skills for project): ${OPENSPEC_SKILLS.join(", ")}. For missing project skills only, if safe, run \`openspec init --tools opencode --profile core --scope project\` and recheck. Stop if skills remain missing. Never switch a global install to project.`,
      `4. On success, even if already up to date, run \`openspec --version\` again. Require >=${t.cli.next}. Use the edit tool to set \`plugin.tooling-version\` in the selected config to the actual X.Y.Z. Edit only this key under the top-level plugin mapping. If plugin is absent, append these lines with the real version:`,
      "```yaml",
      "plugin:",
      "  tooling-version: \"X.Y.Z\"",
      "```",
      "Preserve fields and comments. Add `schema: spec-driven` only to a new file. On failure keep the previous value.",
      "Read back the tooling-version line from disk. If missing or incorrect, report failure. Reply in the user's language in at most three lines with scope, config path and saved version or the specific blocker.",
    )
  }
  if (t.plugin) parts.push("", "## Finally", "If you updated the plugin specifier, tell me to reopen OpenCode to load the new plugin.")
  return parts.join("\n")
}
