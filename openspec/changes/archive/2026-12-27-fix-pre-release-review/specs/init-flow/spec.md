## ADDED Requirements

### Requirement: Scoped Setup
Setup SHALL stop before sending a prepared prompt when the session or project changes.

#### Scenario: Session switch during setup
- **WHEN** a different session becomes active during marker preparation
- **THEN** the new session receives no setup turn

### Requirement: Verify completed setup
The setup prompt SHALL require the agent to verify the removal of the setup marker before declaring success.

#### Scenario: Setup marker remains
- **WHEN** the agent has only set in-progress to false
- **THEN** the instructions require removal of the entire init block
