## ADDED Requirements

### Requirement: Workspace Overview Access
The workspace SHALL provide a return to overview from every detail and remind users to review completed changes before archiving.

#### Scenario: Sidebar hidden
- **WHEN** the user returns to overview from a document
- **THEN** Explore and Propose are reachable in the same workspace

#### Scenario: Completed change
- **WHEN** all tasks are checked in a live change
- **THEN** the review reminder appears with Archive

#### Scenario: Filtered overview
- **WHEN** the user filters the workspace
- **THEN** only matching completed changes are eligible for the overview Archive action

#### Scenario: Browse archived changes
- **WHEN** the user expands Archive in the navigation pane
- **THEN** the workspace displays read-only history without starting the Archive workflow
- **AND** the workspace reserves no footer button or hotkey for history

### Requirement: Specification Accents
The workspace SHALL use the theme accent for specification names, requirement headings and OpenSpec keywords in prose and scenario steps.

#### Scenario: Read a scenario
- **WHEN** an expanded requirement includes WHEN and THEN steps
- **THEN** the keywords use the same accent as SHALL and the surrounding text retains its normal color
