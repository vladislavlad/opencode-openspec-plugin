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

#### Scenario: First Read Fails
- **WHEN** no successful snapshot exists and the first read fails
- **THEN** the sidebar shows a read warning with Retry reading and does not suggest setup

#### Scenario: Read Recovers
- **WHEN** a poll, Retry reading or Check Versions successfully reads the project again
- **THEN** the sidebar clears the read warning and displays current project state without an agent turn

#### Scenario: Configuration Or Workflow Check Fails
- **WHEN** a configuration file read fails for a reason other than absence, or a failed workflow check leaves initialization uncertain
- **THEN** the sidebar withholds the incomplete snapshot and identifies the failed check without exposing server error details

#### Scenario: Missing Project Confirmed
- **WHEN** a successful retry establishes that there is no OpenSpec root
- **THEN** the sidebar can offer Init again
