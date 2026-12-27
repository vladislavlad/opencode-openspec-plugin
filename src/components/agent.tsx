import type { Context } from "@opencode/plugin/tui/context"
import { fg, parseColor, RGBA, StyledText } from "@opentui/core"
import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"
import type { Command } from "./command-dialog"
import { sessionContext } from "../lib/location"
import { themeColors, type Theme, type Color } from "../lib/theme"

export function agentInfo(api: Context, location: Context["location"], id: string) {
  const agents = api.data.location?.agent?.list(location)?.filter(a => !a.hidden) ?? []
  const index = agents.findIndex(a => a.id === id)
  const agent = agents[index]
  const palette = api.theme.categorical ?? []
  const step = api.theme.background.base.r < 0.5 ? 400 : 600
  const fallback = id === "build" ? api.theme.text.feedback.info?.base : undefined
  const color = agent?.color?.startsWith("#") ? agent.color
    : palette[index % palette.length]?.[step] ?? fallback ?? themeColors(api.theme).accent
  const name = agent?.name || id
  return { color, label: name.charAt(0).toUpperCase() + name.slice(1) }
}

export function providerName(api: Context, location: Context["location"], id: string) {
  return api.data.location?.provider?.list(location)?.find(p => p.id === id)?.name ?? id
}

// OpenCode's chat scanner isn't exported by the plugin API. Match its two passes
// and asymmetric pauses, including the fading trail at each edge.
export function activityFrames(color: Color) {
  const { r, g, b } = parseColor(color)
  const tint = (alpha: number, gain = 1) => RGBA.fromValues(
    Math.min(1, r * gain), Math.min(1, g * gain), Math.min(1, b * gain), alpha,
  )
  const trail = [tint(1), tint(0.9, 1.15), ...[1, 2, 3, 4].map(i => tint(0.65 ** i))].map(c => fg(c)("■"))
  function pass(reverse: boolean, pause: number) {
    // The return pass starts one cell in from the right edge.
    const steps = reverse ? 7 : 8
    return Array.from({ length: steps + pause }, (_, tick) => {
      const progress = tick < steps ? tick / (steps - 1) : 1 - (tick - steps) / pause
      const dot = fg(tint(0.6 * (0.3 + 0.7 * progress)))("⬝")
      const head = (tick < steps ? tick : tick - 1) + (reverse ? 1 : 0)
      const cells = Array.from({ length: 8 }, (_cell, i) => trail[head - i] ?? dot)
      return new StyledText(reverse ? cells.reverse() : cells)
    })
  }
  return [...pass(false, 9), ...pass(true, 30)]
}

function ActivityDots(props: { color: Color }) {
  const frames = createMemo(() => activityFrames(props.color))
  const [frame, setFrame] = createSignal(0)
  const timer = setInterval(() => setFrame(i => (i + 1) % frames().length), 40)
  onCleanup(() => clearInterval(timer))
  return <text ref={el => createEffect(() => { el.content = frames()[frame()] })} />
}

export function WorkspaceStatus(props: { api: Context; sessionID: string; busy: boolean; theme: Theme; command?: Command; focused: boolean }) {
  const { api, theme } = props
  const session = () => api.data.session.get(props.sessionID)
  const location = () => session()?.location ?? api.location
  const agent = createMemo(() => agentInfo(api, location(), props.command?.agent ?? session()?.agent ?? "build"))
  const model = createMemo(() => {
    if (props.command) return props.command.model
    const saved = session()?.model
    if (props.busy && saved) return saved
    const selected = api.ui.model.current()
    return selected ? { ...selected, id: selected.modelID } : saved
  })
  const context = createMemo(() => sessionContext(api, props.sessionID) ?? "—")
  return (
    <box flexDirection="row" justifyContent="space-between" height={1} gap={1}>
      <text height={1} minWidth={0} flexShrink={1} wrapMode="none" truncate fg={theme().textMuted}>
        <span style={{ fg: props.focused ? agent().color : theme().borderSubtle }}>{agent().label}</span>
        <Show when={model()}>{m => <>
          {" · "}<span style={{ fg: theme().text }}>{m().id}</span>
          {" " + providerName(api, location(), m().providerID)}
          {m().variant ? " · " + m().variant : ""}
        </>}</Show>
      </text>
      <box height={1} flexShrink={0} flexDirection="row">
        <Show when={props.busy} fallback={<text fg={theme().textMuted}>idle</text>}>
          <ActivityDots color={agent().color} />
        </Show>
        <text fg={theme().textMuted} wrapMode="none">{" · " + context()}</text>
      </box>
    </box>
  )
}
