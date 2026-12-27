## Purpose
Show project tooling and plugin versions and offer the actions that apply to the current project. The update-flow specification defines version checks, refresh and migration behavior.

## Requirements

### Requirement: Settings Screen Opens Over Content
The sidebar and fullscreen workspace SHALL open Settings from the header and preserve the current selection and search.

#### Scenario: Open Settings and return
- **WHEN** a user opens Settings while reviewing a change or specification
- **THEN** Settings replaces the content and the header offers ← back
- **AND** ← back restores the previous view if the selection is still available

### Requirement: Versions Section In Settings
Settings SHALL show the running plugin version and project tooling version. Check Versions SHALL refresh project and registry data without starting an agent turn or changing files.

#### Scenario: Installed versions
- **WHEN** the user opens Settings
- **THEN** the rows read "Plugin version" and "OpenSpec tooling" with their versions on the right
- **AND** tooling without a recorded version or legacy stamp reads "Not checked"

#### Scenario: Manual check after a project change
- **WHEN** the user presses Check Versions after project tooling changes
- **THEN** Settings updates the version and available actions from the new state

### Requirement: Settings Offers Maintenance When Needed
Settings SHALL offer Update only for components with a confirmed newer version. It SHALL distinguish missing or unverified files from a catalog that needs reloading.

#### Scenario: Healthy tooling
- **WHEN** both versions are current, the workflow is available and no restart is pending
- **THEN** Check Versions is the only maintenance action

#### Scenario: Available updates
- **WHEN** one or both components have updates
- **THEN** each affected row shows the available version and Update
- **AND** Update All appears only when both components have updates
- **AND** each action requests only its indicated components

#### Scenario: Tooling needs verification or repair
- **WHEN** an existing project has unknown or missing tooling and no tooling update or catalog retry takes precedence
- **THEN** Settings offers Refresh OpenSpec even if the registry is unavailable

#### Scenario: Catalog needs attention
- **WHEN** project tooling is present but OpenCode has not loaded it
- **THEN** Settings offers Retry commands and hides Refresh OpenSpec

#### Scenario: Plugin restart pending
- **WHEN** the recorded plugin update targets a newer build than the running one
- **THEN** Settings shows "Reload OpenCode to apply updates" and a Reload OpenCode button
- **AND** a tooling-only refresh does not create a restart request

### Requirement: Settings Action Guards
Settings SHALL block version checks, updates and restart during agent work or submission. A failed project read SHALL block writes while allowing a fresh read once idle.

#### Scenario: Agent busy
- **WHEN** a user presses a locked Settings action during a turn
- **THEN** no check, request or exit starts and the user sees "Wait until the agent finishes working"

#### Scenario: Project read failed
- **WHEN** project data could not be read and the agent is idle
- **THEN** Check Versions can retry the read and Update cannot act on stale data
