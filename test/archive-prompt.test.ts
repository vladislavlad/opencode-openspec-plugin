import { expect, test } from "bun:test"
import { archivePrompt } from "../src/lib/archive-prompt"

test.each(["", "two targets", "--all", "../other", "name;whoami", "archive", "a\nb"])("rejects ambiguous archive target %j", (name) => {
  expect(() => archivePrompt(name, "workflow")).toThrow()
})

test("validation precedes the workflow and must succeed again if inputs change", () => {
  const prompt = archivePrompt("billing-2", "Workflow goes here")
  expect(prompt).toContain("openspec validate billing-2 --strict --type change")
  expect(prompt).toContain("the CLI is unavailable")
  expect(prompt).toContain("Revalidate if the inputs change")
  expect(prompt).toContain("openspec validate <id> --type spec --strict")
  expect(prompt).toEndWith("Workflow goes here")
})
