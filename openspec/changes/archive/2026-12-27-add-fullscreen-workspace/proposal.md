## Why

Review, tasks and requirements compete for a narrow sidebar. Users lose their place when comparing a proposal with an existing requirement.

## What Changes

- Open a fullscreen OpenSpec workspace from the sidebar, Review, the command palette or /openspec-view. Keep the sidebar available for quick actions.
- Share project state, selection, search, polling and submission gates. Adapt navigation to narrow terminals.
- Show agent activity and the last measured context for the current session in a compact panel below the document. Edit commands and answer simple session questions in place.
- Show change documents, tasks, proposed requirements and line differences. Browse spec sources and past changes without agent turns.

## Capabilities

### New Capabilities
- fullscreen-workspace: session navigation, inspection, comparison and archive browsing.

### Modified Capabilities
- change-tracking-ui: align unmarked pending tasks, live progress and checkmarks across both views.
- prompt-sending: ask Apply to mark work in progress in the selected task file.
- ui-primitives: use live theme roles for navigation, workflow actions and status.
- sidebar-ui: expose Expand and accent Settings.
- slash-commands: open the workspace with /openspec-view and save visibility with /openspec-sidebar.
- plugin-lifecycle: share session state between slots and dispose unused views.

## Non-goals

No V1 backport, release, direct editing, second poll or historical reconstruction of an archived baseline.

## Impact

V2 session slots, sidebar state ownership, document views, tests, release notes and usage guide.
