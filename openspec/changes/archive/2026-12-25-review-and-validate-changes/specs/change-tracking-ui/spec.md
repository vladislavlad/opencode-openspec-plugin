## MODIFIED Requirements

### Requirement: Change Action Buttons
The system SHALL display a set of action buttons below the progress bar depending on Change status: Apply, Update, Delete for active; Archive and Update for completed. Apply and Update open editable native command dialogs; Archive sends immediately. All action buttons SHALL be disabled when the agent is busy — state controlled via `gate` prop.

#### Scenario: Active Change Actions
- **WHEN** an active (incomplete) Change detail card is open
- **THEN** "Apply", "Update" and "Delete" buttons are displayed

#### Scenario: Apply Button Pressed
- **WHEN** the user presses "Apply"
- **THEN** the command `/opsx-apply <Change name>` opens in an editable native dialog; Enter runs it and Escape cancels

#### Scenario: Update Button Pressed
- **WHEN** the user presses "Update"
- **THEN** the command `/opsx-update <Change name>` opens in an editable native dialog; Enter runs it and Escape cancels

#### Scenario: Delete Button Pressed
- **WHEN** the user presses "Delete"
- **THEN** a delete confirmation dialog appears instead of action buttons

#### Scenario: Buttons Locked During Busy
- **WHEN** the agent is performing an operation (busy=true)
- **THEN** all action buttons Apply, Update and Delete are displayed in disabled state with muted color (`textMuted`)

#### Scenario: Completed Change Actions
- **WHEN** a completed Change detail card is open
- **THEN** "Archive" and "Update" buttons are displayed (without "Apply" and "Delete")

#### Scenario: Archive Button Pressed
- **WHEN** the user presses "Archive"
- **THEN** the archive turn requests strict validation of this change before any sync or archive

### Requirement: Proposal, Design and Tasks Sections in Change Card
The card SHALL offer collapsible Proposal, optional Design, Review and Tasks sections in order. Only Tasks starts expanded. Reopening resets section state.

#### Scenario: Section Order and Initial State
- **WHEN** the user opens a Change detail card
- **THEN** Proposal, optional Design, Review and Tasks appear in order, with only Tasks expanded

#### Scenario: Expanding Section
- **WHEN** the user clicks on a collapsed section header
- **THEN** its content is displayed, and other sections' state remains unchanged

#### Scenario: Returning to Card
- **WHEN** the user leaves the card and opens it again
- **THEN** only Tasks is expanded again

### Requirement: Missing Change Artifacts
The "Design" section SHALL NOT be displayed when there's no `design.md`. The "Proposal" section SHALL remain in place and when `proposal.md` is absent SHALL display a muted message.

#### Scenario: Change Without design.md
- **WHEN** the Change directory has no `design.md` file
- **THEN** the card shows Proposal, Review and Tasks and omits Design

#### Scenario: Change Without proposal.md
- **WHEN** the Change directory has no `proposal.md` file
- **THEN** the "Proposal" section is displayed, and its expanded content is a muted message about missing file

#### Scenario: Artifacts Still Being Read
- **WHEN** the card is open but artifact reading is not complete
- **THEN** "Proposal" and "Tasks" sections are already in place, "Proposal" content is empty, and no missing-file message is shown

## ADDED Requirements

### Requirement: Review Proposed Requirements
Review SHALL group changes by full capability path and show added, modified, removed and renamed counts and expandable details. It SHALL ignore fenced examples and keep both sides of renames. A failed read or malformed delta SHALL never look like an empty plan.

#### Scenario: Inspect Changes
- **WHEN** two areas have the same capability name
- **THEN** each path has its own entries and the reviewer can inspect the proposed text

#### Scenario: Incomplete Review
- **WHEN** a listed delta fails to load or parse
- **THEN** the path and a retry action are visible alongside any readable results

#### Scenario: No Deltas
- **WHEN** the change has no delta files
- **THEN** Review explicitly says there are no spec changes

#### Scenario: Session Panel
- **WHEN** the reviewer opens the full review on a supported V2 host
- **THEN** the panel shows only the current session and project review and the inline view remains usable if opening fails
