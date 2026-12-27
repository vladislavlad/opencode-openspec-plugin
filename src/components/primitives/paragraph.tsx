import { For } from "solid-js"
import { SPEC_KEYWORDS } from "../../lib/spec-driven"
import type { Color, Theme } from "../../lib/theme"

export function stripBold(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1")
}

// The captured keywords occupy the odd positions in the split line.
export function ProseLine(props: { theme: Theme; text: string; fg?: Color }) {
  return (
    <text flexGrow={1} flexShrink={1} wrapMode="word">
      {(stripBold(props.text) || " ").split(SPEC_KEYWORDS).map((part, i) => (
        <span style={{ fg: i % 2 ? props.theme().accent : props.fg ?? props.theme().text }}>{part}</span>
      ))}
    </text>
  )
}

export function Paragraph(props: { theme: Theme; text: string; fg?: Color }) {
  return (
    <For each={props.text.split("\n")}>
      {line => (
        <box flexDirection="row">
          <ProseLine theme={props.theme} text={line} fg={props.fg} />
        </box>
      )}
    </For>
  )
}
