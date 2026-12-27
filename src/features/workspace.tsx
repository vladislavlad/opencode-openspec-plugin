import { createEffect, createRoot, createSignal, onCleanup, Show } from "solid-js"
import type { Context, PanelInput } from "@opencode/plugin/tui/context"
import { currentSession, projectLocation } from "../lib/location"
import { createSidebarModel } from "../sidebar"

const panelName = "openspec.workspace"

export function registerWorkspace(api: Context, baselineAvailable: boolean) {
  const scope = (id: string) => JSON.stringify([id, projectLocation(api, id)])
  const [prefs, save] = api.storage.store<{ hidden: boolean }>("workspace", { initial: { hidden: false } })
  const open = () => {
    if (!currentSession(api)) {
      api.ui.toast.show({ variant: "info", message: "Open a session before using /openspec-view." })
      return
    }
    try {
      if (api.ui.panel.open(panelName, { presentation: "fullscreen" })) return
    } catch { /* A host can decline panel activation. */ }
    api.ui.toast.show({ variant: "warning", message: "Could not open the OpenSpec workspace. The sidebar is still available." })
  }

  // Both slots can mount at once, or replace one another in the same render.
  // Share signals and effects, never a renderable or its input bindings.
  type View = { model: ReturnType<typeof createSidebarModel>; attach: () => void; detach: () => void; dispose: () => void }
  const views = new Map<string, View>()
  function mount(id: string, key: string, panel?: PanelInput) {
    let view = views.get(key)
    if (!view) {
      view = createRoot((dispose) => {
        const [users, setUsers] = createSignal(0)
        const model = createSidebarModel({ api, sessionId: id, baselineAvailable, expand: open, visible: () => users() > 0 })
        const release = () => {
          views.delete(key)
          dispose()
        }
        createEffect(() => {
          if (users() || model.pending()) return
          queueMicrotask(() => {
            if (!users() && !model.pending() && views.get(key)?.model === model) release()
          })
        })
        return { model, attach: () => setUsers(n => n + 1), detach: () => setUsers(n => n - 1), dispose: release }
      })
      views.set(key, view)
    }
    view.attach()
    onCleanup(view.detach)
    return view.model.render(panel)
  }

  const releasePanel = api.ui.slot({
    append: "session.panel",
    render: panel => (
      <Show when={panel.name === panelName && currentSession(api) === panel.sessionID && scope(panel.sessionID)} keyed>
        {key => mount(panel.sessionID, key, panel)}
      </Show>
    ),
  })
  const releaseSidebar = api.ui.slot({
    append: "sidebar.content",
    render: slot => (
      <Show when={!prefs.hidden && scope(slot.sessionID)} keyed>
        {key => mount(slot.sessionID, key)}
      </Show>
    ),
  })
  for (const [name, title, run] of [
    ["open", "Open fullscreen workspace", open],
    ["sidebar", "Toggle OpenSpec in sidebar", async () => {
      try {
        await save(state => { state.hidden = !state.hidden })
        api.ui.toast.show({ variant: "info", message: prefs.hidden ? "OpenSpec hidden. Use /openspec-view." : "OpenSpec enabled in the sidebar." })
      } catch {
        api.ui.toast.show({ variant: "error", message: "Could not save OpenSpec sidebar visibility." })
      }
    }],
  ] as const) {
    const slash = name === "open" ? "openspec-view" : "openspec-sidebar"
    try {
      api.keymap.layer(() => ({ mode: "global", commands: [{
        id: "openspec." + name, group: "OpenSpec UI", title: "OpenSpec: " + title, palette: true,
        slash: { name: slash }, run,
      }] }))
    } catch {
      api.ui.toast.show({ variant: "error", message: "Cannot register /" + slash })
    }
  }
  return () => {
    releaseSidebar()
    releasePanel()
    for (const view of views.values()) view.dispose()
  }
}
