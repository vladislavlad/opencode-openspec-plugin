## Why
An open review can show old content after a turn. Setup can lose its original context during asynchronous work.

## What Changes
Require the agent to verify the saved setup and refresh results before reporting success. Validate affected main specs after sync.
Keep setup scoped, refresh the open card after a turn and flag malformed delta sections. Restore overview access and review guidance in the workspace.
Use a multiline command dialog with chat-style execution details.
Filter overview archive candidates with the change list. Keep archive browsing in the left pane. Align specification headings and scenario keywords with the sidebar.

## Capabilities
### Modified Capabilities
- update-flow
- prompt-sending
- change-tracking-ui
- init-flow
- fullscreen-workspace

## Impact
Local sidebar, related prompts and regression coverage.

## Non-goals
No new polling, release or archive operation.
