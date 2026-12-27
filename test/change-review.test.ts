import { expect, test } from "bun:test"
import { parseDelta } from "../src/lib/change-review"
import { readChangeArtifacts } from "../src/lib/change-docs"
import type { FileClient } from "../src/lib/openspec"

const delta = [
  "## ADDED Requirements", "### Requirement: New", "New SHALL work", "#### Scenario: Example",
  "~~~md", "## REMOVED Requirements", "### Requirement: Ignore", "~~~",
  "## MODIFIED Requirements", "### Requirement: Edited", "Updated text",
  "## REMOVED Requirements", "### Requirement: Old", "**Reason** deprecated",
  "## RENAMED Requirements", "- FROM: `### Requirement: Before`", "- TO: `### Requirement: After`",
].join("\r\n")

test("all four operations keep the proposed text and ignore examples", () => {
  const items = parseDelta(delta)
  expect(items.map((i) => [i.kind, i.title])).toEqual([
    ["Added", "New"], ["Modified", "Edited"], ["Removed", "Old"], ["Renamed", "Before → After"],
  ])
  expect(items[0].body).toContain("#### Scenario: Example")
  expect(items[1].body).toBe("Updated text")
  expect(items[2].body).toContain("deprecated")
})

test.each(["", "## RENAMED Requirements\n- FROM: old", "## MODIFIED Requirements\n### Requirement:"])("bad delta %j cannot become an empty review", (text) => {
  expect(() => parseDelta(text)).toThrow()
})

test("review preserves full area paths and reports partial directory and file failures", async () => {
  const root = "openspec/changes/feature"
  const dir = (name: string) => ({ name, type: "directory" as const })
  const file = (name: string) => ({ name, type: "file" as const })
  const client: FileClient = {
    async list(path) {
      if (path === root) return [file("proposal.md"), file("design.md"), dir("specs")]
      if (path === root + "/specs") return ["b", "a", "lost", "incomplete"].map(dir)
      if (path.endsWith("/lost")) throw Error()
      return path.endsWith("/shared") ? [file("spec.md")] : [dir("shared")]
    },
    async read(path) {
      if (path.endsWith("design.md") || path.includes("incomplete")) throw Error()
      return path.endsWith("proposal.md") ? "Why" : delta
    },
  }
  const result = await readChangeArtifacts(client, "feature")
  expect(result.failures).toEqual(["design.md", "specs/incomplete/shared/spec.md", "specs/lost"])
  expect(result.proposal).toBe("Why")
  expect(result.review?.map((c) => c.path)).toEqual(["a/shared", "b/shared"])
})

test.each([
  "## MODIFIED Requirments\n### Requirement: Lost\nNew description",
  "## Unexpected\n### Requirement: Lost\nNew description",
  "## REMOVED Requirements",
])("a malformed second section cannot silently truncate Review: %s", bad => {
  expect(() => parseDelta(delta + "\n" + bad)).toThrow()
})

test("ordinary headings and fenced examples are allowed alongside operations", () => {
  expect(parseDelta("## Purpose\nA sample\n" + delta + "\n## Notes\nMore context")).toHaveLength(4)
})
