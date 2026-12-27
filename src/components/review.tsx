import { createSignal, For, Show, type JSX } from "solid-js"
import type { ChangeDocs } from "../lib/change-docs"
import { operations, type CapabilityReview, type RequirementDelta } from "../lib/change-review"
import type { Theme } from "../lib/theme"
import { Markdown, Paragraph } from "./primitives"

export function ReviewEntry(props: {
  theme: Theme
  item: RequirementDelta
  initiallyOpen?: boolean
  comparison?: () => JSX.Element
}) {
  const [open, setOpen] = createSignal(props.initiallyOpen ?? false)
  const { item, theme } = props
  const expandable = item.kind !== "Renamed" && (!!item.body || !!props.comparison)
  const color = () => ({ Added: theme().success, Modified: theme().warning, Removed: theme().error, Renamed: theme().accent })[item.kind]
  return (
    <box>
      <box onMouseDown={() => expandable && setOpen(v => !v)}>
        <text wrapMode="word" fg={theme().text}>
          <span style={{ fg: color() }}>{!expandable ? "• " : open() ? "▼ " : "▶ "}{item.kind} </span>
          <b>{item.title}</b>
        </text>
      </box>
      <Show when={expandable && open()}>
        <box paddingLeft={2} paddingTop={props.comparison ? 1 : 0}>
          {props.comparison ? props.comparison() : <Markdown theme={theme} text={item.body} />}
        </box>
      </Show>
    </box>
  )
}

export function counts(groups: CapabilityReview[]) {
  const items = groups.flatMap((group) => group.items)
  return operations.map((op) => [op, items.filter((item) => item.kind === op).length] as const)
    .filter(([, count]) => count > 0).map(([op, count]) => op + " " + count).join(" · ")
}

export function ReviewSummary(props: { theme: Theme; docs: ChangeDocs }) {
  const partial = () => props.docs.failures?.some(path => path === "change directory" || path.startsWith("specs"))
  return (
    <Paragraph theme={props.theme} fg={partial() ? props.theme().warning : props.theme().textMuted}
      text={partial() ? "Incomplete review. Retry reading the change." : counts(props.docs.review ?? []) || "No spec changes"} />
  )
}

export function Review(props: { theme: Theme; docs: ChangeDocs }) {
  const groups = () => props.docs.review ?? []
  return (
    <box>
      <ReviewSummary theme={props.theme} docs={props.docs} />
      <For each={groups()}>
        {(group) => (
          <box paddingTop={1}>
            <text fg={props.theme().accent} wrapMode="char"><b>{group.path}</b></text>
            <Show when={groups().length > 1}>
              <Paragraph theme={props.theme} fg={props.theme().textMuted} text={counts([group])} />
            </Show>
            <For each={group.items}>{(item) => <ReviewEntry theme={props.theme} item={item} />}</For>
          </box>
        )}
      </For>
    </box>
  )
}
