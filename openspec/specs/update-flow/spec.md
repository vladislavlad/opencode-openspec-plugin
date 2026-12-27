## Purpose
Resolve installed and available versions, refresh project tooling and complete plugin upgrades. The settings-view specification defines which actions appear in the UI.

## Requirements

### Requirement: Sources Of Installed Versions

The plugin version SHALL come from the build constant `__PLUGIN_VERSION__` and SHALL equal `dev` for unbuilt source imports. Settings SHALL show the last verified project tooling version from `plugin.tooling-version` in the effective project configuration, falling back to legacy `generatedBy` stamps when available.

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
- **THEN** Settings shows "Not checked" and no tooling update is inferred from the registry alone

### Requirement: Version Comparison By major.minor.patch
Version comparison SHALL consider only three numeric components and SHALL treat missing or non-numeric components as zeros. Pre-release suffixes and build metadata are not considered — comparison task is exactly one: decide whether an update exists.

#### Scenario: Update Exists
- **WHEN** `0.4.0` and `0.3.9` are compared
- **THEN** first is recognized strictly greater

#### Scenario: Missing Components
- **WHEN** `1.2` and `1.2.0` are compared
- **THEN** they are recognized equal — neither is strictly greater than other

#### Scenario: Non-numeric Version
- **WHEN** one of versions doesn't parse as numbers (e.g., `dev`)
- **THEN** its components are treated as zeros

### Requirement: Update Check Against npm
System SHALL request `latest` from npm registry for plugin and CLI. Requests SHALL execute in parallel, abort on 3-second timeout and yield `null` on any error, so slow or unavailable registry doesn't block sidebar. Results SHALL retain each package’s latest version or a missing result independently. Check SHALL execute once per working directory and by Check Versions button, but not on poll.

#### Scenario: Registry Responded
- **WHEN** request to `registry.npmjs.org` returned `latest` with `version` field
- **THEN** this version is compared with installed one, and if superior, update offer is formed

#### Scenario: Registry Unavailable
- **WHEN** request ended with error, non-ok response or exceeded 3 seconds
- **THEN** result equals `null`, exception doesn't propagate out, sidebar continues working

#### Scenario: Reachability Indicator
- **WHEN** at least one of two requests returned a version
- **THEN** the successful result remains usable. Check Versions warns when both lookups fail and confirms current versions only with both results and verified project tooling

#### Scenario: CLI Update Without Known Current Version
- **WHEN** CLI version on disk is not determined
- **THEN** CLI update isn't offered — nothing to compare against

#### Scenario: Check Doesn't Run On Poll
- **WHEN** the sidebar polls during a turn or while idle
- **THEN** registry requests don't execute

### Requirement: Remembering Last Launched Plugin Version
The plugin SHALL persist the last launched version in V2 storage.store("version-history") under last. Writes SHALL be awaited and failures SHALL not falsely advance local history. Existing config update flags retain priority; an absent V2 record SHALL NOT invent a V1 source version.

#### Scenario: Reading Saved Version
- **WHEN** the durable store contains a nonempty version string
- **THEN** it is returned

#### Scenario: No Entry Yet
- **WHEN** the V2 store has no last version
- **THEN** history is null and no previous version is fabricated

#### Scenario: Value Is Corrupted
- **WHEN** last is not a nonempty string
- **THEN** it is treated as absent

#### Scenario: Fixing Current Version
- **WHEN** a version write succeeds
- **THEN** last becomes the build constant

#### Scenario: Storage Write Failed
- **WHEN** persistence rejects
- **THEN** the failure is handled and the UI does not claim the version was recorded

### Requirement: Detecting Version Change Between Launches
System SHALL compute pending migration range from saved version: range returns only when saved version is strictly below loaded one.

#### Scenario: Plugin Updated Bypassing Button
- **WHEN** saved version is `0.3.0`, and loaded is `0.4.0`
- **THEN** range `{ old: "0.3.0", new: "0.4.0" }` returns

#### Scenario: First Launch Of Build With This Mechanism
- **WHEN** saved version doesn't exist
- **THEN** `null` returns — where user came from is unknown, and showing release notes retroactively isn't possible

#### Scenario: Version Didn't Change
- **WHEN** saved version matches loaded one
- **THEN** `null` returns

#### Scenario: Rollback To Earlier Version
- **WHEN** saved version is above loaded one
- **THEN** `null` returns — migrations apply only forward

### Requirement: Migration Display Decision Unifies Both Sources In One Place
System SHALL compute post-update banner decision with one function, independent of reactive layer, and SHALL receive "are there migration entries in range" check as parameter, not import. Decision takes flag from config.yaml, saved version and loaded version, and returns one of three: show migration (with indicator whether to clear flag), ask for restart, or show nothing (with indicator whether to fix version).

#### Scenario: Flag Takes Priority Over Saved Version
- **WHEN** both flag and saved version drift exist
- **THEN** range from flag is used — it alone knows exact version departed from

#### Scenario: During Unfinished Update Version Isn't Fixed
- **WHEN** flag is present, regardless of whether its new version matches loaded one
- **THEN** decision doesn't ask to fix version — otherwise range would be lost before migration completion

#### Scenario: Fixing Version When Nothing To Show
- **WHEN** no flag and nothing to show banner for, but saved version differs from loaded one
- **THEN** decision asks to fix loaded version, so check stays silent until next change

### Requirement: Migrations Table Is Maintained By Release Versions
Migration entries SHALL be stored by key — release version that introduces them, and each SHALL carry two parts: steps for agent (`instructions`, empty when nothing to do) and release notes for paraphrasing to user. Range selection SHALL take half-open interval `(old, new]` — version departed from isn't replayed, version arrived at is applied — and SHALL return entries from old to new.

#### Scenario: Range Across Several Releases
- **WHEN** user left from `0.1.0` and arrived at `0.3.0`, with entries for `0.1.0`, `0.2.0` and `0.3.0`
- **THEN** entries `0.2.0` and `0.3.0` return in exactly this order

#### Scenario: No Entries In Range
- **WHEN** no entry falls within range
- **THEN** "is there anything to show" check answers negatively, and banner from this source doesn't appear

### Requirement: Update Completion Prompt
The prompt SHALL open with the version range and restart context, then delimit each later stage with --- on both sides. Silently execute versioned migration instructions when present and clear only a flag that supplied the range, preserving other config. Only the final ## Release Notes stage SHALL reach the user, with a request to summarize versioned bullet lists.

#### Scenario: Steps Exist In Range
- **WHEN** at least one entry in range has non-empty `instructions`
- **THEN** prompt contains migration stage with imperative heading, steps by versions and separators `---` before and after block

#### Scenario: No Steps, Only Release Notes
- **WHEN** all entries in range have empty `instructions`
- **THEN** migration stage is skipped entirely, prompt proceeds to next stage

#### Scenario: Range From Flag
- **WHEN** range obtained from `plugin.update-in-progress`
- **THEN** prompt contains separate stage with instruction to delete block `plugin.update-in-progress`, preserving rest of config.yaml content, separated by `---`

#### Scenario: Agent Doesn't Paraphrase Actions
- **WHEN** agent receives prompt with separated stages and separators
- **THEN** agent executes migration and flag removal silently, and passes user only summary from release notes

#### Scenario: Release Notes Have Section Heading
- **WHEN** release notes stage is assembled
- **THEN** it starts with `## Release Notes` heading before any version blocks

#### Scenario: Release Notes Items Are Bullet List
- **WHEN** a migration entry has multiple release note items
- **THEN** each item renders as a separate bullet list line (`- Item text`) instead of being joined into a paragraph

### Requirement: Update Availability Warning Banner In Sidebar
The overview SHALL show an update banner above the action row when either package has an available update and the banner has not been dismissed.

#### Scenario: Show Banner With Updates Available
- **WHEN** `pluginUpdate` or `cliUpdate` are not `null` and banner not dismissed
- **THEN** line with `textMuted` text about available updates, Dismiss button (`warning`) and Settings button (`accent`) displays

#### Scenario: Hide Banner On Dismiss
- **WHEN** user presses Dismiss
- **THEN** the banner remains hidden across project polls until a fresh version check

#### Scenario: Pressing Settings In Banner
- **WHEN** user presses Settings in banner
- **THEN** Settings screen opens, banner remains hidden

#### Scenario: Banner Not Shown Without Updates
- **WHEN** neither package has a confirmed update
- **THEN** banner doesn't display, action row visible immediately

### Requirement: V2 Post-update Banner In Sidebar
The overview SHALL offer Complete Update for a pending migration through the running build. A recorded target that has not loaded SHALL instead offer Reopen OpenCode. The project update flag takes precedence over stored version history.

#### Scenario: Show Banner After Reload
- **WHEN** plugin loads, `updateFlag` contains `{ old, new }` and `flag.new === VERSION`
- **THEN** banner with text about need to complete update and Complete Update button (`accent`) displays

#### Scenario: New Version Didn't Pick Up
- **WHEN** `updateFlag` contains `{ old, new }`, and the running plugin version is below the target
- **THEN** message "Reopen opencode to finish updating..." shows with Reopen OpenCode button (`error`), which closes opencode; migrations don't run

#### Scenario: Update Passed Bypassing Update Button
- **WHEN** no flag in config.yaml, saved version in V2 `version-history.last` storage is below loaded one, and for range there's at least one `MIGRATIONS` entry
- **THEN** same banner displays with Complete Update button for range from saved version to loaded one

#### Scenario: Nothing To Show In Range
- **WHEN** saved version is below loaded one, but no `MIGRATIONS` entries in range
- **THEN** banner doesn't show, and version is recorded in V2 `version-history.last` storage only after a successful write

#### Scenario: Nothing To Show From Start
- **WHEN** saved version doesn't exist, or matches loaded one, or is above it
- **THEN** banner doesn't show, and version is recorded in V2 `version-history.last` storage only after a successful write

#### Scenario: Both Sources Indicate Update
- **WHEN** both flag `plugin.update-in-progress` and version drift in V2 `version-history.last` storage exist
- **THEN** range from flag is used, banner shows once

#### Scenario: Pressing Complete Update
- **WHEN** user presses Complete Update while agent idle
- **THEN** plugin forms prompt from migration instructions for pending range and sends to agent directly; buttons lock until agent turn completes

#### Scenario: Prompt For Range From Storage Doesn't Clear Flag
- **WHEN** pending range obtained from V2 `version-history.last` storage, not from flag
- **THEN** prompt doesn't contain requirement to delete `plugin.update-in-progress` from config.yaml — nothing to clear

#### Scenario: Complete Update Locked During Agent Work
- **WHEN** agent is busy and user presses Complete Update
- **THEN** prompt isn't sent, toast "Wait until the agent finishes working" shows

#### Scenario: Successful Migration Completion
- **WHEN** agent completed turn after Complete Update
- **THEN** sidebar awaits recording `VERSION` in V2 `version-history.last` storage, and the banner from this source disappears only after a successful write

#### Scenario: Flag Cleared By Agent
- **WHEN** agent completed turn after Complete Update and cleared `plugin.update-in-progress` from config.yaml
- **THEN** `updateFlag` becomes `null`, banner hides

### Requirement: Pending Submission Ownership
Update and Complete Update SHALL reserve the sidebar action gate before asynchronous preparation or submission begins. A repeated or competing action SHALL leave the accepted operation's completion flags intact. Submission failure SHALL release the gate and clear only that operation's flags so the user can retry. Request submission SHALL NOT be treated as an agent busy-to-idle completion.

#### Scenario: Repeated Update Before Running
- **WHEN** Update is pressed again while its first request is pending and the session is still idle
- **THEN** only one request is sent and the user sees wait feedback. A restart depends on the recorded plugin update after the turn finishes

#### Scenario: Repeated Migration Completion
- **WHEN** Complete Update is pressed again while its first request is pending
- **THEN** only one migration request is sent and its completion still records the running plugin version

#### Scenario: Failed Submission Can Be Retried
- **WHEN** an update request fails before the agent starts
- **THEN** no reload or version-completion effect runs and the user can submit the action again

### Requirement: V2 Update Prompt
The system SHALL limit updates to requested components. The agent SHALL edit the plugin specifier in the effective global `cli.json` for plugin upgrades and use the active CLI installation and `openspec update` for tooling refreshes.

#### Scenario: Finding cli.json
- **WHEN** prompt updates plugin
- **THEN** it instructs to find the global `cli.json`, honoring OPENCODE_CONFIG_DIR and XDG_CONFIG_HOME, and stop if OPENCODE_CLI_CONFIG_CONTENT overrides the plugin entry

#### Scenario: Plugin Array Entry Can Be String Or Object
- **WHEN** prompt describes editing entry
- **THEN** it covers both entry forms — string and object `{ package: specifier, options: { …options } }` — and instructs to edit only the specifier or package field, preserving options

#### Scenario: Dev Checkout Not Updated
- **WHEN** entry in `cli.json` points to local file system path
- **THEN** prompt instructs to skip plugin update and inform user about it

#### Scenario: Update Flag Written Along With Edit
- **WHEN** prompt updates plugin
- **THEN** it instructs to write block `plugin.update-in-progress` with fields `old` and `new` into the selected project configuration, preserving other fields and comments and setting `schema: spec-driven` only when creating the file

#### Scenario: CLI Update Only
- **WHEN** only CLI is outdated
- **THEN** prompt contains no steps about `cli.json` and doesn't write flag — plugin migrations don't run

#### Scenario: Prompt Completion
- **WHEN** the agent changes the plugin specifier
- **THEN** the prompt asks the user to reopen OpenCode to load the new plugin

### Requirement: Compatible plugin update channel
The sidebar SHALL offer only newer plugin releases in its supported major from its own npm package and designated channel.

#### Scenario: Both OpenCode lines are available
- **WHEN** the V2 sidebar checks for a plugin update
- **THEN** it reads the dedicated V2 package's `latest` tag

#### Scenario: The configured channel points to another major
- **WHEN** the registry returns a plugin version outside the supported major
- **THEN** the sidebar omits the plugin update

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

### Requirement: Refresh Preserves Skills Scope

Refresh OpenSpec SHALL instruct the agent to inspect the CLI's planned changes and failures before applying the refresh. The update SHALL preserve the existing skills scope and customized files.

#### Scenario: An Existing Project Can Switch To Global Skills
- **WHEN** the installed CLI offers to move project skills into a global installation
- **THEN** the refresh keeps the skills in the project

#### Scenario: Refresh Could Overwrite Customizations
- **WHEN** the refresh cannot preserve customized files or the preview reports an unresolved failure
- **THEN** the agent reports the issue and keeps the previous verified version

### Requirement: Native Catalog Reload Recovery

The sidebar SHALL offer a retry in Settings and in the main view when a native catalog reload fails and the agent is idle. Existing catalog entries SHALL remain available for sidebar actions if they were already available.

#### Scenario: Reload Fails With Existing Skills
- **WHEN** OpenCode fails to reload after a CLI-only refresh and the previous workflow catalog is still available
- **THEN** Settings offers a retry and the main view keeps its OpenSpec actions

#### Scenario: Reload Retry Succeeds
- **WHEN** a retry successfully reloads the native catalog with the expected tooling
- **THEN** the retry banner clears and no restart is requested

### Requirement: Restart Based On Recorded Plugin Update

Settings SHALL offer a restart when the project records a pending plugin update whose target has not loaded. When the build loaded is at or above the target, the sidebar SHALL offer completion through the loaded version.

#### Scenario: Agent Does Not Update The Plugin
- **WHEN** the update turn ends without recording a plugin update
- **THEN** Settings shows no newly pending restart

#### Scenario: Later Build Supersedes The Target
- **WHEN** a newer plugin build loads beyond the recorded target
- **THEN** the sidebar offers completion from the recorded old version through the build that loaded

### Requirement: Catalog Verification Recovers After A Reload

After a successful native reload prompted by Refresh OpenSpec, the sidebar SHALL continue checking the active project's native catalog when the initial read cannot confirm availability. It SHALL clear the retry warning automatically once a fresh read confirms the expected commands or workflow skills. A confirmed native reload failure SHALL remain retryable.

#### Scenario: Catalog Becomes Available After The First Read
- **WHEN** the first catalog read after a successful native reload fails or reports missing tooling and a subsequent read confirms the expected tooling
- **THEN** the sidebar clears the retry warning without requiring a click or restart

#### Scenario: Expected Tooling Remains Unavailable
- **WHEN** the project is readable, workflow files are present and fresh catalog reads still cannot confirm the expected tooling
- **THEN** the idle sidebar continues to offer Retry commands

#### Scenario: Native Reload Fails With Existing Tooling
- **WHEN** OpenCode confirms that a reload failed and the previous workflow catalog is still available
- **THEN** the sidebar retains Retry commands and keeps the existing actions available

#### Scenario: Old Results Arrive After Reload
- **WHEN** a catalog read started before the latest reload was acknowledged
- **THEN** its result cannot verify the new catalog or clear the warning

### Requirement: Refresh Uses The Active CLI And Effective Plan

The refresh prompt SHALL use the active CLI's installation metadata and the native update plan. It SHALL keep an active CLI at or above the target even when generated skills have no version stamp. It SHALL preserve skill scope, avoid forced writes and record the verified version only after a successful refresh.

#### Scenario: Multiple Installations
- **WHEN** the active CLI reports a known global package manager
- **THEN** the agent uses that manager only if an upgrade is needed and verifies the active version

#### Scenario: Optional Global Switch
- **WHEN** project skills are installed and the preview offers a possible switch to global skills
- **THEN** the agent keeps project scope and skips investigation of the unused global templates

#### Scenario: Unsafe Or Ambiguous Update
- **WHEN** the plan risks a customization, has unresolved failures or would remove files for another integration without approval
- **THEN** the agent reports the affected paths before writing and leaves the recorded version unchanged until resolved

#### Scenario: No Project Work Pending
- **WHEN** the effective plan is empty and the expected workflow skills are present
- **THEN** the agent verifies the active version and records it without reinstalling the CLI or tools

#### Scenario: Routine Refresh
- **WHEN** the agent can determine the installation and plan from the CLI
- **THEN** the prompt asks for locally filtered output and a short result without reading implementation code, fetching old versions or comparing templates

### Requirement: Verify refresh before reporting success
The Refresh prompt SHALL identify expected workflow skills and require checking the saved version.

#### Scenario: CLI already current
- **WHEN** a project workflow skill is missing or the saved version is absent
- **THEN** the prompt requires verification of the project files and saved version even when no CLI upgrade is needed
