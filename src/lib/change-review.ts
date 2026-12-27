import { closesCodeFence, openCodeFence } from "./code-fence"
import type { FileClient } from "./openspec"

export const operations = ["Added", "Modified", "Removed", "Renamed"] as const
type Operation = typeof operations[number]
export interface RequirementDelta {
  kind: Operation
  title: string
  body: string
}
export interface CapabilityReview {
  path: string
  items: RequirementDelta[]
}

// Keep the original description and scenarios together. Examples can contain entire fake deltas.
export function parseDelta(content: string): RequirementDelta[] {
  const items: RequirementDelta[] = []
  const lines = content.replace(/\r\n?/g, "\n").split("\n")
  let fence: string | null = null
  let kind: Operation | undefined
  let from: string | undefined
  let sectionStart = 0
  let start = -1
  const finish = (end: number) => {
    if (start >= 0) items[items.length - 1].body = lines.slice(start, end).join("\n").trim()
    if (from) throw new Error("Incomplete rename")
    start = -1
  }
  const finishSection = (end: number) => {
    finish(end)
    if (kind && items.length === sectionStart) throw new Error("Empty delta section")
    sectionStart = items.length
  }
  for (const [i, raw] of lines.entries()) {
    if (fence) {
      if (closesCodeFence(raw, fence)) fence = null
      continue
    }
    fence = openCodeFence(raw)
    if (fence) continue
    const line = raw.trim()
    if (/^##\s/.test(line)) {
      finishSection(i)
      const section = /^##\s+(\w+)\s+Requirements$/i.exec(line)?.[1].toLowerCase()
      kind = operations.find((op) => op.toLowerCase() === section)
      if (!kind && (section || /^##\s+(added|modified|removed|renamed)\b/i.test(line))) throw new Error("Unknown delta section")
      continue
    }
    if (!kind) {
      if (/^###\s+Requirement:/i.test(line)) throw new Error("Requirement outside a delta section")
      continue
    }
    if (kind === "Renamed") {
      if (!line) continue
      const pair = /^[-*]?\s*(FROM|TO):\s*`?(?:###\s+Requirement:\s*)?([^`]+?)`?$/i.exec(line)
      if (!pair || !pair[2].trim()) throw new Error("Invalid rename")
      if (pair[1].toUpperCase() === "FROM" && !from) from = pair[2].trim()
      else if (pair[1].toUpperCase() === "TO" && from) {
        items.push({ kind, title: from + " → " + pair[2].trim(), body: "" })
        from = undefined
      } else throw new Error("Incomplete rename")
    } else if (/^###\s/.test(line)) {
      finish(i)
      const title = /^###\s+Requirement:\s*(.+)$/i.exec(line)?.[1].trim()
      if (!title) throw new Error("Invalid requirement heading")
      items.push({ kind, title, body: "" })
      start = i + 1
    }
  }
  finishSection(lines.length)
  if (!items.length || fence) throw new Error("Unreadable delta")
  return items
}

// Only descend through entries reported by the project API, never through the summary poll.
export async function readReview(client: FileClient, root: string, failures: string[]): Promise<CapabilityReview[]> {
  const results: CapabilityReview[] = []
  async function visit(path: string) {
    const dir = path ? "specs/" + path : "specs"
    let entries
    try {
      entries = await client.list(root + "/" + dir)
    } catch {
      failures.push(dir)
      return
    }
    for (const entry of entries) {
      if (entry.type === "directory") {
        if (!entry.name || entry.name.startsWith(".") || /[\\/]/.test(entry.name)) continue
        await visit(path ? path + "/" + entry.name : entry.name)
      } else if (entry.name === "spec.md") {
        const file = dir + "/spec.md"
        try {
          results.push({ path: path || "specs", items: parseDelta(await client.read(root + "/" + file)) })
        } catch {
          failures.push(file)
        }
      }
    }
  }
  await visit("")
  return results.sort((a, b) => a.path.localeCompare(b.path))
}
