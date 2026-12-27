## Context

The sidebar already has a coalesced `load` and a `loadFresh` that waits out any older request. `busy` represents the active session, including background subagents and their queued reports. The initial mount and Check Versions already request fresh data.

## Decisions

- Drive the polling interval from `busy` and dispose the old timer on each transition. Keep the initial read and version check independent of the timer.
- Reuse `loadFresh` for turn completion and successful direct writes. Keep the setup and update branches responsible for their own post-turn refreshes.
- Retain periodic reads for changes made outside the active session. OpenCode's file listings provide paths and types, so they cannot establish that file contents are unchanged.

## Trade-offs

An external edit in an idle session may take up to fifteen seconds to appear. A manual Check Versions refresh still reads the current state immediately.

The Load Error scenario incorporates the later preserve-sidebar-on-read-errors
fix. Reconcile that change last to retain its detailed recovery scenarios.
