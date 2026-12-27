import type { Context } from "@opencode/plugin/tui/context"
import type { TextareaRenderable } from "@opentui/core"
import { createMemo, onCleanup, onMount, type JSX } from "solid-js"
import { themeColors, type Color } from "../lib/theme"
import { agentInfo, providerName } from "./agent"
import { Button } from "./primitives"

export interface Command {
  value: string
  agent: "plan" | "build"
  model: { id: string; providerID: string; variant?: string }
  location: Context["location"]
}

const title = "Run OpenSpec command"

export function editCommand(api: Context, command: Command): Promise<string | undefined> {
  const { dialog } = api.ui
  const { value, model, agent } = command
  const label = agent === "plan" ? "Plan" : "Build"
  if (!dialog.show) {
    return dialog.prompt({
      title, value,
      description: `Agent: ${label}\nModel: ${model.providerID}/${model.id}\nVariant: ${model.variant ?? "default"}`,
    })
  }
  return new Promise(resolve => {
    const submit = (text: string) => {
      resolve(text)
      dialog.clear()
    }
    dialog.show(() => <CommandEditor {...command} api={api} submit={submit} />, () => resolve(undefined))
  })
}

export function CommandSurface(props: { api: Context; color: Color; background?: Color; children: JSX.Element }) {
  return (
    <box border={["left"]} borderColor={props.color} backgroundColor={props.background ?? props.api.theme.background.raised?.high}
      paddingX={2} paddingY={1} gap={1}>
      {props.children}
    </box>
  )
}

export function CommandEditor(props: Command & {
  api: Context
  submit: (text: string) => void
  cancel?: () => void
  remember?: (text: string) => void
  register?: (input: TextareaRenderable) => void
  focused?: boolean
  children?: JSX.Element
}) {
  const { api, model, location, cancel } = props
  const theme = () => themeColors(api.theme)
  const background = () => api.theme.background.raised?.high ?? theme().raised
  const agent = createMemo(() => agentInfo(api, location, props.agent))
  const focused = () => !cancel || props.focused
  let input!: TextareaRenderable
  const run = () => props.submit(input.plainText)
  onMount(() => {
    if (!cancel) api.ui.dialog.set({ size: "large" })
    else props.register?.(input)
    input.gotoBufferEnd()
    // Let the opening click finish before the session panel restores its focus.
    const timer = setTimeout(() => { if (!input.isDestroyed) input.focus() }, 1)
    onCleanup(() => clearTimeout(timer))
  })
  api.keymap.layer(() => ({
    mode: cancel ? "base" : "modal", target: () => input, priority: 1,
    commands: [
      { bind: "return", run },
      { bind: "ctrl+c", run: () => input.clear() },
      ...(cancel ? [{ bind: "escape", run: cancel }] : []),
    ],
  }))
  return (
    <box paddingX={cancel ? 0 : 2} paddingBottom={cancel ? 0 : 1} gap={cancel ? 0 : 1}>
      {!cancel && (
        <box flexDirection="row" justifyContent="space-between">
          <text fg={theme().text}><b>{title}</b></text>
          <Button theme={theme} color={theme().textMuted} label="esc" onClick={() => api.ui.dialog.clear()} />
        </box>
      )}
      <CommandSurface api={api} color={focused() ? agent().color : theme().borderSubtle}>
        <textarea ref={el => { input = el }} initialValue={props.value} width="100%" wrapMode="word"
          minHeight={cancel ? 1 : 4} maxHeight={focused() ? 4 : 1}
          textColor={theme().text} focusedTextColor={theme().text} cursorColor={cancel ? theme().text : agent().color} cursorStyle={{ style: "block", blinking: !!cancel }}
          backgroundColor={background()} focusedBackgroundColor={background()}
          keyBindings={[{ name: "return", action: "submit" }, { name: "return", shift: true, action: "newline" }]}
          onContentChange={() => props.remember?.(input.plainText)}
          onKeyDown={key => {
            if (!cancel || key.name !== "escape") return
            key.preventDefault()
            key.stopPropagation()
            cancel()
          }}
          onSubmit={run} />
        {props.children ?? (
          <text wrapMode="word" fg={theme().textMuted}>
            <span style={{ fg: agent().color }}>{agent().label}</span>{" · "}
            <span style={{ fg: theme().text }}>{model.id}</span>{" " + providerName(api, location, model.providerID) + " · "}
            <span style={{ fg: theme().warning }}><b>{model.variant ?? "default"}</b></span>
          </text>
        )}
      </CommandSurface>
      {!cancel && (
        <box flexDirection="row" flexWrap="wrap" justifyContent="space-between">
          <text fg={theme().textMuted}>shift+enter New line</text>
          <Button theme={theme} color={theme().interactive} shortcut="enter" label="Run" onClick={run} />
        </box>
      )}
    </box>
  )
}
