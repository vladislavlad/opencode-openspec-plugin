## Why

The V2 sidebar repeatedly reads every task and spec even while its session is idle. A full summary scan of this repository before this change took 28 file and directory reads, plus separate catalog and configuration requests.

## What Changes

- Poll every three seconds while the agent is active and every fifteen seconds while idle.
- Read fresh state immediately after a turn or a sidebar-managed local edit, retaining the existing manual check and tooling reload paths.

## Non-goals

- Filesystem watchers, changes to catalog recovery, and changes to the OpenCode V1 maintenance line.

## Capabilities

### Modified Capabilities

- `sidebar-ui` covers the polling cadence and immediate refresh triggers.
