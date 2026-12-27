import { afterAll, beforeAll, expect, spyOn, test } from "bun:test"
import { testRender } from "@opentui/solid"
import { parseColor } from "@opentui/core"
import { createSignal } from "solid-js"
import plugin from "../src/index"
import type { Context, SlotClaim } from "@opencode/plugin/tui/context"
import type { Color, ThemeColors } from "../src/lib/theme"
import { activityFrames } from "../src/components/agent"
import { OpenSpecSidebar } from "../src/sidebar"
import { VERSION } from "../src/lib/version"

// The poll asks npm for the latest versions. Left to the real network, an update banner appears
// wherever the registry answers and not where it doesn't, so the frame differs between a laptop and
// CI — and everything below the banner shifts down out of a 26-row capture. `fetchLatest` turns any
// failure into null, which is the "nothing to report" path these tests want.
const realFetch = globalThis.fetch
beforeAll(() => {
  globalThis.fetch = (() => Promise.reject(new Error("no registry in tests"))) as typeof fetch
})
afterAll(() => {
  globalThis.fetch = realFetch
})

const theme = {
  text: "#ffffff",
  textMuted: "#888888",
  accent: "#00aaff",
  interactive: "#aa88ff",
  success: "#00ff00",
  warning: "#ffaa00",
  error: "#ff0000",
  background: "#000000",
  borderSubtle: "#444444",
} as unknown as ThemeColors

// A project on disk, as the file API would report it. Paths not listed here read as missing.
type Fs = { dirs: Record<string, { name: string; type: "file" | "directory" }[]>; files: Record<string, string> }

function stubApi(fs: Fs, opts: { busy?: boolean; kv?: Record<string, unknown> } = {}): Context {
  const kv = opts.kv ?? {}
  return {
    theme: {
      hue: { interactive: { 200: theme.interactive }, accent: { 200: theme.accent } },
      text: { base: theme.text, muted: theme.textMuted, action: { primary: { base: theme.accent }, secondary: { base: theme.interactive } }, feedback: { success: { base: theme.success }, warning: { base: theme.warning }, error: { base: theme.error } } },
      background: { base: theme.background }, border: { base: theme.borderSubtle },
    },
    location: { directory: "/project" },
    data: { session: { get: () => ({ location: { directory: "/project" } }), status: () => opts.busy ? "running" : "idle" } },
    client: {
      session: { switchAgent: async () => {}, switchModel: async () => {}, prompt: async () => {} },
      file: {
        list: ({ path, location }: { path: string; location: { directory: string } }) => Promise.resolve({
          location,
          data: (fs.dirs[path] ?? []).map((entry) => ({ path: `${path}/${entry.name}${entry.type === "directory" ? "/" : ""}`, type: entry.type })),
        }),
        read: async ({ path }: { path: string }) => {
          const content = fs.files[path]
          if (content === undefined) throw { _tag: "FileNotFoundError" }
          return new TextEncoder().encode(content)
        },
      },
      skill: { list: async () => ({ data: [] }) },
      command: { list: () => Promise.resolve({ data: [{ name: "opsx-propose" }] }) },
    },
    storage: { store: () => [kv, async (update: (draft: typeof kv) => void) => update(kv)] },
    ui: { toast: { show: () => {} }, router: { current: () => ({ type: "session", sessionID: "s1" }) }, model: { current: () => ({ providerID: "provider", modelID: "model" }) } },
    renderer: { on: () => {}, off: () => {}, currentFocusedRenderable: null },
    keymap: { layer: () => {} },
  } as unknown as Context
}

const dir = (...names: string[]) => names.map((name) => ({ name, type: "directory" as const }))
const file = (...names: string[]) => names.map((name) => ({ name, type: "file" as const }))

// Everything `openspec init --tools opencode` writes, so `hasOpenSpecTooling` reports true.
const TOOLED: Fs["dirs"] = {
  ".opencode/commands": file(
    "opsx-apply.md",
    "opsx-archive.md",
    "opsx-explore.md",
    "opsx-propose.md",
    "opsx-sync.md",
    "opsx-update.md",
  ),
  ".opencode/skills": dir(
    "openspec-apply-change",
    "openspec-archive-change",
    "openspec-explore",
    "openspec-propose",
    "openspec-sync-specs",
    "openspec-update-change",
  ),
}

// A mounted sidebar to drive: `settle` lets the async load and every later click land, `rows` is the
// frame line by line so a row can be found and clicked by its text.
async function mount(fs: Fs, opts?: { busy?: boolean; kv?: Record<string, unknown>; height?: number; configure?: (api: Context) => void }) {
  const api = stubApi(fs, opts)
  opts?.configure?.(api)
  const { renderOnce, captureCharFrame, renderer, mockMouse } = await testRender(
    () => <OpenSpecSidebar api={api} sessionId="s1" baselineAvailable={true} />,
    // A test that walks into a tree needs room for the rows it clicks; a row pushed past the last
    // line is invisible to the frame and so to the assertions.
    { width: 46, height: opts?.height ?? 26 },
  )
  const settle = async () => {
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 10))
      await renderOnce()
    }
  }
  const rows = () => captureCharFrame().split("\n")
  await settle()
  return {
    rows,
    settle,
    destroy: () => renderer.destroy(),
    // Clicks `text` where it is drawn. On the text itself, not somewhere on its row: a row can hold
    // a label and a control side by side, and only one of them is clickable.
    click: async (text: string) => {
      const y = rows().findIndex((line) => line.includes(text))
      if (y < 0) throw new Error(`no row containing "${text}"`)
      await mockMouse.click(rows()[y].indexOf(text) + 1, y)
      await settle()
    },
  }
}

// The sidebar loads asynchronously, so let the poll settle before capturing. The frame comes back
// as one whitespace-collapsed line: the panel wraps by word, and asserting on wrapped text would
// pin the tests to a terminal width nobody chose.
async function frame(fs: Fs, opts?: { busy?: boolean; kv?: Record<string, unknown> }): Promise<string> {
  const view = await mount(fs, opts)
  const out = view.rows().join("\n")
  view.destroy()
  return out.replace(/\s+/g, " ").trim()
}

test("an unprepared project gets the Init screen, not the browser", async () => {
  const view = await mount({ dirs: {}, files: {} })
  const text = () => view.rows().join(" ").replace(/\s+/g, " ")
  try {
    expect(text()).toContain("OpenSpec")
    expect(text()).toContain("Not initialized for this project")
    expect(text()).toContain("Init")
    expect(text()).not.toContain("Active Changes")
    await view.click("Settings")
    expect(text()).toContain("Check Versions")
    expect(text()).not.toContain("Refresh OpenSpec")
  } finally { view.destroy() }
})

test("a failed first read offers retry without Init until the root is confirmed missing", async () => {
  let offline = true
  const view = await mount({ dirs: {}, files: {} }, {
    configure(api) {
      const list = api.client.file.list
      api.client.file.list = async (input) => {
        if (input.path !== "openspec") return list(input)
        if (offline) throw new Error("private server response")
        throw { _tag: "FileNotFoundError" }
      }
    },
  })
  const text = () => view.rows().join(" ").replace(/\s+/g, " ")
  try {
    expect(text()).toContain("Cannot read OpenSpec project files")
    expect(text()).not.toContain("private server response")
    expect(text()).not.toContain("Init")
    offline = false
    await view.click("Retry reading")
    expect(text()).not.toContain("Retry reading")
    expect(text()).toContain("Not initialized for this project")
  } finally { view.destroy() }
})

test("a failed task or config read preserves the previous snapshot and prevents stale actions", async () => {
  const path = "openspec/changes/login/tasks.md"
  const fs: Fs = {
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("login") },
    files: { [path]: "- [x] done", "openspec/config.yaml": "plugin:\n  tooling-version: 2.4.1" },
  }
  let broken = ""
  let prompts = 0
  const view = await mount(fs, {
    height: 46,
    configure(api) {
      const read = api.client.file.read
      api.client.file.read = async (input) => {
        if (input.path === broken) throw new Error("offline")
        return read(input)
      }
      api.client.session.prompt = async () => { prompts++ }
    },
  })
  const text = () => view.rows().join(" ").replace(/\s+/g, " ")
  try {
    expect(text()).toContain("Completed Changes: 1")
    broken = path
    await view.click("Settings")
    await view.click("Check Versions")
    expect(text()).toContain("Showing the last successful read")
    expect(text()).toContain("2.4.1")
    await view.click("← back")
    expect(text()).toContain("Completed Changes: 1")
    await view.click("Archive")
    expect(text()).toContain("Retry reading")
    expect(prompts).toBe(0)
    broken = "openspec/config.yaml"
    fs.files[path] = "- [ ] reopened"
    await view.click("Retry reading")
    expect(text()).toContain("Cannot read OpenSpec configuration")
    expect(text()).toContain("Completed Changes: 1")
    await view.click("Settings")
    expect(text()).toContain("2.4.1")
    broken = ""
    await view.click("Check Versions")
    expect(text()).not.toContain("Retry reading")
    await view.click("← back")
    expect(text()).toContain("Active Changes: 1")
    expect(text()).not.toContain("Not initialized")
    expect(prompts).toBe(0)
  } finally { view.destroy() }
})

test("unreachable workflow files cannot prove that the project needs Init", async () => {
  let failed = true
  const view = await mount({ dirs: { openspec: dir("specs"), ...TOOLED }, files: {} }, {
    configure(api) {
      const list = api.client.file.list
      api.client.file.list = async (input) => {
        if (failed && input.path === ".opencode/commands") throw new Error("offline")
        return list(input)
      }
    },
  })
  try {
    expect(view.rows().join(" ")).toContain("Cannot verify OpenSpec workflow files")
    expect(view.rows().join(" ")).not.toContain("Init")
    failed = false
    await view.click("Retry reading")
    expect(view.rows().join(" ")).toContain("Active Changes")
  } finally { view.destroy() }
})

test("polling slows while idle and refreshes task progress when a turn finishes", async () => {
  const [busy, setBusy] = createSignal(false)
  const tasksPath = "openspec/changes/example/tasks.md"
  const fs: Fs = {
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("example") },
    files: { [tasksPath]: "- [ ] first\n- [ ] second\n" },
  }
  const schedule = spyOn(globalThis, "setInterval")
  const cancel = spyOn(globalThis, "clearInterval")
  const intervalIndex = (delay: number) => schedule.mock.calls.findLastIndex(([, ms]) => ms === delay)
  let view: Awaited<ReturnType<typeof mount>> | undefined
  try {
    view = await mount(fs, { get busy() { return busy() }, height: 36 })
    const firstIdle = intervalIndex(15000)
    expect(firstIdle).toBeGreaterThanOrEqual(0)
    expect(intervalIndex(3000)).toBe(-1)
    expect(view.rows().join(" ")).toContain("Active Changes: 1")

    setBusy(true)
    await view.settle()
    expect(cancel).toHaveBeenCalledWith(schedule.mock.results[firstIdle]?.value)
    const active = intervalIndex(3000)
    expect(active).toBeGreaterThan(firstIdle)
    const tick = schedule.mock.calls[active]?.[0]
    if (typeof tick !== "function") throw new Error("Missing active sidebar poll")

    fs.files[tasksPath] = "- [x] first\n- [ ] second\n"
    tick()
    await view.settle()
    expect(view.rows().join(" ")).toContain("1/2 tasks done")

    fs.files[tasksPath] = "- [x] first\n- [x] second\n"
    setBusy(false)
    await view.settle()
    expect(view.rows().join(" ")).toContain("Completed Changes: 1")
    expect(cancel).toHaveBeenCalledWith(schedule.mock.results[active]?.value)
    const lastIdle = intervalIndex(15000)
    expect(lastIdle).toBeGreaterThan(active)

    view.destroy()
    view = undefined
    expect(cancel).toHaveBeenCalledWith(schedule.mock.results[lastIdle]?.value)
  } finally {
    view?.destroy()
    schedule.mockRestore()
    cancel.mockRestore()
  }
})

test("a set-up project lists its changes and specs with the action row", async () => {
  const out = await frame({
    dirs: {
      ...TOOLED,
      openspec: dir("changes", "specs"),
      "openspec/changes": dir("add-search"),
      "openspec/specs": dir("sidebar-ui"),
    },
    files: {
      "openspec/changes/add-search/tasks.md": "- [x] one\n- [ ] two\n",
      "openspec/specs/sidebar-ui/spec.md": "## Purpose\nОболочка панели\n\n## Requirements\n\n### Requirement: Опрос\nПанель SHALL опрашивать.\n\n#### Scenario: Тик\n- **WHEN** прошло 3 секунды\n- **THEN** данные перечитываются\n",
    },
  })
  expect(out).toContain("Explore")
  expect(out).toContain("Propose")
  expect(out).not.toContain("edit, then run")
  expect(out).not.toContain("other actions: Build")
  expect(out.match(/\bExplore\b/g)).toHaveLength(1)
  expect(out.match(/\bPropose\b/g)).toHaveLength(1)
  expect(out).toContain("Active Changes")
  expect(out).toContain("add-search")
  expect(out).toContain("Specifications")
  expect(out).not.toContain("Not initialized")
})

test.each([
  { label: "Windows drive", directory: "C:\\Work\\OpenSpec", separator: "\\", suffix: "", area: "backend" },
  { label: "Windows UNC", directory: "\\\\server\\share\\OpenSpec", separator: "\\", suffix: "\\", area: "backend" },
  { label: "POSIX with a literal backslash", directory: "/workspace/openspec", separator: "/", suffix: "/", area: "team\\legacy" },
])("lists and opens changes and specs on a $label server", async ({ directory, separator, suffix, area }) => {
  const fs: Fs = {
    dirs: {
      ".agents/skills": dir(...TOOLED[".opencode/skills"].map((entry) => entry.name)),
      openspec: [...dir("changes", "specs"), ...file("config.yaml")],
      "openspec/changes": dir("add-search", "archive"),
      "openspec/specs": dir(area),
      ["openspec/specs/" + area]: dir("auth"),
    },
    files: {
      "openspec/config.yaml": "schema: spec-driven\n",
      "openspec/changes/add-search/tasks.md": "- [x] Implement\r\n- [ ] Review changes\r\n",
      ["openspec/specs/" + area + "/auth/spec.md"]: "## Purpose\nAccount login\n",
    },
  }
  const view = await mount(fs, {
    height: 40,
    configure(api) {
      api.client.file.list = async ({ path = "" } = {}) => ({
        location: { directory },
        data: (fs.dirs[path] ?? []).map((entry) => ({
          path: [path.replaceAll("/", separator), entry.name].join(separator) + (entry.type === "directory" ? suffix : ""),
          type: entry.type,
        })),
      })
    },
  })
  const visible = () => view.rows().join(" ").replace(/\s+/g, " ")
  try {
    expect(visible()).toContain("Specifications: 1")
    expect(visible()).toContain("Active Changes: 1")
    expect(visible()).toContain("1/2 tasks done")
    await view.click("▪ " + area)
    await view.click("▪ auth")
    expect(visible()).toContain("Account login")
    await view.click("← back")
    await view.click("← back")
    await view.click("add-search")
    expect(visible()).toContain("Review changes")
  } finally {
    view.destroy()
  }
})

// The marker without the `tooling` checkpoint means setup never got off the ground – the Init screen
// owns the view even though the directories exist.
test("a setup that never checkpointed tooling still shows the Init screen", async () => {
  const out = await frame({
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": [] },
    files: { "openspec/config.yaml": "schema: spec-driven\nplugin:\n  init:\n    in-progress: true\n    done: []\n" },
  })
  expect(out).toContain("Setup aborted")
  expect(out).toContain("Init")
  expect(out).not.toContain("Active Changes")
})

// Past the tooling checkpoint the browser stays, and the interrupted banner offers to continue.
test("an interrupted setup past tooling offers Resume above the browser", async () => {
  const out = await frame({
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": [] },
    files: {
      "openspec/config.yaml":
        'schema: spec-driven\nplugin:\n  init:\n    in-progress: true\n    done: ["tooling"]\n',
    },
  })
  expect(out).toContain("Initialization stopped")
  expect(out).toContain("while configuring the project")
  expect(out).toContain("Resume")
  expect(out).toContain("Dismiss")
})

test.each(["complete", "incomplete"])("setup waits for all subagents and the parent turn before showing %s state", async (outcome) => {
  const [busy, setBusy] = createSignal(false)
  const subagent = (id: string): ReturnType<Context["data"]["job"]["list"]>[number] => ({
    kind: "subagent", id, sessionID: "s1", childSessionID: id,
    status: "running", agent: "general", description: id, time: { started: 10 },
  })
  const first = subagent("first")
  const second = subagent("second")
  const [jobs, setJobs] = createSignal([first, second])
  const [pendingReport, setPendingReport] = createSignal(false)
  const [lastIdle, setLastIdle] = createSignal(20)
  const fs: Fs = {
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": [] },
    files: { "openspec/config.yaml": 'schema: spec-driven\nplugin:\n  init:\n    in-progress: true\n    done: ["tooling", "config"]\n' },
  }
  const view = await mount(fs, {
    get busy() { return busy() },
    configure(api) {
      Object.assign(api.data, { job: { list(sessionID: string) { return sessionID === "s1" ? jobs() : [] } } })
      Object.assign(api.data.session, {
        pending: { list: () => pendingReport() ? [{ type: "synthetic", payload: { metadata: { source: "subagent" } }, time: { created: 30 } }] : [] },
        message: { list: () => [{ type: "idle", time: { created: lastIdle() } }] },
      })
    },
  })
  const visible = () => view.rows().join(" ")
  const expectRunning = () => {
    expect(visible()).toContain("Deriving specs")
    expect(visible()).not.toContain("Initialization stopped")
    expect(visible()).not.toContain("Resume")
    expect(visible()).not.toContain("Dismiss")
  }
  try {
    expectRunning()
    setJobs([second])
    await view.settle()
    expectRunning()

    setPendingReport(true)
    setJobs([])
    await view.settle()
    expectRunning()

    setBusy(true)
    await view.settle()
    expectRunning()

    if (outcome === "complete") fs.files["openspec/config.yaml"] = "schema: spec-driven"
    setLastIdle(40)
    setBusy(false)
    await view.settle()
    expect(visible()).not.toContain("Deriving specs")
    if (outcome === "complete") expect(visible()).not.toContain("Initialization stopped")
    else expect(visible()).toContain("Initialization stopped")
  } finally {
    view.destroy()
  }
})

// The flag names the version an update turn was heading to; when it isn't the running one, the
// sidebar waits for the restart instead of migrating.
test("an update flag for another build asks for a reopen", async () => {
  const out = await frame({
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": [] },
    files: {
      "openspec/config.yaml":
        "schema: spec-driven\nplugin:\n  update-in-progress:\n    old: 0.3.0\n    new: 9.9.9\n",
    },
  })
  expect(out).toContain("Reopen opencode to finish updating to 9.9.9")
  expect(out).not.toContain("Complete Update")
})

// Grouping only shows up when the files are grouped: a flat project must look exactly as before.
test("a grouped project shows an Areas list beside the loose capabilities", async () => {
  const spec = (name: string) =>
    `## Purpose\n${name}\n\n## Requirements\n\n### Requirement: R\nСистема SHALL работать.\n\n#### Scenario: S\n- **WHEN** a\n- **THEN** b\n`
  const out = await frame({
    dirs: {
      ...TOOLED,
      openspec: dir("specs"),
      "openspec/specs": dir("backend", "project-config"),
      "openspec/specs/backend": dir("api", "auth"),
    },
    files: {
      "openspec/specs/project-config/spec.md": spec("Конфиг"),
      "openspec/specs/backend/auth/spec.md": spec("Вход"),
      "openspec/specs/backend/api/spec.md": spec("API"),
    },
  })
  expect(out).toContain("Specifications: 3") // every level counted
  expect(out).toContain("Areas: 1")
  expect(out).toContain("backend")
  expect(out).toContain("2 capabilities")
  expect(out).toContain("Capabilities: 1")
  expect(out).toContain("project-config")
})

// Walking the tree is the sidebar's own wiring: entering holds the full path, and leaving goes one
// level up rather than home. The header count stays the whole project at every level.
test("clicking an area opens it, and back returns to the area above", async () => {
  const spec = (name: string) =>
    `## Purpose\n${name}\n\n## Requirements\n\n### Requirement: R\nSHALL.\n\n#### Scenario: S\n- **WHEN** a\n- **THEN** b\n`
  const view = await mount({
    dirs: {
      ...TOOLED,
      openspec: dir("specs"),
      "openspec/specs": dir("backend"),
      "openspec/specs/backend": dir("auth", "inner"),
      "openspec/specs/backend/inner": dir("queue"),
    },
    files: {
      "openspec/specs/backend/auth/spec.md": spec("Вход"),
      "openspec/specs/backend/inner/queue/spec.md": spec("Очередь"),
    },
  }, { height: 40 })
  const text = () => view.rows().join("\n").replace(/\s+/g, " ")

  expect(text()).not.toContain("← back") // the root is not an area

  await view.click("▪ backend")
  expect(text()).toContain("▪ backend") // the header names where we are
  expect(text()).toContain("← back")
  expect(text()).toContain("▪ auth") // by leaf name, inside the node
  expect(text()).toContain("Specifications: 2") // still the whole project

  await view.click("▪ inner")
  expect(text()).toContain("▪ backend/inner") // the full path, not just the leaf
  expect(text()).toContain("▪ queue")

  await view.click("← back")
  expect(text()).toContain("▪ backend")
  expect(text()).not.toContain("▪ backend/inner") // one level up, not home

  await view.click("← back")
  expect(text()).not.toContain("← back")
  expect(text()).toContain("Areas: 1")
  view.destroy()
})

test("a flat project shows neither heading", async () => {
  const out = await frame({
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": dir("sidebar-ui") },
    files: {
      "openspec/specs/sidebar-ui/spec.md": "## Purpose\nПанель\n\n## Requirements\n\n### Requirement: R\nSHALL.\n\n#### Scenario: S\n- **WHEN** a\n- **THEN** b\n",
    },
  })
  expect(out).toContain("Specifications: 1")
  expect(out).toContain("sidebar-ui")
  expect(out).not.toContain("Areas:")
  expect(out).not.toContain("Capabilities:")
})


test("setup reloads the native catalog and a failed reload can be retried", async () => {
  const [busy, setBusy] = createSignal(false)
  const fs: Fs = { dirs: {}, files: {} }
  let reloads = 0
  let registered = false
  const view = await mount(fs, {
    get busy() { return busy() },
    height: 40,
    configure(api) {
      api.client.session.prompt = async () => { setBusy(true) }
      api.client.command.list = async () => ({ data: registered ? [{ name: "opsx-propose" }] : [] }) as any
      api.client.location = { reload: async () => {
        reloads++
        if (reloads === 1) throw new Error("temporarily offline")
        registered = true
      } } as any
    },
  })
  try {
    await view.click("Init")
    expect(busy()).toBe(true)
    fs.dirs = { ...TOOLED, openspec: [{ name: "config.yaml", type: "file" }] }
    fs.files["openspec/config.yaml"] = "schema: spec-driven"
    setBusy(false)
    await view.settle()
    expect(reloads).toBe(1)
    expect(view.rows().join(" ")).toContain("Retry commands")
    await view.click("Retry commands")
    expect(reloads).toBe(2)
    expect(view.rows().join(" ")).not.toContain("Retry commands")
    expect(view.rows().join(" ")).toContain("Explore")
  } finally { view.destroy() }
})

test("competing update clicks preserve the accepted turn through a stale config read", async () => {
  const [busy, setBusy] = createSignal(false)
  const toasts: string[] = []
  let sends = 0
  let finish!: () => void
  const firstConfig = Promise.withResolvers<Uint8Array>()
  let configReads = 0
  const previousFetch = globalThis.fetch
  globalThis.fetch = (async (url) => new Response(JSON.stringify({ version: String(url).endsWith("opencode-v2-openspec-plugin/latest") ? "2.9.9" : "2.2.0" }))) as typeof fetch
  const fs: Fs = {
    dirs: { ".opencode/skills": dir("openspec-explore") },
    files: { ".opencode/skills/openspec-explore/SKILL.md": '---\nmetadata:\n  generatedBy: "1.14.3"\n---\n' },
  }
  const view = await mount(fs, {
    get busy() { return busy() },
    kv: { last: VERSION },
    configure(api) {
      const read = api.client.file.read
      api.client.file.read = (input) => input.path === "openspec/config.yaml" && configReads++ === 0
        ? firstConfig.promise
        : read(input)
      api.client.session.prompt = () => {
        sends++
        return new Promise<void>((resolve) => { finish = resolve })
      }
      api.ui.toast.show = (toast) => { toasts.push(toast.message) }
    },
  })
  try {
    await view.click("Settings")
    await view.click("Update")
    await view.click("Update")
    await view.click("Update All")
    expect(sends).toBe(1)
    expect(toasts).toHaveLength(2)
    expect(toasts.every((message) => message.includes("Wait until"))).toBe(true)
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
    setBusy(true)
    await view.settle()
    fs.files["openspec/config.yaml"] = "schema: spec-driven\nplugin:\n  update-in-progress:\n    old: 2.0.1\n    new: 2.9.9\n"
    finish()
    await view.settle()
    setBusy(false)
    await view.settle()
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
    firstConfig.resolve(new TextEncoder().encode("schema: spec-driven\n"))
    await view.settle()
    expect(view.rows().join(" ")).toContain("Reload OpenCode")
  } finally {
    view.destroy()
    globalThis.fetch = previousFetch
  }
})

test("duplicate Complete Update preserves the accepted turn's version record", async () => {
  const [busy, setBusy] = createSignal(false)
  const kv = { last: "1.0.0" }
  let sends = 0
  let finish!: () => void
  const view = await mount({
    dirs: { ...TOOLED, openspec: dir("specs"), "openspec/specs": [] },
    files: { "openspec/config.yaml": `schema: spec-driven\nplugin:\n  update-in-progress:\n    old: 1.0.0\n    new: ${VERSION}\n` },
  }, {
    get busy() { return busy() },
    kv,
    height: 40,
    configure(api) {
      api.client.session.prompt = () => {
        sends++
        return new Promise<void>((resolve) => { finish = resolve })
      }
    },
  })
  try {
    await view.click("Complete Update")
    await view.click("Complete Update")
    expect(sends).toBe(1)
    expect(kv.last).toBe("1.0.0")
    setBusy(true)
    await view.settle()
    finish()
    await view.settle()
    expect(kv.last).toBe("1.0.0")
    setBusy(false)
    await view.settle()
    expect(kv.last).toBe(VERSION)
  } finally { view.destroy() }
})

test("an offline OpenSpec refresh records the verified version and reloads the catalog in place", async () => {
  const [busy, setBusy] = createSignal(false)
  const fs: Fs = {
    dirs: { openspec: dir("specs"), ".agents/skills": TOOLED[".opencode/skills"] },
    files: { "openspec/config.yaml": "schema: spec-driven\n" },
  }
  let request = ""
  let reloads = 0
  const view = await mount(fs, {
    get busy() { return busy() },
    height: 32,
    configure(api) {
      api.client.session.prompt = async (input) => { request = input.text; setBusy(true) }
      api.client.location = { reload: async () => { reloads++ } } as Context["client"]["location"]
    },
  })
  try {
    await view.click("Settings")
    expect(view.rows().join(" ")).toContain("Not checked")
    await view.click("Refresh OpenSpec")
    expect(request).toContain("`plugin.tooling-version`")
    expect(request).toContain("@fission-ai/openspec@2.2.0")

    fs.files["openspec/config.yaml"] = 'schema: spec-driven\nplugin:\n  tooling-version: "2.2.0"\n'
    setBusy(false)
    await view.settle()
    expect(view.rows().join(" ")).toContain("2.2.0")
    expect(view.rows().join(" ")).not.toContain("Not checked")
    expect(view.rows().join(" ")).not.toContain("Refresh OpenSpec")
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
    expect(reloads).toBe(1)
  } finally { view.destroy() }
})

test("an update without a marker releases its gate and never requests a restart", async () => {
  const [busy, setBusy] = createSignal(false)
  let sends = 0
  const previousFetch = globalThis.fetch
  globalThis.fetch = (async (url) => new Response(JSON.stringify({ version: String(url).endsWith("opencode-v2-openspec-plugin/latest") ? "2.9.9" : "2.2.0" }))) as typeof fetch
  const view = await mount({ dirs: {}, files: {} }, {
    get busy() { return busy() },
    kv: { last: VERSION },
    configure(api) {
      api.client.session.prompt = async () => {
        sends++
        if (sends === 1) throw new Error("offline")
        setBusy(true)
      }
    },
  })
  try {
    await view.click("Settings")
    await view.click("Update")
    expect(sends).toBe(1)
    // An unrelated agent turn must not complete the failed update.
    setBusy(true)
    await view.settle()
    setBusy(false)
    await view.settle()
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
    await view.click("Update")
    expect(sends).toBe(2)
    setBusy(false)
    await view.settle()
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
  } finally {
    view.destroy()
    globalThis.fetch = previousFetch
  }
})

test("an acknowledged refresh ignores a stale ready poll and recovers on a fresh skills read", async () => {
  const [busy, setBusy] = createSignal(false)
  const fs: Fs = {
    dirs: { openspec: dir("specs"), ".agents/skills": TOOLED[".opencode/skills"] },
    files: { "openspec/config.yaml": "schema: spec-driven\n" },
  }
  let phase: "ready" | "stale" | "missing" | "offline" = "ready"
  const stale = Promise.withResolvers<void>()
  let reloads = 0
  const schedule = spyOn(globalThis, "setInterval")
  const poll = () => {
    const tick = schedule.mock.calls.findLast(([, ms]) => ms === (busy() ? 3000 : 15000))?.[0]
    if (typeof tick !== "function") throw new Error("Missing sidebar poll")
    tick()
  }
  const view = await mount(fs, {
    get busy() { return busy() },
    height: 38,
    configure(api) {
      api.client.session.prompt = async () => { setBusy(true) }
      api.client.location = { reload: async () => { reloads++ } } as Context["client"]["location"]
      api.client.command.list = async () => ({ location: api.location!, data: [] })
      api.client.skill.list = async () => {
        if (phase === "stale") await stale.promise
        else if (phase === "offline") throw new Error("unreachable")
        else if (phase === "missing") return { location: api.location!, data: [] }
        return { location: api.location!, data: TOOLED[".opencode/skills"] } as unknown as Awaited<ReturnType<Context["client"]["skill"]["list"]>>
      }
    },
  })
  const text = () => view.rows().join(" ").replace(/\s+/g, " ")
  try {
    await view.click("Settings")
    await view.click("Refresh OpenSpec")
    phase = "stale"
    poll()
    await view.settle()
    phase = "offline"
    setBusy(false)
    await view.settle()
    expect(reloads).toBe(1)
    stale.resolve()
    await view.settle()
    expect(text()).toContain("Checking again automatically")
    expect(text()).toContain("Retry commands")
    phase = "missing"
    poll()
    await view.settle()
    expect(text()).toContain("Retry commands")
    phase = "ready"
    poll()
    await view.settle()
    expect(text()).not.toContain("Retry commands")
    expect(reloads).toBe(1)
  } finally {
    stale.resolve()
    view.destroy()
    schedule.mockRestore()
  }
})

test("a failed refresh can be retried from Settings while existing catalog actions remain available", async () => {
  const [busy, setBusy] = createSignal(false)
  const fs: Fs = {
    dirs: { openspec: dir("specs"), ".agents/skills": TOOLED[".opencode/skills"] },
    files: { "openspec/config.yaml": "schema: spec-driven\n" },
  }
  let reloads = 0
  const view = await mount(fs, {
    get busy() { return busy() },
    height: 38,
    configure(api) {
      api.client.session.prompt = async () => { setBusy(true) }
      api.client.location = { reload: async () => {
        if (++reloads === 1) throw new Error("temporarily offline")
      } } as Context["client"]["location"]
    },
  })
  try {
    await view.click("Settings")
    await view.click("Refresh OpenSpec")
    fs.files["openspec/config.yaml"] = 'schema: spec-driven\nplugin:\n  tooling-version: "2.2.0"\n'
    setBusy(false)
    await view.settle()
    expect(reloads).toBe(1)
    await view.click("Check Versions")
    expect(view.rows().join(" ")).toContain("Could not reload")
    expect(view.rows().join(" ")).toContain("Retry commands")
    expect(view.rows().join(" ")).toContain("2.2.0")
    expect(view.rows().join(" ")).not.toContain("Refresh OpenSpec")

    await view.click("← back")
    expect(view.rows().join(" ")).toContain("Retry commands")
    expect(view.rows().join(" ")).toContain("Explore")
    await view.click("Settings")
    await view.click("Retry commands")
    expect(reloads).toBe(2)
    expect(view.rows().join(" ")).not.toContain("Retry commands")
    expect(view.rows().join(" ")).not.toContain("Reload OpenCode")
  } finally { view.destroy() }
})

test("Check Versions distinguishes missing workflow files from an unloaded catalog", async () => {
  const fs: Fs = {
    dirs: { openspec: dir("specs"), ".agents/skills": TOOLED[".opencode/skills"] },
    files: { "openspec/config.yaml": 'plugin:\n  tooling-version: "2.4.1"\n' },
  }
  let skills = TOOLED[".opencode/skills"]
  let prompts = 0
  const view = await mount(fs, {
    height: 32,
    configure(api) {
      api.client.command.list = async () => ({ location: { directory: "/project" }, data: [] })
      api.client.skill.list = async () => ({ location: { directory: "/project" }, data: skills.map(({ name }) => ({ name })) }) as Awaited<ReturnType<Context["client"]["skill"]["list"]>>
      api.client.session.prompt = async () => { prompts++ }
    },
  })
  const settings = () => view.rows().join(" ")
  try {
    await view.click("Settings")
    expect(settings()).toContain("2.4.1")
    expect(settings()).not.toContain("Refresh OpenSpec")
    expect(settings()).not.toContain("Retry commands")

    skills = []
    await view.click("Check Versions")
    expect(settings()).toContain("Retry commands")
    expect(settings()).not.toContain("Refresh OpenSpec")

    delete fs.dirs[".agents/skills"]
    await view.click("Check Versions")
    expect(settings()).toContain("Refresh OpenSpec")
    expect(settings()).not.toContain("Retry commands")
    expect(prompts).toBe(0)
  } finally { view.destroy() }
})

test("a delayed A → B → A reply cannot replace the new documents, and retry keeps readable files", async () => {
  const root = "openspec/changes/alpha"
  const pending = Promise.withResolvers<Uint8Array>()
  let reads = 0
  const files: Fs["files"] = {
    [root + "/tasks.md"]: "- [ ] work", "openspec/changes/bravo/tasks.md": "- [ ] work",
    [root + "/proposal.md"]: "## Why\nFresh description",
  }
  const view = await mount({
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("alpha", "bravo"), [root]: file("proposal.md", "design.md") },
    files,
  }, { height: 50, configure(api) {
    const read = api.client.file.read
    api.client.file.read = (input) => input.path === root + "/proposal.md" && ++reads === 1 ? pending.promise : read(input)
  } })
  try {
    expect(reads).toBe(0)
    await view.click("alpha")
    await view.click("← back")
    await view.click("bravo")
    await view.click("← back")
    await view.click("alpha")
    pending.resolve(new TextEncoder().encode("## Why\nOld description"))
    await view.settle()
    expect(view.rows().join(" ")).toContain("Fresh description")
    expect(view.rows().join(" ")).toContain("Cannot read design.md")
    files[root + "/design.md"] = "Recovered text"
    await view.click("Retry reading change")
    await view.click("▶ Design")
    expect(view.rows().join(" ")).toContain("Recovered text")
    expect(view.rows().join(" ")).not.toContain("Cannot read")
  } finally { view.destroy() }
})

test("Review reads deltas on demand and opens only the owning session panel", async () => {
  const root = "openspec/changes/demo"
  const api = stubApi({
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("demo"),
      [root]: dir("specs"), [root + "/specs"]: dir("login"), [root + "/specs/login"]: file("spec.md") },
    files: { [root + "/tasks.md"]: "- [ ] Work", [root + "/specs/login/spec.md"]: "## ADDED Requirements\n### Requirement: Token\nToken SHALL expire." },
  })
  let panel!: SlotClaim<"session.panel">
  let sidebar!: SlotClaim<"sidebar.content">
  let opened = ""
  let released = 0
  Object.assign(api, { app: { version: "2.4.1" } })
  Object.assign(api.ui, { panel: { open(name: string) { opened = name; return true } } })
  api.ui.slot = (claim) => {
    if (claim.append === "session.panel") panel = claim
    if (claim.append === "sidebar.content") sidebar = claim
    return () => { released++ }
  }
  const stop = plugin.setup(api) as () => void
  const view = await testRender(() => sidebar.render({ sessionID: "s1" }), { width: 48, height: 45 })
  const click = async (label: string) => {
    await Bun.sleep(35)
    await view.flush()
    const lines = view.captureCharFrame().split("\n")
    const y = lines.findIndex((line) => line.includes(label))
    expect(y).toBeGreaterThanOrEqual(0)
    await view.mockMouse.click(lines[y].indexOf(label) + 1, y)
  }
  try {
    await click("demo")
    await click("▶ Review")
    await click("Open panel")
    expect(opened).toBe("openspec.workspace")
    for (const sessionID of ["other", "s1"]) {
      const screen = await testRender(() => panel.render({ name: opened, sessionID, width: 60, presentation: "panel",
        focused: true, focus() {}, close() {}, toggleFullscreen() {} }), { width: 60, height: 30 })
      try {
        await screen.flush()
        expect(screen.captureCharFrame().includes("Added Token")).toBe(sessionID === "s1")
      } finally { screen.renderer.destroy() }
    }
  } finally { view.renderer.destroy(); stop() }
  expect(released).toBe(2)
})

test.each(["single", "pick", "card"])("Archive %s sends a named strict check before the workflow", async (mode) => {
  const prompts: string[] = []
  const names = mode === "single" ? ["bravo"] : ["alpha", "bravo"]
  const view = await mount({
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir(...names) },
    files: Object.fromEntries(names.map((name) => ["openspec/changes/" + name + "/tasks.md", "- [x] Done"])),
  }, { height: 54, configure(api) {
    Object.assign(api.client, {
      config: { get: async () => mode === "card" ? [] : [{ type: "document", info: { commands: { "opsx-archive": { template: "My workflow $ARGUMENTS" } } } }] },
      skill: { list: async () => ({ data: [{ name: "openspec-archive-change", id: "archive" }] }) },
    })
    api.client.session.prompt = async (input) => { prompts.push(input.text) }
  } })
  try {
    if (mode === "card") await view.click("bravo")
    await view.click("Archive")
    if (mode === "pick") {
      expect(prompts).toEqual([])
      await view.click("Cancel")
      expect(prompts).toEqual([])
      await view.click("Archive")
      await view.click("bravo")
    }
    expect(prompts).toHaveLength(1)
    const workflow = mode === "card" ? "Follow the openspec-archive-change skill" : "My workflow bravo"
    expect(prompts[0]).toContain("openspec validate bravo --strict --type change")
    expect(prompts[0]).toContain("leave files unchanged")
    expect(prompts[0].indexOf(workflow)).toBeGreaterThan(prompts[0].indexOf("--strict"))
    expect(prompts[0]).not.toContain("alpha")
  } finally { view.destroy() }
})

test("workspace shares the sidebar read, navigates Review both ways and keeps archives read-only", async () => {
  const root = "openspec/changes/demo"
  const history = "openspec/changes/archive"
  const past = history + "/2026-12-24-example"
  const api = stubApi({
    dirs: {
      ...TOOLED, openspec: dir("changes", "specs"), "openspec/changes": dir("demo", "archive"),
      [root]: dir("specs"), [root + "/specs"]: dir("one", "two"),
      [root + "/specs/one"]: file("spec.md"), [root + "/specs/two"]: file("spec.md"),
      "openspec/specs": dir("two"), [history]: dir("2026-12-24-example"), [past]: file("proposal.md", "tasks.md"),
    },
    files: {
      [root + "/tasks.md"]: "- [x] Done",
      [root + "/specs/one/spec.md"]: "## ADDED Requirements\n### Requirement: Token\nToken SHALL expire.",
      [root + "/specs/two/spec.md"]: "## MODIFIED Requirements\n### Requirement: Access\nNew policy",
      "openspec/specs/two/spec.md": "## Purpose\nDescribe access.\n\n## Requirements\n### Requirement: Access\nPrevious policy SHALL apply.\n#### Scenario: Login\n- **WHEN** signed in\n- **THEN** grant access",
      [past + "/proposal.md"]: "## Why\nPast decision", [past + "/tasks.md"]: "- [x] Reviewed\n- [~] Old marker",
    },
  })
  const [accent, setAccent] = createSignal(theme.accent)
  const [action, setAction] = createSignal(theme.interactive)
  Object.defineProperty(api.theme.hue.accent, 200, { get: accent })
  Object.defineProperty(api.theme.hue.interactive, 200, { get: action })
  const reads = spyOn(api.client.file, "list")
  let sidebar!: SlotClaim<"sidebar.content">
  let panel!: SlotClaim<"session.panel">
  let opened = ""
  let selected = ""
  Object.assign(api, { app: { version: "2.5.1" } })
  Object.assign(api.ui, {
    panel: { open(name: string, options: { presentation: string }) { opened = options.presentation; return !!name } },
    dialog: { select: async (options: { current: string }) => { selected = options.current; return "two" } },
  })
  api.ui.slot = claim => {
    if (claim.append === "sidebar.content") sidebar = claim
    if (claim.append === "session.panel") panel = claim
    return () => {}
  }
  const stop = plugin.setup(api) as () => void
  // Keep the same space for actions as a 34-column sidebar with a five-character release version.
  const small = await testRender(() => sidebar.render({ sessionID: "s1" }), { width: 29 + VERSION.length, height: 45 })
  const settle = async (v: typeof small) => { await Bun.sleep(25); await v.flush(); return v.captureCharFrame() }
  const click = async (v: typeof small, label: string) => {
    const lines = (await settle(v)).split("\n")
    const y = lines.findIndex(l => l.includes(label) && (label !== "Review" || l.includes("Tasks")))
    expect(y, label).toBeGreaterThanOrEqual(0)
    await v.mockMouse.click(lines[y].indexOf(label), y)
  }
  try {
    await click(small, "demo")
    await small.mockMouse.moveTo(2, 0)
    const header = (await settle(small)).split("\n")[0]
    expect(header).toContain(`OpenSpec ${VERSION}`)
    expect(header).toContain("⌜⌟ Expand  Settings")
    await click(small, "⌜⌟ Expand")
    expect(opened).toBe("fullscreen")
    const big = await testRender(() => panel.render({ name: "openspec.workspace", sessionID: "s1", width: 128,
      presentation: "fullscreen", focused: true, focus() {}, close() {}, toggleFullscreen() {} }), { width: 128, height: 48 })
    try {
      const initial = await settle(big)
      expect(initial).toContain("All tasks done. Review before archiving.")
      expect(initial).toContain("Settings     ← chat (esc)")
      expect(initial).toContain("⌕ Search OpenSpec")
      expect(initial).toContain("/ Search")
      expect(initial).toContain("  ▼ Completed Changes: 1")
      expect(initial).toContain("  • demo")
      expect(initial).toContain("1/1 tasks done")
      expect(initial).toContain("  ▪ two")
      expect(initial).toContain("1 requirement")
      const lines = initial.split("\n")
      const field = lines.findIndex(line => line.includes("Search OpenSpec"))
      expect(lines[field + 2]).toMatch(/^   Explore +Propose/)
      const column = (label: string) => lines.find(line => line.includes(label))!.indexOf(label)
      expect(column("Archive   Update")).toBe(column("Proposal"))
      expect(column("All tasks done.")).toBe(column("Archive   Update"))
      const checkPalette = () => {
        const spans = big.captureSpans().lines.flatMap(l => l.spans)
        const fg = (label: string) => spans.find(s => s.text.trim() === label)?.fg
        for (const label of ["Settings", "← chat (esc)", "Explore", "Tasks"]) {
          expect(fg(label)?.equals(parseColor(accent())), label).toBe(true)
        }
        for (const label of ["Propose", "Update"]) {
          expect(fg(label)?.equals(parseColor(action())), label).toBe(true)
        }
      }
      checkPalette()
      setAccent("#54d3b4")
      setAction("#f2728d")
      await settle(big)
      checkPalette()
      setAccent(theme.accent)
      setAction(theme.interactive)
      expect(initial).not.toContain("Next file")
      await click(big, "Review")
      const review = await settle(big)
      expect(review).toContain("‹  one ▾  ›")
      expect(review).toContain("Next file")
      await click(big, "›")
      const changed = await settle(big)
      expect(changed).toContain("- Previous policy")
      expect(changed).toContain("+ New policy")
      await click(big, "‹")
      await click(big, "one ▾")
      expect(selected).toBe("one")
      expect(await settle(big)).toContain("two ▾")
      await click(big, "Proposed")
      expect(await settle(big)).not.toContain("Previous policy")
      expect(reads.mock.calls.filter(([a]) => a.path === "openspec")).toHaveLength(1)
      expect(reads.mock.calls.filter(([a]) => a.path === root)).toHaveLength(1)
      expect(reads.mock.calls.filter(([a]) => a.path === history)).toHaveLength(0)
      expect(initial).not.toContain("a Archive")
      await click(big, "▶ Archive")
      await click(big, "2026-12-24-example")
      const archived = await settle(big)
      expect(archived).toContain("Past decision")
      expect(archived).not.toContain("Review before archiving.")
      await click(big, "← overview")
      expect(await settle(big)).toMatch(/Explore +Propose +Archive/)
      await click(big, "Search OpenSpec")
      await big.mockInput.typeText("two")
      const filtered = await settle(big)
      expect(filtered).toContain("Completed Changes: 0")
      expect(filtered).not.toMatch(/Propose +Archive/)
      await click(big, "✕")
      expect(await settle(big)).toMatch(/Explore +Propose +Archive/)
      await click(big, "2026-12-24-example")
      expect(archived).not.toContain("Update   Delete")
      expect(archived).not.toContain("Archive   Update")
      await click(big, "Tasks")
      expect(await settle(big)).toContain("⠋ Old marker")
      await Bun.sleep(120)
      const tasks = await settle(big)
      expect(tasks).toContain("⠋ Old marker")
      expect(tasks).toContain("Reviewed")
      await click(big, "two")
      const spec = await settle(big)
      expect(spec).toContain("two  ·  1 requirement")
      const spans = big.captureSpans().lines.flatMap(line => line.spans)
      const color = (text: string) => spans.find(span => span.text.trim() === text)?.fg
      for (const label of ["two", "Access:", "SHALL", "WHEN", "THEN"]) {
        expect(color(label)?.equals(parseColor(theme.accent)), label).toBe(true)
      }
      expect(color("grant access")?.equals(parseColor(theme.text))).toBe(true)
      const specLines = spec.split("\n")
      expect(specLines.find(line => line.includes("Describe access."))!.indexOf("Describe access.")).toBe(
        specLines.find(line => line.includes("Requirements"))!.indexOf("Requirements"),
      )
      await click(big, "Source")
      expect(await settle(big)).toContain("### Requirement: Access")
      await click(big, "← overview")
      expect(await settle(big)).toContain("Explore")
    } finally { big.renderer.destroy() }
  } finally { small.renderer.destroy(); stop(); reads.mockRestore() }
})

test("workspace edits inline, uses the shared transport and replies only to the live session form", async () => {
  const api = stubApi({
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("example") },
    files: { "openspec/changes/example/tasks.md": "- [x] Done" },
  })
  Object.assign(api, { app: { version: "2.5.1" } })
  Object.assign(api.ui, { panel: { open: () => true } })
  const footerColor = parseColor("#181818")
  Object.assign(api.theme.background, { raised: { base: footerColor, high: parseColor("#242424") } })
  const [forms, setForms] = createSignal<object[]>([])
  const [permission, setPermission] = createSignal(false)
  const [running, setRunning] = createSignal(false)
  const [messages, setMessages] = createSignal<object[]>([])
  const [open, setOpen] = createSignal(true)
  const prompts: string[] = []
  const agents: string[] = []
  const answers: unknown[] = []
  let fail = true
  const dismissed: unknown[] = []
  const sync = { sessionID: "s1", id: "sync", title: "Archive + Sync", fields: [
    { key: "action", type: "string", description: "Sync now?", custom: true, options: [
      { label: "Sync now", value: "sync", description: "Synchronize before archiving" },
      { label: "Archive without syncing", value: "skip", description: "Keep specs unchanged" },
      { label: "Cancel", value: "cancel" },
    ] },
  ] }
  Object.assign(api.client, { config: { get: async () => [{ type: "document", info: { commands: {
    "opsx-explore": { template: "Explore: $ARGUMENTS" }, "opsx-archive": { template: "Archive: $ARGUMENTS" },
  } } }] } })
  Object.assign(api.client.session, {
    prompt: async (input: { text: string }) => { prompts.push(input.text) },
    switchAgent: async (input: { agent: string }) => { agents.push(input.agent) },
  })
  Object.assign(api.data.session, {
    status: () => running() ? "running" : "idle",
    permission: { list: () => permission() ? [{}] : [] },
    message: { list: () => messages() },
    form: {
      list: (id: string) => id === "s1" ? forms() : [],
      cancel: async (input: unknown, location: unknown) => { dismissed.push({ input, location }) },
      reply: async (input: unknown, location: unknown) => {
        if (fail) { fail = false; throw new Error("offline") }
        answers.push({ input, location })
      },
    },
  })
  let panel!: SlotClaim<"session.panel">
  api.ui.slot = claim => {
    if (claim.append === "session.panel") panel = claim
    return () => {}
  }
  const keys = new Map<string, () => unknown>()
  let clearDraft!: () => void
  api.keymap.layer = fn => {
    const layer = fn()
    const clear = layer.commands?.find(cmd => cmd.bind === "ctrl+c")
    if (clear) clearDraft = () => {
      expect(layer.target?.()?.focused).toBe(true)
      clear.run()
    }
    if (layer.priority && !layer.target) for (const cmd of layer.commands ?? []) if (cmd.bind) keys.set(cmd.bind, cmd.run)
  }
  const stop = plugin.setup(api) as () => void
  const [width, setWidth] = createSignal(124)
  const view = await testRender(() => panel.render({ get name() { return open() ? "openspec.workspace" : "" }, sessionID: "s1",
    get width() { return width() }, presentation: "fullscreen", focused: true, focus() {}, close() { setOpen(false) }, toggleFullscreen() {} }),
    { width: 124, height: 36, kittyKeyboard: true })
  const screen = async () => { await Bun.sleep(20); await view.flush(); return view.captureCharFrame() }
  const click = async (label: string) => {
    const lines = (await screen()).split("\n")
    const y = lines.findIndex(line => line.includes(label))
    expect(y, label).toBeGreaterThan(-1)
    await view.mockMouse.click(lines[y].indexOf(label), y)
  }
  const checkFooter = (surface = parseColor("#242424")) => {
    const [padding, divider, hints] = view.captureSpans().lines.slice(-3)
    expect(padding.spans.some(span => span.text.includes("│"))).toBe(true)
    expect(padding.spans.some(span => span.bg.equals(surface) && span.text.trim() === "")).toBe(true)
    expect(divider.spans[0].text).toContain("───")
    expect(divider.spans[0].bg.equals(parseColor(theme.background))).toBe(true)
    expect(hints.spans.length).toBeGreaterThan(0)
    expect(hints.spans.every(span => span.bg.equals(footerColor))).toBe(true)
  }
  const checkAgent = (color: Color) => {
    const spans = view.captureSpans().lines.at(-4)!.spans
    const fg = (text: string) => spans.find(span => span.text.includes(text))?.fg
    expect(fg("│")?.equals(parseColor(color))).toBe(true)
    expect(fg("Plan")?.equals(parseColor(color))).toBe(true)
    expect(fg("model")?.equals(parseColor(theme.text))).toBe(true)
    expect(fg("provider")?.equals(parseColor(theme.textMuted))).toBe(true)
  }
  try {
    const idle = (await screen()).split("\n")
    checkFooter()
    await click("Ask anything…")
    expect(await screen()).toContain("esc Cancel")
    await view.mockInput.typeText("first")
    view.mockInput.pressEnter({ shift: true })
    await view.mockInput.typeText("second")
    expect(await screen()).toContain("second")
    clearDraft()
    clearDraft()
    expect(await screen()).not.toMatch(/first|second/)
    await view.mockInput.typeText("retyped")
    expect(await screen()).toContain("retyped")
    clearDraft()
    await view.mockMouse.click(85, 12)
    expect(await screen()).toContain("Ask anything…")
    await click("Explore")
    const editing = await screen()
    expect(editing).toContain("Plan · model provider")
    expect(editing).not.toMatch(/enter Run|shift\+enter New line|enter Open/)
    expect(editing.trimEnd()).toEndWith("esc Cancel   enter Send")
    checkAgent(theme.accent)
    checkFooter()
    expect(editing.split("\n").findIndex(l => l.includes("/opsx-explore"))).toBe(idle.findIndex(l => l.includes("Ask anything…")))
    await view.mockInput.typeText("login")
    await view.mockMouse.click(85, 12)
    const browsing = await screen()
    expect(browsing).toContain("/opsx-explore login")
    expect(browsing).toContain("/ Search")
    expect(browsing).not.toContain("enter Send")
    checkAgent(theme.borderSubtle)
    checkFooter()
    const row = browsing.split("\n").findIndex(line => line.includes("/opsx-explore"))
    await view.mockMouse.click(82, row - 1)
    expect(await screen()).toContain("enter Send")
    checkAgent(theme.accent)
    await view.mockMouse.click(85, 12)
    expect(await screen()).toContain("/ Search")
    await view.mockMouse.click(82, row + 3)
    expect(await screen()).toContain("enter Send")
    await view.mockMouse.click(85, 12)
    await click("Plan ·")
    expect(await screen()).toContain("enter Send")
    expect(prompts).toHaveLength(0)
    setPermission(true)
    expect(await screen()).toContain("Permission requested")
    setPermission(false)
    expect(await screen()).toContain("/opsx-explore login")
    view.mockInput.pressEnter({ shift: true })
    await view.mockInput.typeText("tokens")
    expect(await screen()).toContain("/opsx-explore login")
    view.mockInput.pressEnter()
    expect(await screen()).toContain("Ask anything…")
    expect(prompts).toEqual(["Explore: login\ntokens"])
    expect(agents).toEqual(["plan"])
    await click("Propose")
    expect(await screen()).toContain("/opsx-propose")
    await click("Search OpenSpec")
    expect(await screen()).not.toContain("New line")
    await click("/opsx-propose")
    await view.mockInput.typeText("draft")
    expect(await screen()).toContain("draft")
    view.mockInput.pressEscape()
    expect(await screen()).toContain("Ask anything…")
    expect(prompts).toHaveLength(1)
    await click("Archive")
    await screen()
    expect(prompts[1]).toContain("openspec validate example --strict --type change")
    setRunning(true)
    setForms([sync])
    const question = await screen()
    expect(question).toContain("Questions")
    expect(question).toContain("Sync now?")
    expect(question).toContain("1. Sync now")
    expect(question).toContain("Synchronize before archiving")
    expect(question).toContain("2. Archive without syncing")
    expect(question).toContain("Keep specs unchanged")
    expect(question).toContain("4. Type your own answer")
    expect(question).toContain("esc dismiss")
    expect(question).not.toContain("provider")
    expect(question.split("\n").findIndex(line => line.includes("Questions"))).toBeGreaterThan(16)
    expect(question).not.toContain("⬝")
    checkFooter(footerColor)
    keys.get("down")!()
    await screen()
    const selected = view.captureSpans().lines.flatMap(line => line.spans).find(s => s.text.includes("Archive without syncing"))
    expect(selected?.fg.equals(parseColor(theme.interactive))).toBe(true)
    await keys.get("return")!()
    expect(await screen()).toContain("Reply failed")
    const oldReply = keys.get("return")!
    await oldReply()
    await oldReply()
    expect(answers).toEqual([{ input: { sessionID: "s1", formID: "sync", answer: { action: "skip" } }, location: api.location }])
    setForms([{ ...sync, id: "next", title: "Continue?", fields: [{ type: "boolean", key: "go" }] }])
    await oldReply()
    await click("No")
    expect(answers).toHaveLength(2)
    expect(answers[1]).toMatchObject({ input: { formID: "next", answer: { go: false } } })
    expect(await screen()).not.toContain("Type your own answer")
    setForms([{ ...sync, id: "custom" }])
    await click("Type your own answer")
    expect(await screen()).toContain("esc back")
    await view.mockInput.typeText("ignore")
    clearDraft()
    expect(await screen()).not.toContain("ignore")
    view.mockInput.pressEscape()
    expect(await screen()).toContain("esc dismiss")
    expect(dismissed).toHaveLength(0)
    expect(answers).toHaveLength(2)
    keys.get("return")!()
    await screen()
    await view.mockInput.typeText("review first")
    view.mockInput.pressEnter()
    await screen()
    expect(answers[2]).toMatchObject({ input: { formID: "custom", answer: { action: "review first" } } })
    setForms([{ ...sync, id: "dismiss", fields: [{ ...sync.fields[0], custom: false }] }])
    expect(await screen()).not.toContain("Type your own answer")
    await keys.get("escape")!()
    await keys.get("escape")!()
    expect(dismissed).toEqual([{ input: { sessionID: "s1", formID: "dismiss" }, location: api.location }])
    expect(answers).toHaveLength(3)
    expect(open()).toBe(true)
    setWidth(64)
    view.resize(64, 19)
    setForms([{ ...sync, id: "long", fields: [{ ...sync.fields[0], description: "Review the selected changes. ".repeat(6) }] }])
    await screen()
    keys.get("up")!()
    expect(await screen()).toContain("4. Type your own answer")
    expect(await screen()).toContain("esc dismiss")
    setWidth(124)
    view.resize(124, 36)
    setForms([{ ...sync, id: "multi", fields: [...sync.fields, ...sync.fields] }])
    expect(await screen()).toContain("Continue in chat")
    setPermission(true)
    expect(await screen()).toContain("Permission requested")
    setForms([])
    setPermission(false)
    expect(await screen()).toContain("⬝")
    setRunning(false)
    setMessages([{ type: "assistant", content: [{ type: "text", text: "Proceed with sync?" }, { type: "reasoning", text: "hidden" }] }])
    expect(await screen()).toContain("Proceed with sync?")
    expect(await screen()).not.toContain("hidden")
    await click("Reply")
    await screen()
    await view.mockInput.typeText("no")
    await click("esc Cancel")
    await click("Reply")
    await screen()
    await view.mockInput.typeText("yes")
    await click("enter Send")
    await screen()
    expect(prompts.at(-1)).toBe("yes")
    expect(agents).toEqual(["plan", "build", "build"])
    await click("Explore")
    await screen()
    setOpen(false)
    await screen()
    setOpen(true)
    await click("Propose")
    expect(await screen()).toContain("/opsx-propose")
    expect(prompts).toHaveLength(3)
  } finally { view.renderer.destroy(); stop() }
})

test("workspace animation matches the chat trail and pauses at both ends", () => {
  const frames = activityFrames("#2266ff")
  const row = (i: number) => frames[i].chunks.map(c => c.text).join("")
  expect(frames).toHaveLength(54)
  expect(row(0)).toBe("■⬝⬝⬝⬝⬝⬝⬝")
  expect(row(7)).toBe("⬝⬝■■■■■■")
  expect(row(14)).toBe("⬝⬝⬝⬝⬝⬝⬝⬝")
  expect(row(17)).toBe("⬝⬝⬝⬝⬝⬝■■")
  expect(row(23)).toBe("■■■■■■⬝⬝")
  expect(row(30)).toBe("⬝⬝⬝⬝⬝⬝⬝⬝")
  expect(row(53)).toBe(row(30))
  expect(frames[7].chunks[2].fg!.a).toBeLessThan(frames[7].chunks[5].fg!.a)
  expect(frames[30].chunks[0].fg!.a).toBeGreaterThan(frames[53].chunks[0].fg!.a)
})

test("workspace status follows the agent and the current context window without polling", async () => {
  const api = stubApi({ dirs: {}, files: {} })
  Object.assign(api, { app: { version: "2.5.1" } })
  Object.assign(api.ui, { panel: { open: () => true } })
  Object.assign(api.ui.model, { current: () => ({ providerID: "local", modelID: "qwen3.8-27b", variant: "Medium" }) })
  const [running, setRunning] = createSignal(false)
  const [limit, setLimit] = createSignal(10000)
  const [width, setWidth] = createSignal(72)
  const [undo, setUndo] = createSignal<string>()
  const measured = { id: "m1", type: "assistant", model: { providerID: "local", id: "test" },
    tokens: { input: 1000, output: 100, reasoning: 50, cache: { read: 300, write: 50 } } }
  const compact = { id: "m2", type: "compaction", status: "completed" }
  const [messages, setMessages] = createSignal<object[]>([measured, { type: "assistant" }])
  Object.assign(api.data.session, {
    get: () => ({ location: api.location, agent: running() ? "plan" : "build",
      model: { id: "test", providerID: "local" }, revert: undo() ? { messageID: undo() } : undefined }),
    status: () => running() ? "running" : "idle",
    message: { list: (id: string) => id === "s1" ? messages() : [] },
  })
  Object.assign(api.data, { location: {
    agent: { list: () => [{ id: "build", color: "#2266ff" }, { id: "plan", color: "#aa33ff" }] },
    provider: { list: () => [{ id: "local", name: "LiteLLM" }] },
    model: { list: () => [
      { providerID: "other", id: "test", limit: { context: 20000 } },
      { providerID: "local", id: "test", limit: { context: limit() } },
    ] },
  } })
  let panel!: SlotClaim<"session.panel">
  api.ui.slot = claim => {
    if (claim.append === "session.panel") panel = claim
    return () => {}
  }
  const stop = plugin.setup(api) as () => void
  const view = await testRender(() => panel.render({ name: "openspec.workspace", sessionID: "s1", get width() { return width() },
    presentation: "fullscreen", focused: true, focus() {}, close() {}, toggleFullscreen() {} }), { width: 72, height: 26 })
  const screen = async () => { await view.flush(); return view.captureCharFrame().split("\n").map(l => l.trimEnd()) }
  try {
    const initial = await screen()
    expect(initial[1]).toContain("───")
    expect(initial[19].trim()).toBe("│")
    expect(initial[20].trim()).toBe("│  Ask anything…")
    expect(initial[21].trim()).toBe("│")
    expect(initial[22].trim()).toMatch(/^│  Build · qwen3.8-27b LiteLLM · Medium +idle · 1.5K \(15%\)$/)
    expect(initial[22].length).toBe(68)
    expect(initial[23].trim()).toBe("│")
    const color = (text: string) => view.captureSpans().lines.flatMap(l => l.spans).find(s => s.text.includes(text))?.fg
    expect(color("Build")?.equals(parseColor(theme.borderSubtle))).toBe(true)
    expect(color("Medium")?.equals(parseColor(theme.textMuted))).toBe(true)
    setRunning(true)
    setLimit(0)
    const busy = await screen()
    expect(busy[22].trim()).toMatch(/^│  Plan · test LiteLLM +[⬝■]{8} · 1.5K$/)
    expect(color("Plan")?.equals(parseColor(theme.borderSubtle))).toBe(true)
    expect(color("■")?.equals(parseColor("#aa33ff"))).toBe(true)
    await Bun.sleep(85)
    expect((await screen())[22]).not.toBe(busy[22])
    setMessages([measured, compact])
    expect((await screen())[22]).toEndWith(" · —")
    setUndo("m2")
    expect((await screen())[22]).toEndWith(" · 1.5K")
    setUndo("missing")
    expect((await screen())[22]).toEndWith(" · —")
    setRunning(false)
    setWidth(44)
    view.resize(44, 26)
    const small = await screen()
    expect(small[20].trim()).toBe("│  Ask anything…")
    expect(small[21].trim()).toBe("│")
    expect(small[22]).toContain("Build ·")
    expect(small[22]).toEndWith("idle · —")
  } finally { view.renderer.destroy(); stop() }
})

test("hidden block still allows a narrow workspace with keyboard navigation and a chat exit", async () => {
  const api = stubApi({
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("login") },
    files: { "openspec/changes/login/tasks.md": "- [ ] Check token\n- [-] Review\n- [~] Implement" },
  }, { kv: { hidden: true } })
  let sidebar!: SlotClaim<"sidebar.content">
  let panel!: SlotClaim<"session.panel">
  const keys = new Map<string, () => unknown>()
  let closed = false
  Object.assign(api, { app: { version: "2.5.1" } })
  Object.assign(api.ui, { panel: { open: () => true } })
  api.keymap.layer = fn => {
    for (const cmd of fn().commands ?? []) if (cmd.bind) keys.set(cmd.bind, cmd.run)
  }
  api.ui.slot = claim => {
    if (claim.append === "sidebar.content") sidebar = claim
    if (claim.append === "session.panel") panel = claim
    return () => {}
  }
  const stop = plugin.setup(api) as () => void
  const hidden = await testRender(() => sidebar.render({ sessionID: "s1" }), { width: 44, height: 25 })
  const view = await testRender(() => panel.render({ name: "openspec.workspace", sessionID: "s1", width: 72,
    presentation: "fullscreen", focused: true, focus() {}, close() { closed = true }, toggleFullscreen() {} }), { width: 72, height: 32 })
  const settle = async () => { await Bun.sleep(30); await view.flush(); return view.captureCharFrame() }
  try {
    await hidden.flush()
    expect(hidden.captureCharFrame()).not.toContain("OpenSpec")
    expect(keys.has("a")).toBe(false)
    expect(await settle()).toContain("Search OpenSpec")
    const clickFooter = async (label: string) => {
      const screenLines = (await settle()).split("\n")
      const y = screenLines.findIndex(line => line.includes(label))
      expect(y).toBeGreaterThan(25)
      await view.mockMouse.click(screenLines[y].indexOf(label), y)
    }
    await clickFooter("/ Search")
    await view.mockInput.typeText("login")
    expect(await settle()).toContain("⌕ login")
    view.mockInput.pressEnter()
    await clickFooter("↓ Next")
    await clickFooter("enter Open")
    const detail = await settle()
    expect(detail).toContain("  Check token")
    expect(detail).toContain("[-] Review")
    expect(detail).toMatch(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] Implement/)
    expect(detail).toContain("Only ✓ tasks count as done.")
    expect(detail).toContain("Browse")
    expect(detail).not.toContain("Search OpenSpec")
    const lines = detail.split("\n")
    expect(lines.find(line => line.includes("Apply"))!.indexOf("Apply")).toBe(
      lines.find(line => line.includes("Proposal"))!.indexOf("Proposal"),
    )
    const row = lines.findIndex(l => l.includes("← overview"))
    expect(row).toBeGreaterThanOrEqual(0)
    await view.mockMouse.click(lines[row].indexOf("overview"), row)
    expect(await settle()).toContain("Propose")
    keys.get("down")!()
    keys.get("return")!()
    expect(await settle()).toContain("  Check token")
    keys.get("escape")!()
    expect(closed).toBe(true)
  } finally { view.renderer.destroy(); hidden.renderer.destroy(); stop() }
})

test("Review refreshes on idle and discards the previous turn's delayed read", async () => {
  const root = "openspec/changes/demo"
  const path = root + "/specs/login/spec.md"
  const fs: Fs = {
    dirs: { ...TOOLED, openspec: dir("changes"), "openspec/changes": dir("demo"),
      [root]: dir("specs"), [root + "/specs"]: dir("login"), [root + "/specs/login"]: file("spec.md") },
    files: { [root + "/tasks.md"]: "- [ ] Work", [path]: "## ADDED Requirements\n### Requirement: Old\nOld policy" },
  }
  const [busy, setBusy] = createSignal(false)
  const delayed = Promise.withResolvers<void>()
  let reads = 0
  const view = await mount(fs, {
    height: 46,
    get busy() { return busy() },
    configure(api) {
      const read = api.client.file.read
      api.client.file.read = async request => {
        const result = await read(request)
        if (request.path === path && ++reads === 2) await delayed.promise
        return result
      }
    },
  })
  const visible = () => view.rows().join("\n")
  try {
    await view.click("demo")
    await view.click("▶ Review")
    expect(visible()).toContain("Added Old")
    setBusy(true)
    await view.settle()
    expect(reads).toBe(1)
    setBusy(false)
    await view.settle()
    expect(reads).toBe(2)
    setBusy(true)
    fs.files[path] = "## ADDED Requirements\n### Requirement: New\nNew policy"
    fs.files[root + "/tasks.md"] = "- [x] Work"
    setBusy(false)
    await view.settle()
    delayed.resolve()
    await view.settle()
    expect(reads).toBe(3)
    expect(visible()).toContain("1/1 tasks")
    expect(visible()).toContain("Added New")
    expect(visible()).not.toContain("Added Old")

    fs.files[path] += "\n## MODIFIED Requirments\n### Requirement: Lost\nUpdated"
    setBusy(true)
    setBusy(false)
    await view.settle()
    expect(visible()).toContain("Incomplete review")
    expect(visible()).toContain("specs/login/spec.md")
    fs.files[path] = fs.files[path].replace("Requirments", "Requirements")
    await view.click("Retry reading change")
    expect(visible()).toContain("Modified Lost")
    expect(visible()).not.toContain("Incomplete review")
  } finally { delayed.resolve(); view.destroy() }
})

test.each(["session", "project"])("Init cannot follow a %s switch during preparation", async mode => {
  const api = stubApi({ dirs: {}, files: {} })
  const [id, setId] = createSignal("s1")
  const [directory, setDirectory] = createSignal("/missing-openspec-test-project")
  api.ui.router.current = () => ({ type: "session", sessionID: id() })
  api.data.session.get = () => ({ location: { directory: directory() } })
  const prompt = spyOn(api.client.session, "prompt")
  const switchAgent = spyOn(api.client.session, "switchAgent")
  let sidebar!: SlotClaim<"sidebar.content">
  Object.assign(api, { app: { version: "2.5.1" } })
  Object.assign(api.ui, { panel: { open: () => true } })
  api.ui.slot = claim => {
    if (claim.append === "sidebar.content") sidebar = claim
    return () => {}
  }
  const stop = plugin.setup(api) as () => void
  const view = await testRender(() => sidebar.render({ get sessionID() { return id() } }), { width: 48, height: 32 })
  const release = Promise.withResolvers<void>()
  const started = Promise.withResolvers<void>()
  try {
    await Bun.sleep(30)
    await view.flush()
    const lines = view.captureCharFrame().split("\n")
    const y = lines.findIndex(line => line.includes("Init"))
    expect(y).toBeGreaterThanOrEqual(0)
    const read = api.client.file.read
    api.client.file.read = async request => {
      started.resolve()
      await release.promise
      return read(request)
    }
    await view.mockMouse.click(lines[y].indexOf("Init") + 1, y)
    await started.promise
    if (mode === "session") setId("s2")
    else setDirectory("/other-openspec-test-project")
    await view.flush()
    release.resolve()
    await Bun.sleep(30)
    await view.flush()
    expect(switchAgent).not.toHaveBeenCalled()
    expect(prompt).not.toHaveBeenCalled()
    expect(view.captureCharFrame()).toContain("Not initialized")
  } finally { release.resolve(); view.renderer.destroy(); stop() }
})
