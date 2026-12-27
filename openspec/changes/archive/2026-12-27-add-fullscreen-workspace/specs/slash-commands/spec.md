## ADDED Requirements

### Requirement: Workspace Commands
The V2 plugin SHALL expose /openspec-view and /openspec-sidebar through native commands without agent turns. The first opens the session workspace. The second toggles only the OpenSpec block in durable plugin preferences. The workspace SHALL remain accessible when that block is hidden.

#### Scenario: Hide The Block
- **WHEN** the user toggles the block off and restarts
- **THEN** the block remains hidden until toggled on and other sidebar content is unaffected

#### Scenario: No Session
- **WHEN** the user invokes /openspec-view without a session
- **THEN** the plugin explains that a session is required without creating one
