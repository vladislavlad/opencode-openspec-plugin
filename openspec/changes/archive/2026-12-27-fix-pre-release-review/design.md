## Context
The sidebar owns the turn lifecycle and reads documents on selection.

## Decisions
Keep verification in the existing agent turn. Name the required workflows and check the saved version without reading skill bodies.
Invalidate just the open card at the idle transition. Ignore superseded reads. Check the original session and project before dispatch. Reuse the existing back action and completion reminder.

## Risks
A changed selection can race delayed reads. Test this with controlled responses.
