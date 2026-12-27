## MODIFIED Requirements

### Requirement: Action Row In Overview
Sidebar SHALL show at the top a header line with text "OpenSpec", full-line version hover tooltip, a ⌜⌟ Expand button on supported hosts and a theme-accented Settings button on the right, and an action row with Explore, Propose and Archive buttons. Execution guidance SHALL be shown in the editable command dialog rather than as persistent helper lines below the action row.

#### Scenario: Compact Action Row
- **WHEN** the overview displays its action buttons
- **THEN** it does not also repeat edit/run instructions or Plan/Build policy below them; the command dialog retains its agent/model details

#### Scenario: Explore And Propose
- **WHEN** user presses Explore or Propose
- **THEN** a native editable command dialog opens with `/opsx-explore ` or `/opsx-propose `; Enter runs it and Escape cancels without touching the main draft

#### Scenario: Clear a command
- **WHEN** the command editor has focus and the user presses Ctrl+C
- **THEN** only the command text is cleared, the dialog stays open and the main chat draft is preserved

#### Scenario: Archive Visible With Completed Changes
- **WHEN** number of completed Changes is greater than zero
- **THEN** action row displays Archive button in `success` color

#### Scenario: Launching Archive
- **WHEN** user presses Archive
- **THEN** a single completed change goes straight to the validation turn. With multiple candidates the sidebar asks the user to select one before sending anything

#### Scenario: Version Hover On Header Line
- **WHEN** cursor is over any part of sidebar header line
- **THEN** plugin version (e.g., `0.2.0`, color `textMuted`) displays next to "OpenSpec" text

#### Scenario: Version Hidden On Cursor Leave
- **WHEN** cursor leaves header line
- **THEN** version hides, Settings stays accented

#### Scenario: Settings Button At Rest
- **WHEN** sidebar shows overview or any detail view and cursor is not on header line
- **THEN** right side of header displays Settings button in the theme accent

#### Scenario: Settings Button On Line Hover
- **WHEN** cursor is over header line
- **THEN** Settings button keeps the theme accent

#### Scenario: Update Available — Persistent Accent For Settings Button
- **WHEN** `pluginUpdate` or `cliUpdate` are not `null`
- **THEN** Settings button displays in the theme accent regardless of hover

#### Scenario: Pressing Settings Button
- **WHEN** user presses Settings button
- **THEN** Settings screen opens, overlaying current content
