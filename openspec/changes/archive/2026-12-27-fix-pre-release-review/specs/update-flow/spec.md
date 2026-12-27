## ADDED Requirements

### Requirement: Verify refresh before reporting success
The Refresh prompt SHALL identify expected workflow skills and require checking the saved version.

#### Scenario: CLI already current
- **WHEN** a project workflow skill is missing or the saved version is absent
- **THEN** the prompt requires verification of the project files and saved version even when no CLI upgrade is needed
