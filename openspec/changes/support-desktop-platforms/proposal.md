# Proposal

## Why

The OpenCode 1 sidebar already consumes entry names from the host. Its local write helpers assemble paths with forward slashes, which are unsuitable for extended Windows paths. Automated checks currently run only on Linux.

## What Changes

- Join local paths with the platform's filesystem rules for setup markers and change deletion.
- Cover Windows-shaped V1 file listings and run CI on Linux, macOS and Windows.

## Capabilities

### Modified Capabilities

- `plugin-lifecycle` uses native paths for local setup markers and change deletion.

## Impact

Local file helpers, sidebar regression coverage, CI and V1 release notes.

## Non-goals

V2 package changes, package version bumps and release publication.
