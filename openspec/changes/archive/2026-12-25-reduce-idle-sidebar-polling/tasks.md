## 1. Refresh cadence

- [x] 1.1 Use the session's busy state to schedule one polling timer. Keep immediate refreshes after turns and direct sidebar edits. Verify busy and idle cadence, timer cleanup, and refreshed task progress in render tests. Add the user-visible change to the next migration notes.

## 2. Verification

- [x] 2.1 Compare the number of scheduled summary scans per idle minute, run lint, typecheck, build and the full test suite, and validate the OpenSpec change with strict validation.
