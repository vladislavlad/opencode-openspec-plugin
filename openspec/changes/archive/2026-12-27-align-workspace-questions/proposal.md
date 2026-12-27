# Proposal

## Why

A moving activity indicator suggests that the agent can make progress while it waits for an answer. The workspace also hides explanations for unselected answers.

## What Changes

Show the question and its numbered answers in the same layout as chat. Pause the agent display until the request clears. Support dismissal and custom answers when available.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `fullscreen-workspace` shows pending session questions in place of the composer.

## Impact

The workspace uses the OpenCode session form API. No additional dependencies or configuration are required.

## Non-goals

Keep permissions and complex forms in chat. Leave task progress and the archive workflow unchanged.
