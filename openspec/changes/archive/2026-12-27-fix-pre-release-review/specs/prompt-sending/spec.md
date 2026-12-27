## ADDED Requirements

### Requirement: Validate synced main specs
The Archive prompt SHALL require strict validation of each synced main spec before reporting success.

#### Scenario: Invalid synced purpose
- **WHEN** the change passes its initial check but a synced spec fails strict validation
- **THEN** the agent is instructed to stop and report the failure and whether the change has moved

## MODIFIED Requirements

### Requirement: Editable Command Dialog
OpenSpec SHALL open a native V2 dialog with a prefilled multiline command field, a colored agent indicator and the captured model, provider and variant or default. It SHALL preserve the main draft, submit with the displayed model only after confirmation and leave session settings untouched on cancel.

#### Scenario: Basic Text Append
- **WHEN** sendPrompt is called without immediate submission
- **THEN** the user can edit the command and confirm or cancel

#### Scenario: Compose a command
- **WHEN** the user opens Explore or a write action
- **THEN** Explore shows Plan and other actions show Build below the input
- **AND** Shift+Enter inserts a line, Enter confirms and Escape cancels
