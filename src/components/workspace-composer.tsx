import type { Context, PanelInput } from "@opencode/plugin/tui/context"
import { useTerminalDimensions } from "@opentui/solid"
import type { InputRenderable, ScrollBoxRenderable, TextareaRenderable } from "@opentui/core"
import { createMemo, createSignal, For, Match, onCleanup, Show, Switch } from "solid-js"
import type { Theme } from "../lib/theme"
import { WorkspaceStatus } from "./agent"
import { CommandEditor, CommandSurface, type Command, type editCommand } from "./command-dialog"
import { Button } from "./primitives"

type Form = NonNullable<ReturnType<Context["data"]["session"]["form"]["list"]>>[number]
type Choice = { label: string; value?: string | boolean; description?: string }
const customAnswer: Choice = { label: "Type your own answer" }

function choices({ fields }: Form): Choice[] | undefined {
  const field = fields[0]
  if (fields.length !== 1 || field.type === "external" || field.hidden || field.when?.length) return
  if (field.type === "boolean") return [{ label: "Yes", value: true }, { label: "No", value: false }]
  if (field.type === "string" && field.options?.length && field.options.length <= 5) {
    return field.custom ? [...field.options, customAnswer] : field.options
  }
}

// Leave history, tool output and reasoning in chat. Only preview the current turn.
function lastText(api: Context, id: string) {
  const messages = api.data.session.message?.list(id)
  if (!messages) return
  const undo = api.data.session.get(id)?.revert?.messageID
  const end = undo ? messages.findIndex(m => m.id === undo) : messages.length
  for (let i = end - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.type === "user" || m.type === "compaction") return
    if (m.type !== "assistant") continue
    const part = m.content?.findLast(c => c.type === "text")
    const text = part?.text.trim()
    if (text) return text.slice(text.lastIndexOf("\n") + 1)
  }
}

export type WorkspaceSend = (value: string, edit: typeof editCommand) => void

export function createWorkspaceComposer(api: Context, panel: PanelInput, send: WorkspaceSend) {
  const [draft, setDraft] = createSignal<Command>()
  let resolve: ((value?: string) => void) | undefined
  const finish = (text?: string) => {
    resolve?.(text)
    resolve = undefined
    setDraft(undefined)
  }
  const [focused, setFocused] = createSignal(false)
  let input: TextareaRenderable | undefined
  const register = (field: TextareaRenderable) => {
    input = field
    field.on("focused", () => setFocused(true))
    field.on("blurred", () => setFocused(false))
    onCleanup(() => {
      input = undefined
      setFocused(false)
    })
  }
  const blur = () => {
    if (!input?.focused) return
    input.blur()
    if (!input.plainText) finish()
  }
  const submit = () => { if (input?.focused) finish(input.plainText) }
  let closed = false
  onCleanup(() => { closed = true; finish() })
  const { session } = api.data
  const permission = () => session.permission?.list(panel.sessionID)?.[0]
  const form = () => session.form?.list(panel.sessionID, session.get(panel.sessionID)?.location)?.[0]
  const waiting = () => !!permission() || !!form()
  const question = createMemo(() => {
    const current = form()
    if (!current || permission()) return
    const options = choices(current)
    if (options) return { id: current.id, options }
  })
  const compose = (value = "") => {
    if (closed || draft() || waiting()) return
    send(value, (_, command) => new Promise(done => {
      if (closed || waiting()) return done(undefined)
      resolve = done
      setDraft(command)
    }))
  }
  const focus = () => input ? input.focus() : compose()
  return { compose, draft, finish, permission, form, question, waiting, register, focused, focus, blur, submit }
}

type Props = {
  api: Context
  panel: PanelInput
  theme: Theme
  busy: boolean
  searching: boolean
  composer: ReturnType<typeof createWorkspaceComposer>
}

function Question(props: Props & { formID: string }) {
  const { api, composer, panel, theme } = props
  const dimensions = useTerminalDimensions()
  const options = () => composer.question()?.options ?? []
  const prompt = () => {
    const current = composer.form()!
    const field = current.fields[0]
    return field.description || field.title || current.title
  }
  // Fit short questions to their content. Leave room for the workspace header, footer and question controls.
  const [height, setHeight] = createSignal(1)
  const listHeight = () => Math.min(height(), Math.max(3, dimensions().height - 13))
  const [index, setIndex] = createSignal(0)
  const [editing, setEditing] = createSignal(false)
  const [sending, setSending] = createSignal(false)
  const [error, setError] = createSignal(false)
  let list: ScrollBoxRenderable
  let input: InputRenderable
  const respond = async (value?: string | boolean) => {
    const current = composer.form()
    if (!current || current.id !== props.formID || current.sessionID !== panel.sessionID || !composer.question() || sending()) return
    setSending(true)
    setError(false)
    const target = { sessionID: current.sessionID, formID: current.id }
    const location = current.location ?? api.data.session.get(panel.sessionID)?.location
    try {
      if (value === undefined) await api.data.session.form.cancel(target, location)
      else await api.data.session.form.reply({ ...target, answer: { [current.fields[0].key]: value } }, location)
    } catch {
      setSending(false)
      setError(true)
    }
  }
  const select = (i: number) => {
    const option = options()[i]
    if (!option || sending() || composer.question()?.id !== props.formID) return
    setIndex(i)
    setEditing(option.value === undefined)
    if (option.value !== undefined) return respond(option.value)
    // Let the opening click finish before focusing the field inside the scrollbox.
    queueMicrotask(() => {
      if (!editing() || input.isDestroyed) return
      input.focus()
      list.scrollChildIntoView?.("answer-" + i)
    })
  }
  const move = (by: number) => {
    const next = (index() + by + options().length) % options().length
    setIndex(next)
    list.scrollChildIntoView?.("answer-" + next)
  }
  api.keymap.layer(() => ({
    priority: 1, target: () => editing() ? input : undefined,
    enabled: () => editing() && !sending(),
    commands: [{ bind: "ctrl+c", run: () => input.clear() }],
  }))
  api.keymap.layer(() => ({
    priority: 1,
    enabled: () => panel.focused && !props.searching && !sending() && !editing(),
    commands: [
      { bind: "up", run: () => move(-1) },
      { bind: "down", run: () => move(1) },
      { bind: "return", run: () => select(index()) },
      { bind: "escape", run: () => respond() },
    ],
  }))
  return (
    <CommandSurface api={api} color={theme().interactive} background={theme().raised}>
      <text fg={theme().textMuted}>Questions</text>
      <scrollbox ref={el => { list = el }} height={listHeight()}>
        <box flexShrink={0} onSizeChange={function () { setHeight(this.height) }}>
          <text fg={theme().text} wrapMode="word" marginBottom={1}>{prompt()}</text>
          <For each={options()}>{(choice, i) => {
            const active = () => i() === index()
            return (
              <box id={"answer-" + i()}>
                <box flexDirection="row" onMouseOver={() => { if (!editing() && !sending()) setIndex(i()) }}
                  onMouseDown={event => { if (event.button === 0) void select(i()) }}>
                  <text fg={active() ? theme().interactive : theme().textMuted}>{i() + 1 + ". "}</text>
                  <box flexGrow={1} minWidth={0}>
                    <text fg={active() ? theme().interactive : theme().text} wrapMode="word">{choice.label}</text>
                    <Show when={choice.description}>
                      <text fg={theme().textMuted} wrapMode="word">{choice.description}</text>
                    </Show>
                  </box>
                </box>
                <Show when={choice.value === undefined && editing()}>
                  <box paddingLeft={3}>
                    <input ref={el => {
                      input = el
                      el.on("blurred", () => setEditing(false))
                    }} textColor={theme().text} focusedTextColor={theme().text}
                      cursorColor={theme().interactive} onSubmit={() => { if (input.value.trim()) void respond(input.value.trim()) }}
                      onKeyDown={key => {
                        if (key.name !== "escape") return
                        key.preventDefault()
                        key.stopPropagation()
                        setEditing(false)
                      }} />
                  </box>
                </Show>
              </box>
            )
          }}</For>
        </box>
      </scrollbox>
      <Show when={error()}><text fg={theme().error}>Reply failed. Try again or open chat.</text></Show>
      <text fg={theme().text}>
        <Show when={!sending()} fallback="Sending…">
          <Show when={!editing()}>↑↓ <span style={{ fg: theme().textMuted }}>select</span>{"   "}</Show>
          enter <span style={{ fg: theme().textMuted }}>submit</span>{"   "}
          esc <span style={{ fg: theme().textMuted }}>{editing() ? "back" : "dismiss"}</span>
        </Show>
      </text>
    </CommandSurface>
  )
}

export function WorkspaceComposer(props: Props) {
  const { api, panel, composer, theme } = props
  const preview = createMemo(() => lastText(api, panel.sessionID))
  const status = (command?: Command) => (
    <WorkspaceStatus api={api} theme={theme} sessionID={panel.sessionID} busy={props.busy} command={command} focused={composer.focused()} />
  )
  return (
    <box flexShrink={0} marginX={2} onMouseDown={event => {
      if (event.button !== 0 || composer.waiting() || props.busy) return
      // Don't let the enclosing session panel reclaim the click from the editor.
      event.stopPropagation()
      event.preventDefault()
      composer.focus()
    }}>
      <Switch fallback={
        <CommandSurface api={api} color={theme().borderSubtle}>
          <box flexDirection="row" justifyContent="space-between" height={1}>
            <text fg={theme().textMuted} minWidth={0} flexShrink={1} wrapMode="none" truncate>
              {preview() ?? (props.busy ? "Working…" : "Ask anything…")}
            </text>
            <Show when={!props.busy && preview()}>
              <Button theme={theme} color={theme().accent} label="Reply" onClick={() => composer.compose()} />
            </Show>
          </box>
          {status()}
        </CommandSurface>
      }>
        <Match when={composer.question()?.id} keyed>
          {id => <Question {...props} formID={id} />}
        </Match>
        <Match when={composer.waiting()}>
          <CommandSurface api={api} color={theme().borderSubtle}>
            <Show when={composer.permission()} fallback={<text fg={theme().text}>{composer.form()?.title}</text>}>
              <text fg={theme().warning}>Permission requested</text>
            </Show>
            <Button theme={theme} label="Continue in chat" color={theme().accent} onClick={() => panel.close()} />
          </CommandSurface>
        </Match>
        <Match when={composer.draft()} keyed>
          {draft => (
            <CommandEditor {...draft} api={api} submit={composer.finish} cancel={() => composer.finish()}
              register={composer.register} focused={composer.focused()} remember={text => { draft.value = text }}>
              {status(draft)}
            </CommandEditor>
          )}
        </Match>
      </Switch>
    </box>
  )
}
