## MODIFIED Requirements

### Requirement: Sources Of Installed Versions

The plugin version SHALL come from the build constant `__PLUGIN_VERSION__` and SHALL equal `dev` for unbuilt source imports. Settings SHALL show the last verified project tooling version from `plugin.tooling-version` in `openspec/config.yaml`, falling back to legacy `generatedBy` stamps when available.

#### Scenario: Plugin Version From Build
- **WHEN** the plugin is bundled by `build.ts`
- **THEN** the version equals the package manifest version

#### Scenario: Dev Checkout
- **WHEN** the plugin is imported without build substitution
- **THEN** the version equals `dev`

#### Scenario: Recorded Version Takes Precedence
- **WHEN** project configuration carries a valid tooling version
- **THEN** Settings displays it and uses it to determine whether an OpenSpec update is available

#### Scenario: CLI Version Found
- **WHEN** a project has no valid recorded tooling version and its generated skill carries `generatedBy`
- **THEN** Settings displays the legacy stamp

#### Scenario: CLI Version Not Determined
- **WHEN** neither a recorded version nor a legacy stamp is available
- **THEN** Settings shows "Not checked" and offers Refresh OpenSpec even when npm is unreachable

## ADDED Requirements

### Requirement: Verified Tooling After Setup Or Refresh
The system SHALL record the verified tooling version only after successful setup or refresh. A CLI-only refresh SHALL reload the native catalog without a plugin restart.

#### Scenario: CLI Setup or Refresh Verifies Tooling
- **WHEN** the agent successfully completes OpenSpec initialization or refresh, including a refresh with zero changes
- **THEN** it records the version returned by `openspec --version` under `plugin.tooling-version` and preserves the rest of the project configuration

#### Scenario: Failed CLI Setup or Refresh
- **WHEN** the CLI cannot verify the tooling or the update fails
- **THEN** the prompt instructs the agent to preserve the previous recorded version

#### Scenario: CLI Update Only
- **WHEN** the CLI-only refresh turn ends
- **THEN** the prompt leaves `cli.json` and the migration flag untouched, and the sidebar reloads the native catalog and reads the tooling version without asking for a restart

#### Scenario: Prompt Completion
- **WHEN** the requested update includes the plugin
- **THEN** the restart prompt remains available to load the new build
