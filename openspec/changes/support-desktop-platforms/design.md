# Design

## Context

The OpenCode 1 listing API provides a separate name field. Local filesystem operations assemble paths explicitly in the plugin.

## Goals / Non-Goals

Verify the sidebar and native local file helpers on Windows, Linux and macOS. Keep publication separate from the CI matrix.

## Decisions

- Use the name supplied by OpenCode 1 and verify it with Windows-style listing paths.
- Use native path joins for the configuration marker and recursive deletion while retaining the current agent fallback.
- Run the existing build and test commands on all three CI platforms.

## Risks / Trade-offs

The sidebar test simulates the OpenCode 1 listing response. Actual Windows terminal setup is a separate acceptance check.
