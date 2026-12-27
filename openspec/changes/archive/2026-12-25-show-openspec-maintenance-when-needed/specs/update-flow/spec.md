## ADDED Requirements

### Requirement: Settings Offers Maintenance When Needed

Settings SHALL offer Check Versions for a read-only check of project tooling and registry versions. Settings SHALL offer component updates only for newer versions, and Refresh OpenSpec only when an existing project's tooling needs verification or repair. Both plugin lines SHALL use the verified project tooling version recorded after successful setup or refresh, with legacy version stamps as a fallback.

#### Scenario: Healthy Tooling With A Known Version
- **WHEN** the plugin and verified tooling are current and the project has working OpenSpec tooling
- **THEN** Check Versions is the only maintenance action displayed

#### Scenario: One Or Both Components Have Updates
- **WHEN** the registry has newer versions of the plugin or OpenSpec tooling
- **THEN** Settings offers Update for each affected component and Update All only when both can be updated

#### Scenario: Existing Project Needs Tooling Verification Or Repair
- **WHEN** an existing OpenSpec project has an unknown tooling version or is missing its workflow tooling, and no tooling update supersedes the refresh
- **THEN** Settings offers Refresh OpenSpec even if the registry is unavailable

#### Scenario: V2 Has Workflow Files That OpenCode Has Not Loaded
- **WHEN** project tooling is present but not registered in OpenCode V2
- **THEN** Settings offers Retry commands for the catalog instead of asking the user to refresh the files

#### Scenario: Manual Version Check Finds A Different Project State
- **WHEN** the user clicks Check Versions after the project tooling changes
- **THEN** Settings rereads the local state and updates the available actions without starting an agent turn
