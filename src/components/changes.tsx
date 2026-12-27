import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { Review } from "./review"
import { leadBody, teaser, type ChangeDocs } from "../lib/change-docs"
import { isComplete, isGroupComplete, type OpenSpecChange, type Task } from "../lib/openspec"
import type { Theme } from "../lib/theme"
import {
  Button,
  CollapsibleSection,
  DetailHeader,
  Markdown,
  Paragraph,
  ProgressBar,
  rowHover,
  type Gate,
  type HoverState,
} from "./primitives"

// About two rows at a usual sidebar width – enough for the opening sentence of Why.
const TEASER_CHARS = 88

// A change row in the Active/Completed lists; hover highlight + click to open.
export function ChangeRow(props: HoverState & { theme: Theme; change: OpenSpecChange; onSelect: (name: string) => void }) {
  const theme = props.theme
  const change = () => props.change
  const hover = rowHover(props, () => change().name)
  return (
    <box
      width="100%"
      backgroundColor={hover.active() ? theme().textMuted : undefined}
      onMouseDown={() => props.onSelect(change().name)}
      onMouseOver={hover.onMouseOver}
      onMouseOut={hover.onMouseOut}
    >
      <text>
        <span style={{ fg: isComplete(change()) ? theme().success : theme().warning }}>• </span>
        <span style={{ fg: theme().text }}>{change().name}</span>
      </text>
      <box paddingLeft={2}>
        <ProgressBar
          theme={theme}
          done={change().completedTasks}
          total={change().totalTasks}
          muted={hover.active() ? theme().text : undefined}
          showNumberOfTasks
        />
      </box>
    </box>
  )
}

// Apply/Update open an editable dialog so the user can add context before sending.
function ChangeActions(props: { theme: Theme; name: string; onCommand: (text: string, submit?: boolean) => void; onRequestDelete: () => void; gate: Gate }) {
  const theme = props.theme
  return (
    <box flexDirection="row" gap={1} paddingTop={1}>
      <Button theme={theme} label="Apply" color={theme().success} {...props.gate} onClick={() => props.onCommand(`/opsx-apply ${props.name}`)} />
      <Button theme={theme} label="Update" color={theme().interactive} {...props.gate} onClick={() => props.onCommand(`/opsx-update ${props.name}`)} />
      <Button theme={theme} label="Delete" color={theme().error} {...props.gate} onClick={props.onRequestDelete} />
    </box>
  )
}

// Archive runs immediately; Update only fills.
function CompletedChangeActions(props: { theme: Theme; name: string; onCommand: (text: string, submit?: boolean) => void; gate: Gate }) {
  const theme = props.theme
  return (
    <box flexDirection="row" gap={1} paddingTop={1}>
      <Button theme={theme} label="Archive" color={theme().success} {...props.gate} onClick={() => props.onCommand(`/opsx-archive ${props.name}`, true)} />
      <Button theme={theme} label="Update" color={theme().interactive} {...props.gate} onClick={() => props.onCommand(`/opsx-update ${props.name}`)} />
    </box>
  )
}

// Shown in place of the button row before a change is deleted.
function ChangeDeletionConfirm(props: { theme: Theme; onConfirm: () => void; onCancel: () => void; gate: Gate }) {
  const theme = props.theme
  return (
    <box paddingTop={1}>
      <box flexDirection="row">
        <text flexGrow={1} wrapMode="word" style={{ fg: theme().text }}>
          Are you sure to delete change with all requirements and tasks?
        </text>
      </box>
      <box flexDirection="row">
        <text flexGrow={1} wrapMode="word" style={{ fg: theme().textMuted }}>
          File changes in repository will not be affected.
        </text>
      </box>
      <box flexDirection="row" gap={1} paddingTop={1}>
        <Button theme={theme} label="Delete" color={theme().error} {...props.gate} onClick={props.onConfirm} />
        <Button theme={theme} label="Cancel" color={theme().accent} onClick={props.onCancel} />
      </box>
    </box>
  )
}

// Task rows retain source nesting and numbering. Cap indentation so deep trees still have room
// for descriptions in a narrow sidebar; the fixed marker column keeps wrapped text aligned.
export function TaskGroups(props: { theme: Theme; change: OpenSpecChange; archived?: boolean }) {
  const theme = props.theme
  const frames = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"
  const [frame, setFrame] = createSignal(0)
  createEffect(() => {
    if (props.archived || !props.change.groups.some(g => g.tasks.some(t => t.marker === "~"))) return
    const timer = setInterval(() => setFrame(i => (i + 1) % frames.length), 100)
    onCleanup(() => clearInterval(timer))
  })
  const marker = (task: Task) => {
    if (task.done) return "✓"
    if (task.marker === "~") return frames[frame()]
    return task.marker ? `[${task.marker}]` : " "
  }
  return (
    <Show when={props.change.totalTasks > 0} fallback={<text fg={theme().textMuted}>No tasks yet</text>}>
      <For each={props.change.groups}>
        {(group, index) => (
          <box paddingTop={index() === 0 ? 0 : 1}>
            <Show when={group.title}>
              <box flexDirection="row">
                <text
                  flexGrow={1}
                  wrapMode="word"
                  style={{ fg: isGroupComplete(group) ? theme().textMuted : theme().accent }}
                >
                  {group.title}
                </text>
              </box>
            </Show>
            <For each={group.tasks}>
              {(t) => (
                <box flexDirection="row" gap={1} paddingLeft={Math.min(t.depth, 3) * 2}>
                  <text flexShrink={0} style={{ fg: t.done ? theme().success : t.marker ? theme().warning : theme().text }}>
                    {marker(t)}
                  </text>
                  <text flexGrow={1} wrapMode="word" style={{ fg: t.done ? theme().textMuted : theme().text }}>
                    {`${t.number ? `${t.number} ` : ""}${t.text || "Untitled task"}`}
                  </text>
                </box>
              )}
            </For>
          </box>
        )}
      </For>
      <Show when={props.change.groups.some((g) => g.tasks.some((t) => !t.done && t.marker && t.marker !== "~"))}>
        <box paddingTop={1}>
          <Paragraph theme={theme} text="Only ✓ tasks count as done." fg={theme().textMuted} />
        </box>
      </Show>
    </Show>
  )
}

// The Proposal body: every section of proposal.md under its own label, in file order. `Capabilities`
// is dropped upstream – it's the delta list, and that gets a section of its own.
function ProposalBody(props: { theme: Theme; docs: ChangeDocs }) {
  const theme = props.theme
  const docs = () => props.docs
  return (
    <Show
      when={docs().hasProposal}
      fallback={<text fg={theme().textMuted}>{"  No proposal.md"}</text>}
    >
      <For each={docs().parts}>
        {(part, index) => (
          <box paddingTop={index() === 0 ? 0 : 1}>
            <box flexDirection="row">
              <text flexGrow={1} wrapMode="word" style={{ fg: theme().accent }}>
                <b>{part.label}</b>
              </text>
            </box>
            <Markdown theme={theme} text={part.body} />
          </box>
        )}
      </For>
    </Show>
  )
}

// Shared by the compact card and fullscreen change view.
export interface WorkflowControls {
  onCommand: (text: string, submit?: boolean) => void
  onDelete: (name: string) => void
  onBack: () => void
  gate: Gate
}

export function WorkflowActions(props: WorkflowControls & { theme: Theme; change: OpenSpecChange; reminderIndent?: number }) {
  const theme = props.theme
  const [confirming, setConfirming] = createSignal(false)
  return (
    <Show
      when={isComplete(props.change)}
      fallback={
        <Show
          when={confirming()}
          fallback={
            <ChangeActions
              theme={theme}
              name={props.change.name}
              onCommand={props.onCommand}
              onRequestDelete={() => setConfirming(true)}
              gate={props.gate}
            />
          }
        >
          <ChangeDeletionConfirm
            theme={theme}
            gate={props.gate}
            onCancel={() => setConfirming(false)}
            onConfirm={() => {
              props.onDelete(props.change.name)
              props.onBack()
            }}
          />
        </Show>
      }
    >
      <CompletedChangeActions theme={theme} name={props.change.name} onCommand={props.onCommand} gate={props.gate} />
      <box paddingTop={1} paddingLeft={props.reminderIndent ?? 0}>
        <Paragraph theme={theme} text="All tasks done. Review before archiving." fg={theme().textMuted} />
      </box>
    </Show>
  )
}

// `docs` is null while the artifacts are still being read – the sections render empty rather than
// claiming the files are missing.
export function ChangeDetail(props: WorkflowControls & {
  theme: Theme
  change: OpenSpecChange
  docs: ChangeDocs | null
  onRetry?: () => void
  onPanel?: (docs: ChangeDocs) => void
}) {
  const theme = props.theme
  const change = () => props.change
  const done = () => isComplete(change())
  const accent = () => (done() ? theme().success : theme().warning)
  const [proposalOpen, setProposalOpen] = createSignal(false)
  const [designOpen, setDesignOpen] = createSignal(false)
  const [reviewOpen, setReviewOpen] = createSignal(false)
  const [tasksOpen, setTasksOpen] = createSignal(true)
  const taskList = createMemo(() => {
    const source = change()
    const first = source.groups[0]
    if (first?.title !== "Tasks") return source
    // The sidebar section already supplies the document title. Keep tasks directly under it.
    const groups = source.groups.slice(1)
    if (first.tasks.length) groups.unshift({ ...first, title: "" })
    return { ...source, groups }
  })
  const summary = () => teaser(leadBody(props.docs?.parts ?? []), TEASER_CHARS)
  return (
    <box>
      <DetailHeader
        theme={theme}
        label={done() ? "Completed Change" : "Active Change"}
        color={accent()}
        onBack={props.onBack}
      />
      <text>
        <span style={{ fg: accent() }}>• </span>
        <span style={{ fg: theme().text }}>{change().name}</span>
      </text>
      <box paddingLeft={2}>
        <ProgressBar theme={theme} done={change().completedTasks} total={change().totalTasks} showNumberOfTasks />
        <WorkflowActions {...props} />
      </box>
      <Show when={props.docs?.failures?.length}>
        <box paddingTop={1}>
          <For each={props.docs?.failures}>
            {(file) => <text fg={theme().warning} wrapMode="char">Cannot read {file}</text>}
          </For>
          <Button theme={theme} label="Retry reading change" color={theme().accent} onClick={() => props.onRetry?.()} />
        </box>
      </Show>
      <CollapsibleSection
        theme={theme}
        open={proposalOpen}
        onToggle={() => setProposalOpen((x) => !x)}
        label="Proposal"
        labelColor={theme().accent}
        collapsedSummary={
          <Show when={summary()}>
            {/* Indented like the collapsed summaries of the list sections. */}
            <box paddingLeft={2}>
              <Paragraph theme={theme} text={summary()} fg={theme().textMuted} />
            </box>
          </Show>
        }
      >
        <Show when={props.docs && !props.docs.failures?.some((path) => path === "change directory" || path === "proposal.md")}>
          <ProposalBody theme={theme} docs={props.docs!} />
        </Show>
      </CollapsibleSection>

      {/* design.md is optional, so its absence hides the section instead of reporting it. */}
      <Show when={props.docs?.design}>
        {(design) => (
          <CollapsibleSection
            theme={theme}
            open={designOpen}
            onToggle={() => setDesignOpen((x) => !x)}
            label="Design"
            labelColor={theme().accent}
          >
            <Markdown theme={theme} text={design()} />
          </CollapsibleSection>
        )}
      </Show>

      <CollapsibleSection
        theme={theme}
        open={reviewOpen}
        onToggle={() => setReviewOpen((x) => !x)}
        label="Review"
        labelColor={theme().accent}
      >
        <Show when={props.docs} fallback={<text fg={theme().textMuted}>Reading change…</text>}>
          {(docs) => (
            <box>
              <Show when={props.onPanel && docs().review?.length}>
                <Button theme={theme} label="Open panel" color={theme().accent} onClick={() => props.onPanel?.(docs())} />
              </Show>
              <Review theme={theme} docs={docs()} />
            </box>
          )}
        </Show>
      </CollapsibleSection>

      <CollapsibleSection
        theme={theme}
        open={tasksOpen}
        onToggle={() => setTasksOpen((x) => !x)}
        label="Tasks"
        labelColor={theme().accent}
      >
        <TaskGroups theme={theme} change={taskList()} />
      </CollapsibleSection>
    </box>
  )
}
