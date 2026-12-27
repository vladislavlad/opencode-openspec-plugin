## ADDED Requirements

### Requirement: Shared Theme Roles
The plugin SHALL follow live OpenCode theme colors in the sidebar and workspace. Agent colors and diff highlights SHALL respect host configuration.

#### Scenario: Theme change
- **WHEN** the user switches themes with a change open
- **THEN** navigation, active tabs and document section headings use the new accent
- **AND** Propose and Update use the same interactive color
- **AND** progress, warnings, destructive actions and disabled controls use the new success, warning, error and muted colors respectively
