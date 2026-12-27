## 1. Workspace

- [x] 1.1 Share scoped state and register Expand, fullscreen Review and /openspec-view with keyboard and layout handling.
- [x] 1.2 Implement document tabs, search, source and read-only archive navigation. Preserve workflow gates.
- [x] 1.3 Compare deltas with current specs and cover partial reads and absent baselines.

## 2. Verification

- [x] 2.1 Add regression tests, README and MIGRATIONS. Run strict validation, lint, typecheck, build, tests and an isolated host smoke test.

- [x] 2.2 Fix mouse focus, reuse sidebar sections and rows below the search and actions, and clarify the workspace footer. Update tests, README and the pending MIGRATIONS entry. Verify in OpenCode.
- [x] 2.3 Show agent activity and measured context under the header controls. Verify session updates and narrow layouts. Update README and MIGRATIONS.
- [x] 2.4 Reserve two rows below the divider for agent and model details, activity animation and compact context. Cover transitions and colors in tests and update README and MIGRATIONS.
- [x] 2.5 Match chat animation timing and fading. Keep history in the navigation pane without a footer shortcut. Update tests, README and MIGRATIONS.

## 3. Session interaction
- [x] 3.1 Move activity into a compact bottom panel. Reuse the command editor and transport for inline commands and replies. Show session questions and direct complex interactions to chat.
- [x] 3.2 Test focus, cancellation, submission, form routing and layout. Update README and MIGRATIONS and run the workspace checks.
- [x] 3.3 Restore focus and contextual footer actions on clicks inside and outside the editor. Check muted agent colors, the gap above the divider, draft retention and host keyboard navigation. Update README and MIGRATIONS.
- [x] 3.4 Use the last row above the divider as input padding. Clear only the focused draft with Ctrl+C in both editors, update README and MIGRATIONS, and verify in OpenCode.
- [x] 3.5 Share task markers and custom marker guidance across both views. Test spacing in both views, update README and MIGRATIONS and run the final checks.
- [x] 3.6 Keep pending tasks unmarked, request live progress during Apply and animate active tasks. Verify completion, idle and archived behavior.
- [x] 3.7 Unify theme roles across both views, test live theme changes and update README and MIGRATIONS.
