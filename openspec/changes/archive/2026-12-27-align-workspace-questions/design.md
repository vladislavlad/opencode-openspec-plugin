# Design

## Context

The workspace composer already reserves one surface below the document for the session: an idle preview with agent status (`WorkspaceStatus`), an inline command editor, and a fallback for permissions. See proposal.md for the motivation. The host exposes pending session questions through `api.data.session.form.list(sessionID, location)`; each form carries fields with options, and `session.form.reply` / `session.form.cancel` resolve it. No new dependencies or configuration are involved.

## Goals / Non-Goals

**Goals:**

- Answer supported questions in the workspace without leaving it, in a layout that reads like chat (numbered options, descriptions under labels).
- Make the agent's activity state honest: no spinner while the session is blocked on an answer.
- Offer custom text and dismissal where the form allows them, with a retryable failure path.

**Non-Goals:**

- Rendering permissions, multi-field, external or otherwise complex forms — those keep the existing "Continue in chat" fallback.
- Touching task progress, Review or the archive workflow.

## Decisions

- **Eligibility filter in one place.** `choices()` in `workspace-composer.tsx` is the single gate for what becomes an inline question: one field, not external, not hidden, no conditional visibility; `boolean` maps to Yes/No, `string` maps to its options when there are five or fewer, plus a "Type your own answer" row when the field is `custom`. Anything else (and any pending permission, which wins) falls back to the chat surface. Alternative — render every form in the workspace — would duplicate the host's form renderer for every field type, for forms the workspace cannot fully drive.

- **The question replaces the composer surface.** The `WorkspaceComposer` switch matches the pending question first (keyed by form ID) and only then the draft, the waiting fallback and the idle preview. While a question is up, `WorkspaceStatus` — the only surface with the animated activity dots — is not rendered, so activity visibly pauses until the request clears; `compose` is also blocked while `waiting()`. Alternative — keep the status line dimmed under the question — was rejected: it spends a row and still suggests progress while the agent is blocked.

- **Exactly-once reply with a retryable error.** `respond(value?)` calls `session.form.reply({ sessionID, formID, answer: { [key]: value } }, location)` or `session.form.cancel(target, location)`, taking the location from the form itself with the session's as fallback. A `sending` guard plus an identity check (mounted question's form ID and session ID must still match) makes a reply attempt exactly-once per option press; a failed call releases the guard and shows "Reply failed. Try again or open chat." instead of locking the list. A scope change or a replaced form unmounts the question through the keyed match, so a stale answer cannot land in a new scope.

- **Custom answer as a pseudo-option with an inline input.** The custom row is a choice without a `value`; selecting it opens an `input` beneath the option and focuses it from a `queueMicrotask`, so the opening click settles before focus moves inside the scrollbox. Enter submits trimmed nonempty text, Escape leaves editing without submitting, and a keymap layer scoped to the input gives Ctrl+C its editor meaning (clear the field only). The main chat draft is never touched — the workspace composer never writes to the host composer.

- **Dismissal is Escape on the active list.** A question-level keymap layer (panel focused, not searching, not editing or sending) binds up/down with wrap, return to select, and escape to `respond()` with no value, which cancels the form without leaving the workspace. While the question is active the header drops the "(esc)" hint from "← chat (esc)" so Escape never has two meanings at once.

- **Sizing.** The option list sits in a scrollbox capped at the terminal height minus 13 rows (workspace header, footer and question controls); a non-shrinking child reports its natural size so short questions fit their content and long ones scroll, with the selected row kept in view on keyboard and mouse navigation.

## Risks / Trade-offs

- [Host adds form field types the filter doesn't recognize] → the filter is closed by construction: unknown shapes fall back to "Continue in chat", degrading to the previous behavior instead of breaking.
- [A reply races a scope change or a replaced form] → the form ID + session ID identity check against the mounted question plus keyed remounting drops the stale attempt.
- [Older hosts without the session form API] → `form()` reads through an optional chain and yields nothing; the workspace shows the idle surface, and the plugin already withholds the workflow UI on hosts below the supported version.
- [Descriptions make the list taller than the pane] → accepted: the capped scrollbox trades completeness for keeping the question, footer and controls on screen.

## Migration Plan

User-facing behavior, so it is covered by the pending `2.0.4` entry in `src/lib/migrations.ts` release notes ("Questions replace the spinner with numbered choices and descriptions…"); no agent instructions are needed and there is no persisted state. Rollback is a plain revert of the component changes.
