## Purpose
Registering OpenSpec's own slash commands in OpenCode palette — `/opsx-config` and `/opsx-baseline` — with prompt template binding, argument passing and registration error handling. Prompt contents belong to `project-config` and `spec-derivation`; temporary registration of recorded `openspec init` commands belongs to `init-flow`.

## Requirements

### Requirement: Registering /opsx-baseline Command
System SHALL register slash command `/opsx-baseline` through a V2 keymap layer with palette enabled, slash arguments enabled, ID `openspec.baseline`, group `OpenSpec` and prompt `SPEC_BASELINE_PROMPT`. Command description SHALL match what the prompt actually does: it doesn't perform configuration, but requires it beforehand.

#### Scenario: Successful Baseline Registration
- **WHEN** function `registerCommands` is called with valid API
- **THEN** command `/opsx-baseline` is available in palette with title "OpenSpec: Baseline specs from code" and description "Derive or refresh openspec/specs from the existing implementation (needs a configured project)"

### Requirement: Registering /opsx-config Command
System SHALL register slash command `/opsx-config` through a V2 keymap layer with palette enabled, slash arguments enabled, ID `openspec.config`, group `OpenSpec` and prompt `CONFIG_PROMPT`.

#### Scenario: Successful Config Registration
- **WHEN** function `registerCommands` is called with valid API
- **THEN** command `/opsx-config` is available in palette with title "OpenSpec: Configure project context" and description "Set stack, spec language and context in openspec/config.yaml"

### Requirement: Clearing Input And Submitting Prompt
Registered commands SHALL submit their bound template with trimmed native V2 string arguments appended as an Arguments section. They SHALL preserve unrelated text in the host composer and reject execution while the current session is running.

#### Scenario: Executing /opsx-config Command
- **WHEN** an idle user selects /opsx-config
- **THEN** CONFIG_PROMPT is submitted once without changing the main draft

#### Scenario: Executing /opsx-baseline Command
- **WHEN** an idle user selects /opsx-baseline
- **THEN** SPEC_BASELINE_PROMPT is submitted once

#### Scenario: Passing Arguments
- **WHEN** a user types an argument after the slash command or dispatches a string argument
- **THEN** the trimmed argument reaches the template

#### Scenario: No Usable Arguments
- **WHEN** a native V2 command receives no argument or a blank string
- **THEN** the agent receives the unmodified template without an Arguments section

#### Scenario: Running Session
- **WHEN** a command is invoked while running
- **THEN** it displays wait feedback and sends nothing

### Requirement: Safe Registration Error Handling
System SHALL catch exceptions during command registration and show error via toast, without interrupting rest of interface.

#### Scenario: Single Command Registration Error
- **WHEN** command registration ends with error
- **THEN** toast displays with `error` variant and message like `openspec: failed to register /<slashName> (<reason>)`, and function returns `false` for this command

### Requirement: Returning Baseline Availability
System SHALL return object `{ baselineAvailable: boolean }`, indicating whether `/opsx-baseline` command registered successfully.

#### Scenario: Baseline Registered
- **WHEN** registration of `/opsx-baseline` completes without errors
- **THEN** `registerCommands` returns `{ baselineAvailable: true }`

#### Scenario: Baseline Not Registered
- **WHEN** registration of `/opsx-baseline` ends with error
- **THEN** `registerCommands` returns `{ baselineAvailable: false }`

### Requirement: Command Busy Guard
Every plugin-registered prompt command SHALL check the current routed session at execution. Busy or retrying sessions SHALL receive the existing wait toast without clearing, appending or submitting prompt text. Home-screen invocation without a session SHALL remain available.

#### Scenario: Busy Or Retrying Session
- **WHEN** a registered command is invoked with the current session busy or retrying
- **THEN** the wait toast appears and the prompt remains unchanged with no submission

#### Scenario: Current Session Changes After Registration
- **WHEN** the user navigates to another session after commands are registered and invokes a command
- **THEN** the guard uses that session's current status

#### Scenario: Idle Or Home Invocation
- **WHEN** the current session is idle or the route is home without a session
- **THEN** the command submits its template and optional arguments once using the current host's input policy

### Requirement: Workspace Commands
The V2 plugin SHALL expose /openspec-view and /openspec-sidebar through native commands without agent turns. The first opens the session workspace. The second toggles only the OpenSpec block in durable plugin preferences. The workspace SHALL remain accessible when that block is hidden.

#### Scenario: Hide The Block
- **WHEN** the user toggles the block off and restarts
- **THEN** the block remains hidden until toggled on and other sidebar content is unaffected

#### Scenario: No Session
- **WHEN** the user invokes /openspec-view without a session
- **THEN** the plugin explains that a session is required without creating one
