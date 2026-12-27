## Why

An interrupted project read can erase the sidebar, hide tasks or offer initialization for an existing project. Users need to distinguish an absent OpenSpec root from an unavailable one.

## What Changes

Keep the last complete project snapshot visible on read failure. Show a safe warning, suspend actions that rely on the snapshot and retry on demand or on the next poll.

## Non-goals

Changing the polling interval, writing project files, and recovering invalid YAML automatically.

## Capabilities

### Modified Capabilities

- `sidebar-ui` handles failures and recovery during polling.
- `openspec-parsing` distinguishes missing paths from read errors.

## Impact

V2 sidebar, reader, project configuration, render tests, README and migration notes.
