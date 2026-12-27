import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import type { Context } from "@opencode/plugin/tui/context"
import type { Theme } from "../lib/theme"
import type { ChangeDocs } from "../lib/change-docs"
import type { OpenSpecSpec } from "../lib/openspec"
import type { RequirementDelta } from "../lib/change-review"
import { requirementDiff } from "../lib/requirement-diff"
import { Button, Divider, Markdown } from "./primitives"
import { counts, ReviewEntry, ReviewSummary } from "./review"

function Comparison(props: { theme: Theme; item: RequirementDelta; spec?: OpenSpecSpec }) {
  const result = createMemo(() => requirementDiff(props.spec, props.item))
  const lines = () => {
    const value = result()
    return typeof value === "string" ? null : value
  }
  const t = props.theme
  return (
    <Show when={lines()} fallback={
      <box>
        <text fg={t().textMuted}>{String(result())}</text>
        <Show when={props.item.kind !== "Removed"}><Markdown theme={t} text={props.item.body} /></Show>
      </box>
    }>
      <For each={lines()}>
        {line => {
          const kind = line.sign === "+" ? "added" : line.sign === "-" ? "removed" : undefined
          const color = () => kind === "added" ? t().success : kind === "removed" ? t().error : t().textMuted
          return (
            <box flexDirection="row" gap={1} backgroundColor={kind && t().diff?.background[kind]}>
              <text fg={color()}>{line.sign}</text>
              <text flexGrow={1} flexShrink={1} wrapMode="word" fg={kind ? t().diff?.text[kind] ?? color() : line.sign === " " ? t().text : color()}>{line.text || " "}</text>
            </box>
          )
        }}
      </For>
    </Show>
  )
}

export function WorkspaceReview(props: {
  api: Context; theme: Theme; docs: ChangeDocs; specs: OpenSpecSpec[]; archived: boolean
  index: number; step: (by: number) => void
}) {
  const t = props.theme
  const [diff, setDiff] = createSignal(!props.archived)
  const files = () => props.docs.review ?? []
  const group = () => files()[props.index] ?? files()[0]
  let disposed = false
  onCleanup(() => { disposed = true })
  const pickFile = async () => {
    const list = files()
    const current = group()
    const path = await props.api.ui.dialog.select({
      title: "Review specification",
      placeholder: "Search changed specifications",
      current: current.path,
      options: list.map(f => ({ title: f.path, value: f.path, footer: counts([f]) })),
    }).catch(() => {
      if (!disposed) props.api.ui.toast.show({ variant: "warning", message: "Cannot open the file list. Use the arrows to switch files." })
    })
    if (!path || disposed || list !== files() || current !== group()) return
    const index = list.findIndex(f => f.path === path)
    if (index >= 0) props.step(index - list.indexOf(current))
  }
  const base = createMemo(() => props.specs.find(s => s.name === group()?.path))
  return (
    <box>
      <box paddingLeft={1}><ReviewSummary theme={t} docs={props.docs} /></box>
      <Show when={group()} keyed>
        {file => (
          <box>
            <box flexDirection="row" flexWrap="wrap" alignItems="center" paddingTop={1} gap={1}>
              <Show when={files().length > 1} fallback={<text fg={t().text} wrapMode="char">{file.path}</text>}>
                <box flexDirection="row" flexShrink={1} minWidth={0} alignItems="center">
                  <Button theme={t} color={t().accent} label="‹" onClick={() => props.step(-1)} />
                  <box flexShrink={1} minWidth={0} backgroundColor={t().borderSubtle} paddingX={1} onMouseDown={() => void pickFile()}>
                    <text fg={t().text} wrapMode="char"><b>{file.path} ▾</b></text>
                  </box>
                  <Button theme={t} color={t().accent} label="›" onClick={() => props.step(1)} />
                  <text fg={t().textMuted}>{files().indexOf(file) + 1}/{files().length}</text>
                </box>
              </Show>
              <Show when={!props.archived}>
                <Button theme={t} label="Diff" color={diff() ? t().accent : t().textMuted} onClick={() => setDiff(true)} />
                <Button theme={t} label="Proposed" color={!diff() ? t().accent : t().textMuted} onClick={() => setDiff(false)} />
              </Show>
            </box>
            <For each={file.items}>{(item, index) => (
              <box paddingTop={1}>
                <Divider theme={t} />
                <ReviewEntry theme={t} item={item} initiallyOpen={index() === 0} comparison={() => (
                  <Show when={diff()} fallback={<Markdown theme={t} text={item.body} />}>
                    <Comparison theme={t} item={item} spec={base()} />
                    <Show when={item.kind === "Removed" && item.body}>
                      <Markdown theme={t} text={item.body} />
                    </Show>
                  </Show>
                )} />
              </box>
            )}</For>
          </box>
        )}
      </Show>
    </box>
  )
}
