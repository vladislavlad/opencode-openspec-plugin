## ADDED Requirements

### Requirement: Apply Task Progress
The plugin SHALL ask the agent to show task progress when submitting an Apply command through a template or skill. The plugin SHALL leave task file edits to the agent.

#### Scenario: Apply a change
- **WHEN** the confirmed command is /opsx-apply
- **THEN** the prompt asks the agent to mark the current task `[~]` while working and `[x]` only after verification
- **AND** it asks the agent to restore `[ ]` on a pause or blocker and preserve other tasks and custom markers
