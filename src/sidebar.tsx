import { validArchiveName } from "./lib/archive-prompt"
import { batch, createEffect, createMemo, createSignal, For, Match, onCleanup, Show, Switch } from "solid-js"
import { Workspace, workspaceSelection } from "./components/workspace"
import type { Context, PanelInput } from "@opencode/plugin/tui/context"
import { hasOpenSpecTooling, isComplete, readOpenSpec, summaryEquals, type FileClient, type OpenSpecChange, type OpenSpecSummary } from "./lib/openspec"
import { parseChangeDocs, readChangeArtifacts, type ChangeDocs } from "./lib/change-docs"
import { clearInitMarker, readPluginState, writeInitMarker, type InitStage, type PluginState } from "./lib/config"
import { INIT_DISMISS_PROMPT, buildInitOnlyPrompt, buildInitPrompt } from "./lib/init-prompts"
import { buildUpdatePrompt, type UpdateTargets } from "./lib/update-prompt"
import { checkVersions, semverGt, type Update } from "./lib/updates"
import { buildMigrationPrompt, hasMigrations } from "./lib/migrations"
import { decideMigration, readLastVersion, recordVersion } from "./lib/version-history"
import { deleteChange } from "./lib/delete-change"
import { quitOpencode, sendPrompt, submitPrompt } from "./lib/send-prompt"
import { currentSession, projectLocation, sessionRunning } from "./lib/location"
import { themeColors } from "./lib/theme"
import { BackButton, Button, CollapsibleSection, Divider, ProgressBar, type Gate } from "./components/primitives"
import { ChangeDetail, ChangeRow } from "./components/changes"
import { RequirementDetail, SpecDetail, SpecNodeView, SpecRow, buildTree, findNode, parentArea } from "./components/specs"
import { SearchField } from "./components/search"
import { SettingsView } from "./components/settings"
import {
  ToolingReloadBanner,
  InitBanner,
  InitScreen,
  InitStatus,
  initIncomplete,
  needsInit as needsInitDecision,
  setupStage,
} from "./components/init-flow"
import { PostUpdateBanner, UpdateBanner } from "./components/update-flow"
import { searchSpecs } from "./lib/search"
import { VERSION } from "./lib/version"
import { hasWorkflowSkills } from "./lib/openspec-tooling"
import { serverPaths } from "./lib/project-files"

const NO_PLUGIN_STATE: PluginState = { update: null, init: { inProgress: false, done: [] }, toolingVersion: null }
const ACTIVE_POLL_MS = 3000
const IDLE_POLL_MS = 15000

// Only the selected name and explicit invalidations trigger document reads.
// Summary polls can replace the change object without changing its name.
function createChangeDocs(client: FileClient, selection: () => string | undefined) {
  const name = createMemo(selection)
  const [docs, setDocs] = createSignal<ChangeDocs | null>(null)
  const [revision, invalidate] = createSignal(0)
  createEffect(() => {
    const selected = name()
    revision()
    setDocs(null)
    if (!selected) return
    let current = true
    onCleanup(() => { current = false })
    void readChangeArtifacts(client, selected).then(files => {
      if (current) setDocs(parseChangeDocs(files))
    })
  })
  return { docs, refresh: () => invalidate(n => n + 1) }
}

// The sidebar and fullscreen workspace share one project poll and busy gate per session
// and project location. Setup and update views consume the same model.
interface SidebarProps {
  api: Context
  sessionId: string
  baselineAvailable: boolean
  expand?: () => void
  visible?: () => boolean
}

export function OpenSpecSidebar(props: SidebarProps) {
  return createSidebarModel(props).render()
}

export function createSidebarModel(props: SidebarProps) {
  const workspace = workspaceSelection()
  const theme = createMemo(() => themeColors(props.api.theme))
  const [summary, setSummary] = createSignal<OpenSpecSummary | null>(null, { equals: summaryEquals })
  // null while the first load is in flight, so we don't flash the Init screen on startup.
  const [initialised, setInitialised] = createSignal<boolean | null>(null)
  const [changesOpen, setChangesOpen] = createSignal(false)
  const [completedOpen, setCompletedOpen] = createSignal(false)
  const [specsOpen, setSpecsOpen] = createSignal(false)
  const [selected, setSelected] = createSignal<string | null>(null)
  const [selectedSpec, setSelectedSpec] = createSignal<string | null>(null)
  const [selectedReq, setSelectedReq] = createSignal<string | null>(null)
  // The area the Specifications list is showing, as a path ("" = the root). Opening a spec keeps it,
  // so coming back from the detail view lands where the user was.
  const [currentArea, setCurrentArea] = createSignal("")
  const [hovered, setHovered] = createSignal<string | null>(null)
  const [specQuery, setSpecQuery] = createSignal("")
  // false once we know the init /opsx-* commands aren't loaded (written this session but not loaded yet).
  const [commandsReady, setCommandsReady] = createSignal<boolean | null>(null)
  const [readError, setReadError] = createSignal<string | null>(null)
  const [workflowFilesMissing, setWorkflowFilesMissing] = createSignal(false)
  // Hold the status line until the foreground and its background subagents settle.
  const [setupInProgress, setSetupInProgress] = createSignal(false)
  const [setupFailed, setSetupFailed] = createSignal(false) // the init turn ended without tooling
  const [reloadState, setReloadState] = createSignal<"idle" | "loading" | "verifying" | "rejected">("idle")
  let reloadGeneration = 0
  const [showSettings, setShowSettings] = createSignal(false)
  const [headerHover, setHeaderHover] = createSignal(false)
  const [dot, setDot] = createSignal(0) // 0..2 – which of the "Initializing" dots is lit
  const [pluginUpdate, setPluginUpdate] = createSignal<Update | null>(null)
  const [cliLatest, setCliLatest] = createSignal<string | null>(null)
  const [legacyToolingVersion, setLegacyToolingVersion] = createSignal<string | null>(null)
  const [bannerDismissed, setBannerDismissed] = createSignal(false)
  // The whole `plugin:` block from config.yaml, filled by one read per poll: the setup marker drives
  // the status line, the interrupted banner and Resume; the update flag drives the post-update banner.
  const [pluginState, setPluginState] = createSignal<PluginState>(NO_PLUGIN_STATE)
  // Last version from the synchronously hydrated durable V2 store.
  const [lastVersion, setLastVersion] = createSignal<string | null>(null)
  const [submitting, setSubmitting] = createSignal(false)
  let pendingToolingReload = false // refresh the native catalog after Init
  let pendingUpdate: UpdateTargets | undefined
  let pendingVersionRecord = false // stamp storage once the migration turn ends

  const location = projectLocation(props.api, props.sessionId)
  let disposed = false
  const scope = JSON.stringify(location)
  const inScope = () => !disposed && currentSession(props.api) === props.sessionId
    && JSON.stringify(projectLocation(props.api)) === scope
  onCleanup(() => { disposed = true })
  const client: FileClient = {
    list: async (path) => {
      const result = await props.api.client.file.list({ location, path })
      const paths = serverPaths(result.location.directory)
      return result.data.map((entry) => ({ name: paths.basename(entry.path), type: entry.type }))
    },
    read: (path) => props.api.client.file.read({ location, path }).then((bytes) => new TextDecoder().decode(bytes)),
  }

  // ---- derived state ------------------------------------------------------

  const activeList = createMemo(() => summary()?.changes.filter((c) => !isComplete(c)) ?? [])
  const completedList = createMemo(() => summary()?.changes.filter(isComplete) ?? [])
  const specMatches = createMemo(() => searchSpecs(summary()?.specs ?? [], specQuery()))
  // A query searches the whole tree, so while one is active the grouping goes away and the results
  // are one flat list – otherwise a match would sit behind a click, and the header would count specs
  // the user can't see.
  const filtering = () => specQuery().trim() !== ""
  const specTree = createMemo(() => buildTree(summary()?.specs ?? []))
  // Fall back to the root when the area disappears – files can move between polls. The node is what
  // the section renders, header included, so a stale path can't outlive the area it names.
  const areaNode = createMemo(() => findNode(specTree(), currentArea()) ?? specTree())
  const activeTotal = createMemo(() => activeList().reduce((sum, c) => sum + c.totalTasks, 0))
  const activeDone = createMemo(() => activeList().reduce((sum, c) => sum + c.completedTasks, 0))

  // Agent mid-turn – used to disable actions and defer catalog retry.
  const busy = createMemo(() => sessionRunning(props.api, props.sessionId))
  const checkGate: Gate = {
    disabled: () => busy() || submitting(),
    onDisabledClick: () => props.api.ui.toast.show({ variant: "info", message: "Wait until the agent finishes working" }),
  }
  const actionsDisabled = () => !!readError() || busy() || submitting()
  const explainDisabled = () => {
    if (readError()) props.api.ui.toast.show({ variant: "warning", message: "Retry reading the project first" })
    else checkGate.onDisabledClick?.()
  }
  const gate: Gate = { disabled: actionsDisabled, onDisabledClick: explainDisabled }
  const allowAction = () => {
    if (!inScope()) return false
    if (!actionsDisabled()) return true
    explainDisabled()
    return false
  }
  // Runs `action` as an agent turn, unless one is already going.
  const whenIdle = (action: () => void) => { if (allowAction()) action() }
  // Reserve the gate before touching completion flags. A rejected second click must not clear
  // the first request's state while the host still reports idle. Keep host busy separate: only
  // its running-to-idle transition means an agent turn completed.
  const submitAction = async (action: () => Promise<void>) => {
    if (!allowAction()) return
    setSubmitting(true)
    try { await action() }
    finally { if (!disposed) setSubmitting(false) }
  }

  const initState = () => pluginState().init
  const stage = createMemo(() => setupStage(initState()))
  const initStopped = createMemo(() => initIncomplete({ init: initState(), busy: busy(), setupInProgress: setupInProgress() }))
  const needsInit = createMemo(() => needsInitDecision({ initialised: initialised(), init: initState() }))
  const cliCurrent = createMemo(() => pluginState().toolingVersion ?? legacyToolingVersion())
  const cliUpdate = createMemo(() => {
    const current = cliCurrent()
    const next = cliLatest()
    return current && next && semverGt(next, current) ? { current, next } : null
  })
  const toolingMissing = () => workflowFilesMissing() && commandsReady() === false
  const retryTooling = () => reloadState() === "rejected" || (!toolingMissing() && (reloadState() === "verifying"
    || (reloadState() === "idle" && initialised() === true && commandsReady() === false)))
  const refreshNeeded = () => initialised() !== null && summary() !== null && reloadState() !== "loading" && !retryTooling()
    && (!cliCurrent() || toolingMissing())
  const updateAvailable = createMemo(() => pluginUpdate() != null || cliUpdate() != null)

  // What to do about the version we're running on. Two sources – the flag an update turn left in
  // config.yaml, and a version bump that happened outside the sidebar entirely. The whole table
  // lives in `decideMigration`; here it's only wired to signals and rendered.
  const migration = createMemo(() =>
    decideMigration({ flag: pluginState().update, last: lastVersion(), current: VERSION, hasEntries: hasMigrations }),
  )

  let historyRead = false
  let recording = false
  const saveVersion = async () => {
    if (recording || disposed) return
    recording = true
    if (await recordVersion(props.api)) {
      if (!disposed) setLastVersion(VERSION)
    }
    recording = false
  }
  const syncVersionHistory = () => {
    if (!historyRead) {
      historyRead = true
      setLastVersion(readLastVersion(props.api))
    }
    const decision = migration()
    if (decision.show === "none" && decision.record) void saveVersion()
  }

  // Resolved from the live summary so detail views keep updating while polling.
  const selectedChange = createMemo(() => summary()?.changes.find((c) => c.name === selected()) ?? null)
  const selectedSpecData = createMemo(() => summary()?.specs.find((s) => s.name === selectedSpec()) ?? null)
  const selectedRequirement = createMemo(
    () => selectedSpecData()?.requirements.find((r) => r.name === selectedReq()) ?? null,
  )

  // ---- navigation ---------------------------------------------------------

  // Selections are mutually exclusive. Hover is cleared because an unmounted row never fires onMouseOut.
  const show = (next: { change?: string; spec?: string; req?: string }) => {
    if (next.change !== selected() || workspace.archive()) workspace.selectChange()
    workspace.setArchive(null)
    workspace.setSource(false)
    setHovered(null)
    setSelected(next.change ?? null)
    setSelectedSpec(next.spec ?? null)
    setSelectedReq(next.req ?? null)
  }
  const { docs: changeDocs, refresh: refreshDocs } = createChangeDocs(client, () => selectedChange()?.name)

  const openChange = (change: string) => show({ change })
  const openSpec = (spec: string) => show({ spec })
  // Entering an area is a selection like any other, so it clears the detail views; leaving goes one
  // level up, not all the way to the root.
  const openArea = (path: string) => {
    show({})
    setCurrentArea(path)
  }
  const leaveArea = () => setCurrentArea((path) => parentArea(path))
  const openRequirement = (req: string) => show({ spec: selectedSpec() ?? undefined, req })
  const backToList = () => show({})
  const backToSpec = () => show({ spec: selectedSpec() ?? undefined })

  // ---- actions ------------------------------------------------------------

  // `resume` keeps the recorded stages and skips them; Init starts over from scratch. The marker is
  // stamped and the state re-read before the turn is submitted, so Resume never builds its prompt
  // from a stale poll – and survives an agent that dies on its first tool call.
  const startInit = (resume: boolean) => submitAction(async () => {
    setSetupInProgress(true)
    ++reloadGeneration
    setReloadState("idle")
    setSetupFailed(false)
    pendingToolingReload = true

    const marked = await writeInitMarker(props.api, !resume)
    const state = await readPluginState(client).catch(() => null)
    // A pending model may outlive both slots. Never retarget setup to the new chat.
    if (!state || !inScope()) {
      pendingToolingReload = false
      setSetupInProgress(false)
      if (!state && inScope()) setReadError("Cannot read OpenSpec configuration.")
      return
    }
    setPluginState(state)

    const stageDone = (s: InitStage) => resume && state.init.done.includes(s)
    const done = { tooling: stageDone("tooling"), config: stageDone("config"), specs: stageDone("specs") }
    const sent = await submitPrompt(
      props.api,
      props.baselineAvailable ? buildInitPrompt(done, marked) : buildInitOnlyPrompt(marked),
    )
    if (!sent) { setSetupInProgress(false); pendingToolingReload = false }
  })
  const initOpenSpec = () => void startInit(false)
  const resumeInit = () => void startInit(true)
  // Dropping the marker is a plain yaml edit, so do it here and refresh – no agent turn needed.
  // Only when we can't reach the file does it cost the user a turn.
  const dismissInit = () =>
    inScope() && void clearInitMarker(props.api).then((cleared) =>
      cleared ? void loadFresh() : whenIdle(() => void submitPrompt(props.api, INIT_DISMISS_PROMPT)),
    )

  const removeChange = async (name: string) => {
    if (await deleteChange(props.api, name, allowAction)) await loadFresh()
  }

  const sendUpdate = (targets: UpdateTargets) =>
    void submitAction(async () => {
      pendingUpdate = targets
      const sent = await submitPrompt(props.api, buildUpdatePrompt(targets))
      if (!sent) pendingUpdate = undefined
    })
  const completeUpdate = () => {
    const d = migration()
    if (d.show !== "migrate") return
    void submitAction(async () => {
      pendingVersionRecord = true
      const sent = await submitPrompt(props.api, buildMigrationPrompt(d.range, { clearFlag: d.fromFlag }))
      if (!sent) pendingVersionRecord = false
    })
  }

  // Hit the npm registry once per directory (or per manual Check Versions), never on a poll. A fresh
  // check re-shows a dismissed banner. Available updates aren't toasted – they show in the banner.
  const runVersionCheck = async (notify = false) => {
    const [s] = await Promise.all([checkVersions(client), notify ? loadFresh() : undefined])
    if (disposed) return
    setCliLatest(s.cliLatest)
    setLegacyToolingVersion(s.legacyToolingVersion)
    setPluginUpdate(s.plugin)
    setBannerDismissed(false)
    if (!notify || readError()) return
    if (!s.pluginLatest && !s.cliLatest) props.api.ui.toast.show({ variant: "warning", message: "Couldn't reach npm registry" })
    else if (s.pluginLatest && s.cliLatest && !updateAvailable() && cliCurrent() && commandsReady() === true && !retryTooling()) {
      props.api.ui.toast.show({ variant: "success", message: "All versions are up to date" })
    }
  }

  // OpenCode acknowledges a reload before the rebuilt catalog is necessarily visible.
  // Only a read started after that acknowledgement can verify the new catalog.
  const reloadTooling = async () => {
    const generation = ++reloadGeneration
    setReloadState("loading")
    try {
      await props.api.client.location.reload()
      if (disposed || generation !== reloadGeneration) return
      setReloadState("verifying")
    } catch {
      if (disposed || generation !== reloadGeneration) return
      setReloadState("rejected")
    }
    ++reloadGeneration
    await loadFresh()
  }

  const readCatalogs = async () => {
    const [legacy, skills] = await Promise.all([
      props.api.client.command.list({ location }).then((r) => r.data.some((c) => c.name === "opsx-propose")).catch(() => null),
      props.api.client.skill.list({ location }).then((r) => hasWorkflowSkills(r.data.map((skill) => skill.name))).catch(() => null),
    ])
    return { legacy, skills }
  }

  const updateCatalogAvailability = ({ legacy, skills }: Awaited<ReturnType<typeof readCatalogs>>) => {
    const ready = legacy === true || skills === true
    if (ready || (legacy === false && skills === false)) setCommandsReady(ready)
    if (ready && reloadState() === "verifying") setReloadState("idle")
  }

  // ---- polling ------------------------------------------------------------

  let loading: Promise<void> | undefined
  function load() {
    return loading ??= readSidebar().finally(() => { loading = undefined })
  }

  // A poll that started before an agent turn ended may still hold the previous project state.
  async function loadFresh() {
    if (loading) await loading
    await load()
  }

  async function readSidebar() {
    if (disposed) return
    const generation = reloadGeneration
    let failure = "Cannot read OpenSpec project files."
    try {
      const s = await readOpenSpec(client)
      if (disposed || generation !== reloadGeneration) return
      failure = "Cannot read OpenSpec configuration."
      const [catalogs, projectTooling, state] = await Promise.all([
        readCatalogs(),
        s && hasOpenSpecTooling(client),
        readPluginState(client),
      ])
      if (disposed || generation !== reloadGeneration) return
      const ready = catalogs.skills === true || projectTooling === true
      if (s && !ready && (projectTooling === null || catalogs.skills === null)) {
        setReadError("Cannot verify OpenSpec workflow files.")
        return
      }
      // Publish one snapshot. A partial read must never replace a good project with Init.
      batch(() => {
        setSummary(s)
        setPluginState(state)
        updateCatalogAvailability(catalogs)
        setWorkflowFilesMissing(projectTooling === false)
        setInitialised(s !== null && ready)
        setReadError(null)
      })
    } catch {
      if (!disposed && generation === reloadGeneration) setReadError(failure)
      return
    }
    syncVersionHistory()
  }

  createEffect(() => {
    if (!location.directory) return
    void load()
    void runVersionCheck()
  })

  createEffect(() => {
    if (!location.directory || props.visible?.() === false) return
    const id = setInterval(load, busy() ? ACTIVE_POLL_MS : IDLE_POLL_MS)
    onCleanup(() => clearInterval(id))
  })

  // Move the lit "Initializing" dot while setup runs.
  createEffect(() => {
    if (!setupInProgress()) return setDot(0)
    const id = setInterval(() => setDot((d) => (d + 1) % 3), 500)
    onCleanup(() => clearInterval(id))
  })

  // Read after the idle transition, even if a poll that started before it is still in flight.
  const finishSetup = async (isCurrent: () => boolean) => {
    if (loading) await loading
    if (!isCurrent()) return
    await load()
    if (!isCurrent()) return
    setSetupInProgress(false)
    setSetupFailed(initialised() !== true)
    if (pendingToolingReload) {
      pendingToolingReload = false
      void reloadTooling()
    }
  }

  // The init/update turn ends on busy→idle. sawBusy guards against firing before it has started.
  let sawBusy = false
  createEffect(() => {
    if (busy()) {
      sawBusy = true
      if (initState().inProgress) setSetupInProgress(true)
      return
    }
    if (!sawBusy) return
    sawBusy = false
    refreshDocs()
    const finishingSetup = setupInProgress()
    if (finishingSetup) {
      let cancelled = false
      onCleanup(() => { cancelled = true })
      void finishSetup(() => !cancelled && !disposed && !busy())
    }
    if (pendingUpdate) {
      const update = pendingUpdate
      pendingUpdate = undefined
      void (update.cli ? reloadTooling() : loadFresh())
    } else if (!finishingSetup) void loadFresh()
    if (pendingVersionRecord) {
      pendingVersionRecord = false
      void saveVersion()
    }
  })

  // Expand a section the first time it has items; after that the user's toggling wins.
  const autoOpenOnce = (count: () => number, open: (v: boolean) => void) => {
    let opened = false
    createEffect(() => {
      if (opened || count() === 0) return
      opened = true
      open(true)
    })
  }
  autoOpenOnce(() => activeList().length, setChangesOpen)
  autoOpenOnce(() => completedList().length, setCompletedOpen)
  autoOpenOnce(() => summary()?.specs.length ?? 0, setSpecsOpen)

  const archive = (name: string) => {
    if (!allowAction() || !completedList().some((entry) => entry.name === name)) return
    if (!validArchiveName(name)) {
      props.api.ui.toast.show({ variant: "error", message: "Cannot archive this change name safely." })
      return
    }
    void submitPrompt(props.api, `/opsx-archive ${name}`)
  }

  // ---- views --------------------------------------------------------------

  // The list screen: banners, the action row, and the three collapsible sections.
  const QuickActions = (options: { candidates: OpenSpecChange[]; compose?: (text: string) => void }) => {
    const compose = options.compose ?? ((text: string) => void sendPrompt(props.api, text))
    const [choosing, setChoosing] = createSignal(false)
    createEffect(() => {
      if (options.candidates.length < 2) setChoosing(false)
    })
    return (
      <box>
        <Show when={updateAvailable() && !bannerDismissed()}>
          <UpdateBanner
            theme={theme}
            pluginUpdate={pluginUpdate}
            cliUpdate={cliUpdate}
            onDismiss={() => setBannerDismissed(true)}
            onSettings={() => {
              setBannerDismissed(true)
              setShowSettings(true)
            }}
          />
        </Show>

        <PostUpdateBanner theme={theme} decision={migration} onComplete={completeUpdate} onReopen={() => quitOpencode(props.api)} gate={gate} />

        <Show when={!retryTooling() || commandsReady() === true}>
          <box flexDirection="row" flexWrap="wrap" columnGap={2}>
            <Button theme={theme} label="Explore" color={theme().accent} {...gate} onClick={() => compose("/opsx-explore ")} />
            <Button theme={theme} label="Propose" color={theme().interactive} {...gate} onClick={() => compose("/opsx-propose ")} />
            <Show when={options.candidates.length > 0}>
              <Button
                theme={theme}
                label="Archive"
                color={theme().success}
                {...gate}
                onClick={() => {
                  const changes = options.candidates
                  if (changes.length === 1) archive(changes[0].name)
                  else setChoosing((open) => !open)
                }}
              />
            </Show>
          </box>
        </Show>

        <Show when={choosing() && options.candidates.length > 1}>
          <box paddingTop={1}>
            <text fg={theme().text}>Select one change to archive</text>
            <For each={options.candidates}>
              {(change) => (
                <Button theme={theme} label={change.name} color={theme().success} {...gate} onClick={() => { setChoosing(false); archive(change.name) }} />
              )}
            </For>
            <Button theme={theme} label="Cancel" color={theme().accent} onClick={() => setChoosing(false)} />
          </box>
        </Show>
      </box>
    )
  }
  const ListView = () => (
    <box>
      <QuickActions candidates={completedList()} />
      <CollapsibleSection
        theme={theme}
        open={changesOpen}
        onToggle={() => setChangesOpen((x) => !x)}
        label="Active Changes"
        labelColor={theme().warning}
        count={activeList().length}
        collapsedSummary={
          <Show when={activeList().length > 0}>
            <box paddingLeft={2}>
              <ProgressBar theme={theme} done={activeDone()} total={activeTotal()} showNumberOfTasks />
            </box>
          </Show>
        }
      >
        <For each={activeList()}>
          {(change) => <ChangeRow theme={theme} change={change} hovered={hovered} setHovered={setHovered} onSelect={openChange} />}
        </For>
      </CollapsibleSection>

      <CollapsibleSection
        theme={theme}
        open={completedOpen}
        onToggle={() => setCompletedOpen((x) => !x)}
        label="Completed Changes"
        labelColor={theme().success}
        count={completedList().length}
      >
        <For each={completedList()}>
          {(change) => <ChangeRow theme={theme} change={change} hovered={hovered} setHovered={setHovered} onSelect={openChange} />}
        </For>
      </CollapsibleSection>

      <CollapsibleSection
        theme={theme}
        open={specsOpen}
        onToggle={() => setSpecsOpen((x) => !x)}
        label="Specifications"
        labelColor={theme().accent}
        count={specMatches().length}
      >
        <SearchField theme={theme} renderer={props.api.renderer} value={specQuery} onInput={setSpecQuery} placeholder="Search specs" />
        <Show when={specMatches().length > 0} fallback={<text fg={theme().textMuted}>{"  No matches"}</text>}>
          <Show
            when={!filtering()}
            fallback={
              <For each={specMatches()}>
                {(match) => (
                  <SpecRow
                    theme={theme}
                    spec={match.spec}
                    hovered={hovered}
                    setHovered={setHovered}
                    onSelect={openSpec}
                    matchedRequirements={match.matchedRequirements}
                    showPath
                  />
                )}
              </For>
            }
          >
            <SpecNodeView
              theme={theme}
              node={areaNode()}
              hovered={hovered}
              setHovered={setHovered}
              onSelectArea={openArea}
              onSelectSpec={openSpec}
              onBack={leaveArea}
            />
          </Show>
        </Show>
      </CollapsibleSection>

      <Divider theme={theme} />
    </box>
  )

  const ready = () => !showSettings() && !needsInit() && initialised() === true && !!summary()
  const onCommand = (text: string, submit?: boolean) => {
    if (submit) archive(selected() ?? "")
    else void sendPrompt(props.api, text)
  }
  const workflow = { gate, onCommand, onDelete: (name: string) => void removeChange(name), onBack: backToList }
  const navigation = { openChange, openSpec, setQuery: setSpecQuery, setSettings: setShowSettings }
  const Notices = () => (
    <box>
      <Show when={readError()}>
        <box paddingBottom={1}>
          <text fg={theme().warning} wrapMode="word">
            {readError()}{summary() ? " Showing the last successful read." : ""}
          </text>
          <Button theme={theme} label="Retry reading" color={theme().accent} onClick={() => void load()} />
        </box>
      </Show>

      <Show when={setupInProgress() && !showSettings()}>
        <InitStatus theme={theme} stage={stage} dot={dot} />
      </Show>

      <Show when={!readError() && !showSettings() && initStopped()}>
        <InitBanner theme={theme} stage={stage} gate={gate} onResume={resumeInit} onDismiss={dismissInit} />
      </Show>

      <Show when={showSettings()}>
        <SettingsView
          theme={theme}
          cliCurrent={cliCurrent}
          cliLatest={cliLatest}
          pluginUpdate={pluginUpdate}
          cliUpdate={cliUpdate}
          refreshNeeded={refreshNeeded}
          checkGate={checkGate}
          onCheck={() => void runVersionCheck(true)}
          onUpdate={sendUpdate}
          restartRequired={() => migration().show === "reopen"}
          onRestart={() => quitOpencode(props.api)}
          gate={gate}
        />
      </Show>

      <Show when={!readError() && !busy() && retryTooling()}>
        <ToolingReloadBanner rejected={reloadState() === "rejected"} theme={theme} onReload={() => void submitAction(reloadTooling)} gate={gate} />
      </Show>

      <Show when={!readError() && !setupInProgress() && !showSettings() && needsInit()}>
        <InitScreen
          theme={theme}
          aborted={() => setupFailed() || initState().inProgress}
          onInit={initOpenSpec}
          gate={gate}
        />
      </Show>
    </box>
  )
  const Sidebar = () => (
    <box>
      <box
        flexDirection="row"
        justifyContent="space-between"
        onMouseOver={() => setHeaderHover(true)}
        onMouseOut={() => setHeaderHover(false)}
      >
        <text fg={theme().text}>
          <b>OpenSpec</b>
          <Show when={headerHover()}>
            {" "}<span style={{ fg: theme().textMuted }}>{VERSION}</span>
          </Show>
        </text>
        <box flexDirection="row">
          <Show when={props.expand}>
            <Button theme={theme} label="⌜⌟ Expand" color={theme().accent} onClick={() => props.expand?.()} />
          </Show>
          <Show when={!showSettings()} fallback={<BackButton theme={theme} onBack={() => setShowSettings(false)} />}>
            <Button
              theme={theme}
              label="Settings"
              paddingRight={0}
              color={theme().accent}
              onClick={() => setShowSettings(true)}
            />
          </Show>
        </box>
      </box>
      <Divider theme={theme} />

      <Notices />
      <Show when={ready()}>
        <Switch fallback={<ListView />}>
          <Match when={selectedChange()}>
            {(change) => (
              <ChangeDetail
                theme={theme}
                change={change()}
                docs={changeDocs()}
                onPanel={props.expand && (() => { workspace.setTab("Review"); props.expand?.() })}
                onRetry={refreshDocs}
                {...workflow}
              />
            )}
          </Match>
          <Match when={selectedRequirement()}>
            {(req) => <RequirementDetail theme={theme} req={req()} onBack={backToSpec} />}
          </Match>
          <Match when={selectedSpecData()}>
            {(spec) => (
              <SpecDetail
                theme={theme}
                spec={spec()}
                renderer={props.api.renderer}
                query={specQuery}
                onQuery={setSpecQuery}
                onOpenReq={openRequirement}
                onBack={backToList}
              />
            )}
          </Match>
        </Switch>
      </Show>
    </box>
  )

  return {
    pending: () => submitting() || setupInProgress() || reloadState() === "loading"
      || (busy() && (!!pendingUpdate || pendingVersionRecord)),
    render: (panel?: PanelInput) => panel ? (
      <Workspace
        api={props.api} panel={panel} theme={theme} client={client} state={workspace} busy={busy()}
        project={serverPaths(location.directory).basename(location.directory)}
        summary={summary()} ready={ready()} notices={Notices} actions={QuickActions}
        settings={showSettings()} navigation={navigation} workflow={workflow}
        send={(text, edit) => void submitAction(async () => { await sendPrompt(props.api, text, { edit }) })}
        query={specQuery} matches={specMatches()}
        change={selectedChange()} docs={changeDocs()} spec={selectedSpecData()} requirement={selectedReq()}
        onRetry={refreshDocs}
      />
    ) : <Sidebar />,
  }
}
