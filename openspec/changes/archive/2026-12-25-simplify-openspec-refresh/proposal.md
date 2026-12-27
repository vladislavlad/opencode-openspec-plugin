## Why

A refresh spent most of its turn inferring how the CLI was installed and comparing unrelated templates. The CLI already reports installation metadata and distinguishes project operations from conditional global writes.

## What Changes

Use native CLI metadata, inspect only the effective update plan and report actual results concisely. Protect customizations and distinguish changes to other integrations.

## Non-goals

No shell access from the plugin, new updater, host lifecycle changes or automatic switch of skill scope.

## Capabilities

### Modified Capabilities

- `update-flow` guides the CLI refresh for V1 and V2.

## Impact

Agent instructions, prompt regression tests, README and migration notes.
