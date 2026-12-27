## MODIFIED Requirements

### Requirement: Openspec Data Polling

The V2 sidebar SHALL poll the OpenSpec directory and OpenCode command registry. Polls SHALL run every three seconds while the session is busy and every fifteen seconds while it is idle. The sidebar SHALL reload immediately when opening a project, after a session turn completes, and after a successful sidebar-managed local edit.

#### Scenario: Periodic Polling
- **WHEN** the sidebar is active and a working directory is set
- **THEN** it polls at the interval for the current session state and releases the previous timer when the interval changes or the sidebar closes

#### Scenario: Directory Change
- **WHEN** the active project changes
- **THEN** the sidebar immediately reads the new project

#### Scenario: Checking Commands Availability
- **WHEN** the catalog check runs
- **THEN** a matching workflow skill set or legacy `opsx-propose` command marks the catalog ready, and an inconclusive result preserves the last known availability

#### Scenario: Load Error
- **WHEN** the sidebar's data reload fails
- **THEN** the sidebar keeps the last complete snapshot if available, warns the user, withholds Init and disables actions based on stale data

#### Scenario: Session Turn Finishes Between Polls
- **WHEN** an agent turn finishes and any in-flight read could predate the update
- **THEN** the sidebar reads fresh state after that read settles

#### Scenario: Local Edit Finishes Between Polls
- **WHEN** the sidebar clears an initialization marker or removes a change directly
- **THEN** the sidebar rereads the result without waiting for a timer

### Requirement: Reading Open Change Artifacts

Sidebar SHALL read `proposal.md` and `design.md` of a Change once — when it's opened — and SHALL NOT include this reading in periodic poll. Sidebar SHALL first get the Change directory file list and only read existing files. Read error SHALL be treated as artifact absence and SHALL NOT reset summary. Read content SHALL be passed to `ChangeDetail` via prop.

#### Scenario: Opening Change
- **WHEN** user selects a Change from list
- **THEN** Change directory is read once, and its artifacts are passed to `ChangeDetail`

#### Scenario: Poll Doesn't Grow Expensive
- **WHEN** a periodic poll reads the sidebar summary at either cadence
- **THEN** `proposal.md` and `design.md` are omitted from the poll

#### Scenario: Changing Selected Change
- **WHEN** user returns to list and opens a different Change
- **THEN** previously read artifacts reset, new ones re-read

#### Scenario: Artifact Unavailable
- **WHEN** artifact file read ends with error
- **THEN** artifact is considered absent, summary preserved, initialization state unchanged
