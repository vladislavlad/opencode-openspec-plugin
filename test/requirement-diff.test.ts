import { expect, test } from "bun:test"
import { parseSpec } from "../src/lib/spec-driven"
import { requirementDiff } from "../src/lib/requirement-diff"
import { readChangeArtifacts } from "../src/lib/change-docs"

const old = "## Requirements\r\n### Requirement: Token\r\nSHALL expire\r\n\r\n#### Scenario: Timeout\r\n- **WHEN** idle\r\n- **THEN** old\r\n"
const spec = parseSpec("identity/auth", old, true)
const delta = { kind: "Modified", title: "Token", body: "SHALL expire\n\n#### Scenario: Timeout\n- **WHEN** idle\n- **THEN** new" } as const

test("line comparison preserves original source and isolates changed steps", () => {
  expect(spec.source).toBe(old)
  const lines = requirementDiff(spec, delta)
  expect(lines).toContainEqual({ sign: "-", text: "- **THEN** old" })
  expect(lines).toContainEqual({ sign: "+", text: "- **THEN** new" })
  expect(lines).toContainEqual({ sign: " ", text: "#### Scenario: Timeout" })
  expect(requirementDiff(spec, { ...delta, body: delta.body.replace("new", "old") })).toBe("No text differences.")
})

test("missing and ambiguous baselines cannot fabricate a replacement", () => {
  expect(requirementDiff(undefined, delta)).toContain("No unique")
  expect(requirementDiff({ ...spec, requirements: spec.requirements.concat(spec.requirements) }, delta)).toContain("No unique")
  expect(requirementDiff(spec, { ...delta, kind: "Added" })).toContain("Already present")
  expect(requirementDiff(undefined, { ...delta, kind: "Added", body: "new" })).toEqual([{ sign: "+", text: "new" }])
  expect(requirementDiff(spec, { ...delta, kind: "Removed" })).toContainEqual({ sign: "-", text: "- **THEN** old" })
})

test("archive reads only listed documents for the chosen entry, including tasks", async () => {
  const paths: string[] = []
  const result = await readChangeArtifacts({
    async list(path) { paths.push(path); return [{ name: "tasks.md", type: "file" }] },
    async read(path) { paths.push(path); return "- [x] Done" },
  }, "2026-12-25-demo", true)
  expect(result.tasks).toBe("- [x] Done")
  const base = "openspec/changes/archive/2026-12-25-demo"
  expect(paths).toEqual([base, base + "/tasks.md"])
})
