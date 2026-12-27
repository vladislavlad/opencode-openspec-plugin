import { createEffect, createMemo, createSignal, For, Match, on, onCleanup, Show, Switch, type JSX } from "solid-js"
import type { Context, PanelInput } from "@opencode/plugin/tui/context"
import { TextareaRenderable, type ScrollBoxRenderable } from "@opentui/core"
import type { Theme } from "../lib/theme"
import { createWorkspaceComposer, WorkspaceComposer, type WorkspaceSend } from "./workspace-composer"
import { parseChangeDocs, readChangeArtifacts, type ChangeDocs } from "../lib/change-docs"
import { isComplete, parseTasks, type FileClient, type OpenSpecChange, type OpenSpecSpec, type OpenSpecSummary } from "../lib/openspec"
import { isFileNotFound } from "../lib/project-files"
import { searchRequirements, type SpecMatch } from "../lib/search"
import { Button, CollapsibleSection, Divider, Markdown, Paragraph } from "./primitives"
import { SearchField } from "./search"
import { SpecRow } from "./specs"
import { ChangeRow, TaskGroups, WorkflowActions, type WorkflowControls } from "./changes"
import { WorkspaceReview } from "./workspace-review"

const tabs = ["Proposal", "Design", "Tasks", "Review"] as const
export function workspaceSelection() {
  const [tab, setTab] = createSignal<typeof tabs[number]>("Tasks")
  const [file, setFile] = createSignal(0)
  const [archive, setArchive] = createSignal<string | null>(null)
  const [source, setSource] = createSignal(false)
  return { tab, setTab, file, setFile, archive, setArchive, source, setSource,
    selectChange() { setTab("Tasks"); setFile(0) } }
}

interface Props {
  api: Context
  panel: PanelInput
  theme: Theme
  project: string
  client: FileClient
  state: ReturnType<typeof workspaceSelection>
  summary: OpenSpecSummary | null
  ready: boolean
  busy: boolean
  notices: () => JSX.Element
  send: WorkspaceSend
  actions: (props: { candidates: OpenSpecChange[]; compose: (text: string) => void }) => JSX.Element
  settings: boolean
  query: () => string
  matches: SpecMatch[]
  spec: OpenSpecSpec | null
  requirement: string | null
  change: OpenSpecChange | null
  docs: ChangeDocs | null
  navigation: {
    openSpec: (name: string) => void
    openChange: (name: string) => void
    setQuery: (query: string) => void
    setSettings: (show: boolean) => void
  }
  workflow: WorkflowControls
  onRetry: () => void
}

function DocumentHeading(props: { theme: Theme; name: string; meta: string }) {
  return (
    <text fg={props.theme().accent} wrapMode="char"><b>{props.name}</b>
      <span style={{ fg: props.theme().textMuted }}>{"  ·  " + props.meta}</span>
    </text>
  )
}

function Specification(props: { theme: Theme; spec: OpenSpecSpec; selected: string | null; query: string; state: Props["state"] }) {
  const t = props.theme
  const { source, setSource } = props.state
  const matches = createMemo(() => {
    const all = props.spec.requirements
    const found = searchRequirements(all, props.query)
    return found.length ? found.map(m => m.req) : all
  })
  return (
    <box>
      <DocumentHeading theme={t} name={props.spec.name}
        meta={props.spec.requirements.length + (props.spec.requirements.length === 1 ? " requirement" : " requirements")} />
      <box flexDirection="row" gap={2} paddingY={1}>
        <Button theme={t} label="Requirements" color={source() ? t().textMuted : t().accent} onClick={() => setSource(false)} />
        <Button theme={t} label="Source" color={source() ? t().accent : t().textMuted} onClick={() => setSource(true)} />
      </box>
      <Show when={!source()} fallback={<text fg={t().text} wrapMode="char">{props.spec.source}</text>}>
        <box paddingLeft={1}>
          <Paragraph theme={t} text={props.spec.purpose} fg={t().textMuted} />
        </box>
        <For each={matches()}>{(req, i) => {
          const [open, toggle] = createSignal(props.selected ? props.selected === req.name : i() === 0)
          return (
            <CollapsibleSection theme={t} open={open} onToggle={() => toggle(!open())} label={req.name}
              labelColor={t().accent} count={req.scenarios.length}>
              <box paddingLeft={2}>
                <Paragraph theme={t} text={req.description} />
                <For each={req.scenarios}>{scenario =>
                  <box paddingTop={1}>
                    <text fg={t().accent}><b>Scenario · {scenario.name}</b></text>
                    <Markdown theme={t} text={scenario.lines.join("\n")} />
                  </box>
                }</For>
              </box>
            </CollapsibleSection>
          )
        }}</For>
      </Show>
    </box>
  )
}

export function Workspace(p: Props) {
  const t = p.theme
  const s = p.state
  const composer = createWorkspaceComposer(p.api, p.panel, p.send)
  const narrow = () => p.panel.width < 98
  const [browse, setBrowse] = createSignal(!p.change && !p.spec && !s.archive())
  const [collapsed, setCollapsed] = createSignal<string[]>([])
  const [historyOpen, setHistoryOpen] = createSignal(!!s.archive())
  const [history, setHistory] = createSignal<string[]>([])
  const [historyError, setHistoryError] = createSignal(false)
  const [historyRetry, setHistoryRetry] = createSignal(0)
  const [past, setPast] = createSignal<{ docs: ChangeDocs; change: OpenSpecChange }>()
  const [retry, setRetry] = createSignal(0)
  const archived = () => !!s.archive()
  const change = () => archived() ? past()?.change : p.change
  const docs = () => archived() ? past()?.docs : p.docs
  const fileCount = () => docs()?.review?.length ?? 0
  const step = (n: number) => {
    const count = fileCount()
    if (count) s.setFile(i => ((i < count ? i : 0) + n + count) % count)
  }
  const retryRead = () => archived() ? setRetry(n => n + 1) : p.onRetry()
  createEffect(() => {
    if (!historyOpen()) return
    historyRetry()
    let current = true
    onCleanup(() => { current = false })
    setHistoryError(false)
    void p.client.list("openspec/changes/archive").then(entries => {
      if (current) setHistory(entries.filter(e => e.type === "directory" && !/^[.]|[\\/]/.test(e.name)).map(e => e.name).sort().reverse())
    }).catch(error => {
      if (current) { setHistory([]); setHistoryError(!isFileNotFound(error)) }
    })
  })
  createEffect(() => {
    const name = s.archive()
    retry()
    setPast(undefined)
    if (!name) return
    let current = true
    onCleanup(() => { current = false })
    void readChangeArtifacts(p.client, name, true).then(files => {
      if (!current) return
      const tasks = parseTasks(files.tasks ?? "")
      setPast({ docs: parseChangeDocs(files), change: { name, groups: tasks.groups, completedTasks: tasks.completed, totalTasks: tasks.total } })
    })
  })

  const selectedName = () => s.archive() ?? p.change?.name ?? p.spec?.name
  const [hovered, setHovered] = createSignal<string | null>(null)
  const hover = { hovered, setHovered }
  const matchesName = createMemo(() => {
    const tokens = p.query().toLowerCase().trim().split(/\s+/)
    return (name: string) => tokens.every(w => name.toLowerCase().includes(w))
  })
  const changes = createMemo(() => (p.summary?.changes ?? []).filter(c => matchesName()(c.name)))
  const completed = createMemo(() => changes().filter(isComplete))
  const entries = createMemo(() => {
    const live = (list: OpenSpecChange[]) => list.map(c => ({
      selected: () => !archived() && p.change?.name === c.name,
      select: () => p.navigation.openChange(c.name),
      render: (open: () => void) => <ChangeRow theme={t} change={c} {...hover} onSelect={open} />,
    }))
    return [
      { label: "Active Changes", color: t().warning, rows: live(changes().filter(c => !isComplete(c))) },
      { label: "Completed Changes", color: t().success, rows: live(completed()) },
      { label: "Specifications", color: t().accent, rows: p.matches.map(({ spec, matchedRequirements }) => ({
        selected: () => p.spec?.name === spec.name,
        select: () => p.navigation.openSpec(spec.name),
        render: (open: () => void) => <SpecRow theme={t} spec={spec} {...hover} showPath matchedRequirements={matchedRequirements} onSelect={open} />,
      })) },
      { label: "Archive", color: t().textMuted, rows: history().filter(matchesName()).map(name => ({
        selected: () => s.archive() === name,
        select: () => { p.workflow.onBack(); s.selectChange(); s.setArchive(name); s.setTab("Proposal") },
        render: (open: () => void) => <Button theme={t} color={t().text} label={name} onClick={open} />,
      })) },
    ]
  })
  const [cursor, setCursor] = createSignal(-1)
  const expanded = (label: string) => label === "Archive" ? historyOpen() : !collapsed().includes(label)
  const rows = createMemo(() => entries().flatMap(group => expanded(group.label) ? group.rows : []))
  let tree: ScrollBoxRenderable | undefined
  let detail: ScrollBoxRenderable | undefined
  const cursorRow = () => rows()[cursor()]
  const positions = createMemo(() => new Map(rows().map((row, i) => [row, i])))
  createEffect(on([selectedName, s.tab, s.file, s.source, () => p.settings], () => detail?.scrollTo(0)))
  const choose = (row: { select: () => void }) => {
    field?.blur()
    setCursor(-1)
    setHovered(null)
    row.select()
    setBrowse(false)
  }
  const navVisible = () => p.ready && (!narrow() || browse() || !selectedName())
  const [searching, setSearching] = createSignal(false)
  let field: { focus: () => void; blur: () => void } | undefined
  const move = (by: number) => {
    const all = rows()
    if (!all.length) return
    setBrowse(true)
    const at = cursor() < 0 ? all.findIndex(r => r.selected()) : cursor()
    const next = at < 0 && by < 0 ? all.length - 1 : (at + by + all.length) % all.length
    setCursor(next)
    queueMicrotask(() => tree?.scrollChildIntoView?.("openspec-row-" + next))
  }
  const cycle = (by: number) => {
    if (p.spec) s.setSource(v => !v)
    else if (s.tab() === "Review" && fileCount() > 1) step(by)
    else s.setTab(tab => tabs[(tabs.indexOf(tab) + by + tabs.length) % tabs.length])
  }
  const bind = (key: string, action: () => void) => ({ bind: key, run: (): false | void => {
    if (!p.panel.focused || searching() || p.api.renderer.currentFocusedRenderable instanceof TextareaRenderable) return false
    if (composer.focused()) return false
    if (composer.question() && key === "escape") return false
    if (composer.waiting() && ["up", "down", "return"].includes(key)) return false
    if (!p.ready && key !== "escape") return false
    action()
  } })
  const search = () => { setBrowse(true); queueMicrotask(() => field?.focus()) }
  const openRow = () => {
    const row = cursorRow() ?? rows().find(r => r.selected()) ?? rows()[0]
    if (row) choose(row)
  }
  const switchTab = () => {
    if (change()) s.setTab(tab => tabs[(tabs.indexOf(tab) + 1) % tabs.length])
    else if (p.spec) s.setSource(v => !v)
  }
  p.api.keymap.layer(() => ({ commands: [
    bind("escape", () => p.panel.close()),
    bind("/", search),
    bind("up", () => move(-1)), bind("down", () => move(1)),
    bind("pagedown", () => detail?.scrollBy(1, "viewport")),
    bind("pageup", () => detail?.scrollBy(-1, "viewport")),
    bind("return", openRow),
    bind("left", () => cycle(-1)), bind("right", () => cycle(1)),
    bind("tab", switchTab),
  ] }))

  const Navigation = () => (
    <box backgroundColor={t().raised} width={narrow() ? "100%" : 42} flexShrink={narrow() ? 1 : 0} minHeight={0} height="100%" paddingTop={1}>
      <box paddingX={2} flexShrink={0}>
        <SearchField theme={t} renderer={p.api.renderer} value={p.query} onInput={q => { setCursor(-1); tree?.scrollTo(0); p.navigation.setQuery(q) }}
          register={input => { field = input }} onBeforeFocus={composer.blur} onFocusChange={setSearching} placeholder="Search OpenSpec" />
      </box>
      <scrollbox ref={el => { tree = el; onCleanup(() => { tree = undefined }) }} flexGrow={1} minHeight={0}>
        <box paddingX={2}>
          <p.actions compose={composer.compose} candidates={selectedName() ? [] : completed()} />
          <For each={entries()}>{group => {
            const archive = group.label === "Archive"
            const visible = () => expanded(group.label)
            const toggle = () => {
              setCursor(-1)
              if (archive) return setHistoryOpen(v => !v)
              setCollapsed(prev => visible() ? [...prev, group.label] : prev.filter(label => label !== group.label))
            }
            return (
              <CollapsibleSection theme={t} label={group.label} labelColor={group.color} open={visible}
                count={archive && !historyOpen() ? undefined : group.rows.length} onToggle={toggle}>
                <Show when={archive && historyError()}>
                  <Button theme={t} color={t().warning} label="Cannot read archive · Retry" onClick={() => setHistoryRetry(n => n + 1)} />
                </Show>
                <For each={group.rows}>{row =>
                  <box id={"openspec-row-" + positions().get(row)}
                    backgroundColor={(cursorRow() ? cursorRow() === row : row.selected()) ? t().borderSubtle : undefined}>
                    {row.render(() => choose(row))}
                  </box>
                }</For>
              </CollapsibleSection>
            )
          }}</For>
        </box>
      </scrollbox>
    </box>
  )

  const showShortcuts = () => !composer.focused() && !composer.waiting() && !searching()
  const Footer = () => (
    <box flexShrink={0} backgroundColor={t().background}>
      <Divider theme={t} />
      <box backgroundColor={t().raised} minHeight={1} paddingX={1} flexDirection="row" flexWrap="wrap" columnGap={1}>
        <Show when={p.ready && showShortcuts()}>
          <Button theme={t} color={t().text} shortcut="/" label="Search" onClick={search} />
          <Show when={rows().length && navVisible()}>
            <Button theme={t} color={t().text} shortcut="↑" label="Prev" onClick={() => move(-1)} />
            <Button theme={t} color={t().text} shortcut="↓" label="Next" onClick={() => move(1)} />
            <Button theme={t} color={t().text} shortcut="enter" label="Open" onClick={openRow} />
          </Show>
          <Show when={selectedName() && (!narrow() || !navVisible())}>
            <Button theme={t} color={t().text} shortcut="tab" label="Switch tab" onClick={switchTab} />
            <Show when={change() && s.tab() === "Review" && fileCount() > 1}>
              <Button theme={t} color={t().text} shortcut="←" label="Prev file" onClick={() => step(-1)} />
              <Button theme={t} color={t().text} shortcut="→" label="Next file" onClick={() => step(1)} />
            </Show>
          </Show>
        </Show>
        <Show when={composer.focused()}>
          <Button theme={t} color={t().text} shortcut="esc" label="Cancel" onClick={() => composer.finish()} />
          <Button theme={t} color={t().text} shortcut="enter" label="Send" onClick={composer.submit} />
        </Show>
        <Show when={searching()}>
          <Button theme={t} color={t().text} shortcut="enter / esc" label="Finish search" onClick={() => field?.blur()} />
        </Show>
        <Show when={showShortcuts()}><Button theme={t} color={t().text} shortcut="esc" label="Chat" onClick={() => p.panel.close()} /></Show>
      </box>
    </box>
  )
  const emptyMessage = () => {
    if (archived()) return "Reading archive…"
    if (entries().some(group => group.rows.length)) return "Select a change or specification."
    return p.query().trim() ? "No matches." : "No changes or specifications yet. Use Explore to discuss an idea or Propose to draft a change."
  }
  const Content = () => (
    <Switch fallback={<text fg={t().textMuted}>{emptyMessage()}</text>}>
      <Match when={change()?.name} keyed>
        {name => (
          <box>
            <DocumentHeading theme={t} name={name}
              meta={archived() ? "Archived" : change()?.completedTasks + "/" + change()?.totalTasks + " tasks"} />
            <Show when={!archived() && change()}>
              {live => <WorkflowActions theme={t} change={live()} reminderIndent={1} {...p.workflow}
                onCommand={(text, submit) => submit ? p.workflow.onCommand(text, true) : composer.compose(text)} />}
            </Show>
            <box flexDirection="row" flexWrap="wrap" paddingY={1} gap={1}>
              <For each={tabs}>{tab =>
                <Button theme={t} label={tab} color={s.tab() === tab ? t().accent : t().textMuted} onClick={() => s.setTab(tab)} />
              }</For>
            </box>
            <Divider theme={t} />
            <Show when={docs()?.failures?.length}>
              <text fg={t().warning} wrapMode="char">Cannot read {docs()?.failures?.join(", ")}</text>
              <Button theme={t} color={t().accent} label="Retry reading change" onClick={retryRead} />
            </Show>
            <Switch fallback={<text fg={t().textMuted}>Reading change…</text>}>
              <Match when={s.tab() === "Tasks" && change()}>
                {c => <TaskGroups theme={t} change={c()} archived={archived()} />}
              </Match>
              <Match when={s.tab() === "Review" && docs()}>
                {d => <WorkspaceReview api={p.api} theme={t} docs={d()} specs={p.summary?.specs ?? []} archived={archived()} index={s.file()} step={step} />}
              </Match>
              <Match when={docs()}>
                {d => <Markdown theme={t} text={(s.tab() === "Design" ? d().design : d().proposal) || (d().failures?.length ? "Document unavailable." : "No " + s.tab().toLowerCase() + " yet.")} />}
              </Match>
            </Switch>
          </box>
        )}
      </Match>
      <Match when={p.spec}>
        {spec => <Specification theme={t} spec={spec()} selected={p.requirement} query={p.query()} state={s} />}
      </Match>
    </Switch>
  )
  return (
    <box width="100%" height="100%" onMouseDown={event => {
      if (event.button !== 0) return
      composer.blur()
      field?.blur()
    }}>
      <box flexDirection="row" flexWrap="wrap" justifyContent="space-between" paddingX={2} flexShrink={0}>
        <text fg={t().text}><b>OpenSpec</b><Show when={p.panel.width > 68}><span style={{ fg: t().textMuted }}> / {p.project}</span></Show></text>
        <box flexDirection="row" flexWrap="wrap" gap={p.panel.width < 44 ? 1 : 3}>
          <Show when={p.ready && selectedName()}>
            <Button theme={t} label="← overview" color={t().accent}
              onClick={() => { p.workflow.onBack(); setCursor(-1); setBrowse(true) }} />
          </Show>
          <Show when={narrow() && p.ready && selectedName()}>
            <Button theme={t} label={browse() ? "View" : "Browse"} color={t().accent} onClick={() => setBrowse(!browse())} />
          </Show>
          <Button theme={t} label={p.settings ? "← back" : "Settings"} color={t().accent} onClick={() => p.navigation.setSettings(!p.settings)} />
          <Button theme={t} label={composer.question() ? "← chat" : "← chat (esc)"} color={t().accent} onClick={() => p.panel.close()} />
        </box>
      </box>
      <Divider theme={t} />
      <box flexDirection="row" flexGrow={1} minHeight={0}>
        <Show when={!narrow() && navVisible()}><Navigation /></Show>
        <box flexGrow={1} minWidth={0} height="100%" backgroundColor={t().background}>
          <Show when={!narrow() || !navVisible()} fallback={<Navigation />}>
            <scrollbox ref={el => { detail = el; onCleanup(() => { detail = undefined }) }} flexGrow={1} minHeight={0}>
              <box paddingX={2} paddingTop={1}>
                <p.notices />
                <Show when={p.ready}>
                  <Content />
                </Show>
              </box>
            </scrollbox>
          </Show>
          <WorkspaceComposer api={p.api} panel={p.panel} theme={t} busy={p.busy} searching={searching()} composer={composer} />
        </box>
      </box>
      <Footer />
    </box>
  )
}
