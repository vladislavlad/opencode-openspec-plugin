## ADDED Requirements

### Requirement: Archive Validation
Both sidebar entry points SHALL target a single safe change name. The agent prompt SHALL require a successful `openspec validate <name> --strict` before sync or archive and require stopping on failure, unavailable CLI or changed inputs. The plugin SHALL never run the shell itself.

#### Scenario: Failed Validation
- **WHEN** strict validation cannot complete successfully
- **THEN** the prompt instructs the agent to explain the blocker and leave files untouched

#### Scenario: Template Or Skill
- **WHEN** the archive action uses a configured template or workflow skill
- **THEN** the validation instruction precedes the workflow and names the selected change
