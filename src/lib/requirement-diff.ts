import { diffLines } from "diff"
import type { RequirementDelta } from "./change-review"
import type { OpenSpecSpec } from "./spec-driven"

export interface DiffLine {
  sign: "+" | "-" | " " | "…"
  text: string
}

// Compare a requirement only against the same capability. Hide the middle of
// long equal runs, leaving context around each edit, including scenario steps.
export function requirementDiff(spec: OpenSpecSpec | undefined, item: RequirementDelta): DiffLine[] | string {
  const matches = spec?.requirements.filter(r => r.name === item.title) ?? []
  if (item.kind === "Renamed") return "Rename only. Both names are shown above."
  if (item.kind === "Added" && matches.length) return "Already present in the current spec."
  const adding = item.kind === "Added"
  const before = adding ? "" : matches.length === 1 ? matches[0].source : undefined
  if (before === undefined) return "No unique current requirement to compare."
  const after = item.kind === "Removed" ? "" : item.body
  if (before === after) return "No text differences."
  const parts = diffLines(before, after, { maxEditLength: 1000, timeout: 100 })
  if (!parts) return "Comparison too large. Showing proposed text."
  const lines: DiffLine[] = []
  for (const [i, part] of parts.entries()) {
    const sign = part.added ? "+" : part.removed ? "-" : " "
    const rows = part.value.replace(/\n$/, "").split("\n")
    const start = i ? 2 : 0
    const end = rows.length - (i < parts.length - 1 ? 2 : 0)
    for (const [n, text] of rows.entries()) {
      if (sign === " " && end > start + 1 && n >= start && n < end) {
        if (n === start) lines.push({ sign: "…", text: (end - start) + " unchanged lines" })
      } else lines.push({ sign, text })
    }
  }
  return lines
}
