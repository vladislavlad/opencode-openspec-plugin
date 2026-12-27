## Purpose
This capability handles plugin registration in OpenCode system, sidebar widget injection via TUI slots, and file system access: change deletion and managing the `plugin:` block in config.yaml — reading and writing in one place, with fallback to agent when files are inaccessible.

## Requirements

### Requirement: Plugin Module Export
The system SHALL default-export a V2 Plugin.define definition with id "openspec-tui" and setup(context), using @opencode/plugin/tui.

#### Scenario: Standard Export
- **WHEN** OpenCode V2 imports the package's ./tui export
- **THEN** it receives the stable ID and callable setup function

### Requirement: Command Registration
The system SHALL register its own commands during V2 setup; the host SHALL own command-layer cleanup.

#### Scenario: Plugin Initialization
- **WHEN** setup runs
- **THEN** registerCommands returns baseline availability for the sidebar

### Requirement: File System Write Only When Files Are Accessible
The system SHALL resolve the current session's V2 location, falling back to the context/default location without a session. Local writes SHALL check directory accessibility and return failure for agent fallback when unavailable.

#### Scenario: Working Directory Accessible
- **WHEN** the resolved directory exists locally
- **THEN** localRoot returns that directory

#### Scenario: Working Directory Inaccessible
- **WHEN** the resolved directory is unavailable locally
- **THEN** localRoot returns null and callers use the existing agent fallback

#### Scenario: Write Error Not Thrown
- **WHEN** a local operation fails
- **THEN** it returns null or false without propagating the filesystem exception

### Requirement: Change Deletion Via File System
The system SHALL recursively delete Change folder `openspec/changes/{name}`, treating path absence as success.

#### Scenario: Successful Deletion
- **WHEN** function `deleteChange` is called with accessible working directory
- **THEN** folder is deleted recursively, and its absence is not considered an error

#### Scenario: Change Row Disappears On Its Own
- **WHEN** Change folder is deleted
- **THEN** next poll stops seeing the Change, and row disappears from list without separate sidebar update

### Requirement: Deletion Fallback To Agent
The system SHALL pass deletion request to agent via `sendPrompt` if working directory is inaccessible or deletion didn't execute.

#### Scenario: Files Inaccessible
- **WHEN** working directory is undefined or doesn't exist on this machine
- **THEN** function `sendPrompt` is called with `api` and string `"delete openspec change {name}"`

#### Scenario: Deletion Failed
- **WHEN** folder deletion ended with error (no permissions, file in use)
- **THEN** function `sendPrompt` is called with `api` and string `"delete openspec change {name}"` — error is not swallowed silently

### Requirement: Reading Plugin Block From config.yaml
The system SHALL read `openspec/config.yaml` and return both service markers in one read: incomplete-setup indicator `plugin.init.in-progress` with completed stages list `plugin.init.done`, and update flag `plugin.update-in-progress` with versions `old`/`new`.

#### Scenario: Both Markers In One Read
- **WHEN** sidebar polls state
- **THEN** config.yaml is read once, not separately for each marker — polling repeats every few seconds

#### Scenario: Update Flag Present
- **WHEN** `plugin.update-in-progress` exists in config.yaml with at least one of fields `old`/`new`
- **THEN** version range is returned, missing field gives empty string

#### Scenario: Update Flag Absent
- **WHEN** block `plugin.update-in-progress` doesn't exist
- **THEN** `null` is returned

#### Scenario: Markers Coexist
- **WHEN** both `init` and `update-in-progress` are present in `plugin:` block
- **THEN** both are returned, neither overwrites the other

#### Scenario: Marker Set Before Installation
- **WHEN** config.yaml contains `plugin.init.in-progress` with value true and empty `done` list
- **THEN** incomplete-setup indicator is returned with empty completed stages list

#### Scenario: Stages Checkpointed
- **WHEN** stages are listed in `plugin.init.done`
- **THEN** they are returned in file order

#### Scenario: Marker Removed
- **WHEN** config.yaml has no `plugin.init` block
- **THEN** incomplete-setup indicator equals false, completed stages list is empty

#### Scenario: Unknown Stage Values
- **WHEN** `plugin.init.done` contains values outside set `tooling`, `config`, `specs` or isn't a list
- **THEN** unknown values are dropped, and non-list gives empty list

#### Scenario: Configuration Inaccessible Or Corrupted
- **WHEN** config.yaml is absent or doesn't parse as YAML
- **THEN** indicator equals false, list is empty, error not thrown

### Requirement: Sidebar Writes Only Init Marker
From service block `plugin:` the sidebar SHALL write only `plugin.init.in-progress`. Stage checkpoints `plugin.init.done` and flag `plugin.update-in-progress` remain with agent — only it knows whether a stage actually completed. When writing marker, system SHALL create directory and file if they don't exist (with `schema: spec-driven`), preserve all other content (`context`, `rules`, comments, `update-in-progress`), and remove empty `plugin:` block on marker removal.

#### Scenario: File Or Directory Doesn't Exist Yet
- **WHEN** marker is set but `openspec/config.yaml` is absent
- **THEN** directory and file are created, file receives `schema: spec-driven` along with marker

#### Scenario: Remaining Content Survives Edit
- **WHEN** marker is set or removed in file with `context`, `rules`, comments and flag `plugin.update-in-progress`
- **THEN** all this is preserved unchanged — only block `plugin.init` is edited

### Requirement: Refusal To Write To Corrupted config.yaml
Editing config.yaml SHALL go through YAML parsing and reverse serialization, not text assembly. If file doesn't parse, system SHALL refuse to write.

#### Scenario: Corrupted YAML
- **WHEN** config.yaml doesn't parse
- **THEN** write is not performed, file remains byte-for-byte unchanged, work handed to agent

#### Scenario: Edit Goes Through Document, Not Text
- **WHEN** a field needs changing in config.yaml
- **THEN** file is read, parsed, needed node edited and serialized back — remaining content and comments are preserved by parser itself

### Requirement: Deletion Requires An Idle Session
The deletion helper SHALL require an idle-check callback from its caller. It SHALL check before resolving the local project directory, after that asynchronous lookup, and before filling a fallback prompt. A rejected check SHALL leave files and prompt unchanged and notify through the caller's existing busy feedback.

#### Scenario: Busy At Invocation
- **WHEN** deletion is requested while the session is busy or retrying
- **THEN** no filesystem deletion or fallback prompt occurs

#### Scenario: Busy During Directory Lookup
- **WHEN** deletion starts idle but the idle check fails after resolving the local project directory
- **THEN** the change folder remains and no fallback prompt is inserted

#### Scenario: Idle Local Deletion
- **WHEN** the session remains idle and the change directory is local
- **THEN** deletion removes the directory and does not send a fallback prompt

#### Scenario: Idle Remote Fallback
- **WHEN** the session remains idle and the local directory is unavailable
- **THEN** the existing deletion request is inserted into the prompt

### Requirement: V2 Scoped File Reads
The plugin SHALL pass the session location to V2 project file, command catalog and configuration reads and decode file.read bytes as UTF-8. Project command templates SHALL retain the project read scope; external configuration sources SHALL use their server configuration directory. Template reads SHALL NOT use the TUI machine's filesystem.

#### Scenario: Two Session Locations
- **WHEN** a sidebar displays a session in another project
- **THEN** reads use that session's directory, not the startup default

### Requirement: V2 Sidebar Slot Registration
The system SHALL register sidebar.content and a session.panel workspace on supported hosts and release both on cleanup. The slots SHALL share one model per session and project location. Hiding the plugin block SHALL keep the workspace command available.

#### Scenario: Calling setup
- **WHEN** the plugin loads
- **THEN** sidebar.content is registered with a renderer receiving sessionID

#### Scenario: Slot Returns Sidebar Component
- **WHEN** the visible slot renders
- **THEN** the shared sidebar model receives the V2 context, slot sessionID and baseline availability

#### Scenario: Session Or Location Changes
- **WHEN** the session or its directory changes
- **THEN** the new scope starts without previous selections and the old scope stops polling

#### Scenario: Panel API unavailable
- **WHEN** a compatible host does not expose native session panels
- **THEN** the sidebar remains available without Expand or workspace commands

### Requirement: Local V2 Package Entry
The repository SHALL provide a physical tui.js entrypoint forwarding to the built plugin; published packages SHALL expose ./tui. The installation guide SHALL retain a separate V1 guide and distinguish global V2 CLI configuration from V1 configuration.

#### Scenario: Local Development Load
- **WHEN** the user builds the repository and adds its directory to global cli.json plugins
- **THEN** the V2 host resolves tui.js and loads the same built plugin as the published ./tui export

#### Scenario: V1 Installation Reference
- **WHEN** a user needs the previous major
- **THEN** README links to docs/v1.md with the separate 1.x package on its own `latest` channel, V1 compatibility and usage instructions

### Requirement: OpenCode 2 runtime compatibility
The V2 entrypoint SHALL support OpenCode 2.x starting at 2.4.1. It SHALL show a compatibility notice and skip command and slot registration outside this range.

#### Scenario: An unsupported host loads the package
- **WHEN** the running OpenCode version is earlier than 2.4.1 or outside major version 2
- **THEN** the plugin shows the minimum host version and registers no workflow UI

### Requirement: Resume an update after migrating from V1
The V2 plugin SHALL recognize an existing V1 update flag as a pending migration into the running V2 plugin.

#### Scenario: The host changes before a V1 update finishes
- **WHEN** V2 reads an update flag whose target belongs to the older plugin line
- **THEN** Complete Update uses the running V2 version as the migration destination

### Requirement: Host-provided runtime dependencies
The published TUI package SHALL let OpenCode provide its SDK and renderer at runtime.

#### Scenario: OpenCode installs the plugin in a clean profile
- **WHEN** a compatible OpenCode host installs the npm package for the first time
- **THEN** the package installs and loads using the host runtime

### Requirement: Effective OpenSpec Project Configuration

The sidebar and its project prompts SHALL use `openspec/config.yaml` when present and `openspec/config.yml` otherwise. New configuration SHALL use `openspec/config.yaml` when neither exists.

#### Scenario: Project Uses The Short Extension
- **WHEN** only `openspec/config.yml` exists
- **THEN** the sidebar recognizes the OpenSpec root and reads and edits the same configuration as the CLI

#### Scenario: Preferred Configuration Is Unreadable
- **WHEN** `openspec/config.yaml` exists but cannot be read
- **THEN** the sidebar declines the local edit and leaves both files intact

#### Scenario: Both Configuration Files Exist
- **WHEN** the project has both `openspec/config.yaml` and `openspec/config.yml`
- **THEN** the sidebar and its prompts select `openspec/config.yaml`

#### Scenario: Configuration Contains Comments Only
- **WHEN** the selected configuration contains comments and no YAML fields
- **THEN** setting the initialization marker keeps those comments in the file

### Requirement: Native Local Project Paths

The plugin SHALL join OpenSpec paths with the local filesystem's path rules when reading, writing or removing project files. An inaccessible location SHALL retain the existing agent fallback.

#### Scenario: Local project path contains spaces or Unicode

- **WHEN** a local project has a path containing spaces or Unicode on Windows, Linux or macOS
- **THEN** the plugin reads and writes its setup marker in the correct OpenSpec configuration file and removes the requested change folder through the local filesystem

#### Scenario: Windows project uses an extended-length path

- **WHEN** the local project is reported with a Windows extended-length path
- **THEN** the plugin preserves the namespace prefix and uses native separators for file writes and deletion
