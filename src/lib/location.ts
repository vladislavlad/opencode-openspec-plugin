import type { Context } from "@opencode/plugin/tui/context"

export function currentSession(api: Context): string | undefined {
  const route = api.ui.router.current()
  return route.type === "session" ? route.sessionID : undefined
}

export function projectLocation(api: Context, sessionID = currentSession(api)) {
  return (sessionID ? api.data.session.get(sessionID)?.location : undefined) ?? api.location ?? api.data.location.default()
}

// Session totals accumulate across turns. Only the last measured step describes the window.
export function sessionContext(api: Context, sessionID: string) {
  const session = api.data.session.get(sessionID)
  const messages = api.data.session.message?.list(sessionID)
  if (!session || !messages?.length) return
  const boundary = session.revert?.messageID
  const end = boundary ? messages.findIndex(m => m.id === boundary) : messages.length
  for (let i = end - 1; i >= 0; i--) {
    const message = messages[i]
    if (message.type === "compaction" && message.status === "completed") return
    if (message.type !== "assistant" || !message.tokens) continue
    const { input, output, reasoning, cache } = message.tokens
    const used = input + output + reasoning + cache.read + cache.write
    if (used <= 0) return
    const model = api.data.location.model.list(session.location)?.find(
      m => m.providerID === message.model.providerID && m.id === message.model.id,
    )
    const limit = model?.limit.context
    const percent = limit ? ` (${Math.round(used / limit * 100)}%)` : ""
    const count = used < 1000 ? String(used) : (used / 1000).toFixed(1) + "K"
    return count + percent
  }
}

export function sessionRunning(api: Context, sessionID = currentSession(api)) {
  if (!sessionID) return false
  const { session, job } = api.data
  if (session.status(sessionID) === "running") return true
  if (job?.list(sessionID).some((entry) => entry.kind === "subagent" && entry.status === "running")) return true

  // OpenCode queues a subagent report before waking the parent. A report left over from
  // an earlier turn can remain in the inbox after the user interrupts that turn.
  const reports = session.pending?.list(sessionID).filter(
    (item) => item.type === "synthetic" && item.payload.metadata?.source === "subagent",
  )
  if (!reports?.length) return false
  const lastIdle = session.message?.list(sessionID).findLast((entry) => entry.type === "idle")
  return reports.some((item) => item.time.created > (lastIdle?.time.created ?? -Infinity))
}
