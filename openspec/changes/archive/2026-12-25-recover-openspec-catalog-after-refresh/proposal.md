# Recover the OpenSpec catalog after refresh

## Why

OpenCode 2.5.1 rebuilt its location services after Refresh OpenSpec in Assistman, and the server later listed all required workflow skills. The sidebar still showed Retry commands because it kept the result of its first verification attempt.

## What Changes

- Verify the native catalog again through the existing sidebar poll when the first check after a reload cannot confirm readiness.
- Clear the warning when a fresh read verifies recovery. Keep Retry commands available for a rejected native reload or a catalog that stays unavailable.

## Non-goals

- Changes to CLI installation, project skill scope, and OpenCode server configuration.

## Capabilities

### Modified Capabilities

- `update-flow` covers recovery when native catalog verification lags behind a tooling refresh.

## Impact

The V2 sidebar reload flow, its render coverage, and the migration notes for the next release.
