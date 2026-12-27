import { expect, test } from "bun:test"
import { buildUpdatePrompt } from "../src/lib/update-prompt"
import { collectMigrations } from "../src/lib/migrations"

test("V2 updater preserves CLI config objects and guards host compatibility", () => {
  const text = buildUpdatePrompt({ plugin: { current: "2.0.0", next: "2.0.1" } })
  for (const token of ["cli.json", "XDG_CONFIG_HOME", "OPENCODE_CONFIG_DIR", "OPENCODE_CLI_CONFIG_CONTENT", '"plugins"', "package", "preserve options", "comments", "SKIP", ">=2.4.1", "old: 2.0.0", "new: 2.0.1"]) expect(text).toContain(token)
  expect(text).toContain("@vladislavlad/opencode-v2-openspec-plugin@2.0.1")
  expect(text).toContain("reopen OpenCode")
  expect(text).not.toContain("tuple")
})

test("CLI-only refresh records the version verified after updating without asking for a restart", () => {
  const text = buildUpdatePrompt({ cli: { next: "2.4.1" } })
  expect(text).toContain("`openspec update --dry-run --json`")
  expect(text).toContain("Keep the existing skills scope")
  expect(text).toContain("Run `openspec update` noninteractively")
  expect(text).toContain("already up to date")
  expect(text).toContain("run `openspec --version` again")
  expect(text).toContain("`plugin.tooling-version`")
  expect(text).not.toContain("reopen OpenCode")
  expect(text).not.toContain("update-in-progress")
})

test("the V2 release has one set of user-facing notes without data migration", () => {
  const entries = collectMigrations("1.0.0", "2.0.0")
  expect(entries).toHaveLength(1)
  expect(entries[0]?.instructions).toBe("")
  expect(entries[0]?.releaseNotes.join(" ")).toContain("OpenCode 2")
})

test("refresh uses the active CLI report, limits context and protects other integrations", () => {
  const cli = { next: "2.4.2" }
  const plugin = { current: "1.0.0", next: "1.0.1" }
  for (const targets of [{ cli }, { cli, plugin }]) {
    const text = buildUpdatePrompt(targets)
    const steps = ["openspec version --json", "openspec update --dry-run --json", "Run `openspec update` noninteractively", "run `openspec --version` again", "plugin.tooling-version"]
    let previous = -1
    for (const step of steps) {
      const position = text.indexOf(step)
      expect(position).toBeGreaterThan(previous)
      previous = position
    }
    expect(text).toContain("install.packageManager")
    expect(text).toContain("npm i -g @fission-ai/openspec@2.4.2")
    expect(text).toContain("globalSkills.write=possible")
    expect(text).toContain("Ask before removing or replacing another tool's files")
    expect(text).toContain("Never use --force")
    expect(text).toContain("openspec-explore")
    expect(text).toContain("Read back the tooling-version line from disk")
    expect(text).toContain('plugin:\n  tooling-version: "X.Y.Z"')
    expect(text).toContain("delete a required workflow without replacement")
    expect(text).toContain("Filter output locally")
    expect(text).toContain("only for pending changes in the active scope")
    expect(text).toContain("at most three lines")
    expect(text).toContain("No web research or template comparisons")
    expect(text).toContain("On failure keep the previous value")
  }
  expect(buildUpdatePrompt({ plugin })).not.toContain("openspec version --json")
})
