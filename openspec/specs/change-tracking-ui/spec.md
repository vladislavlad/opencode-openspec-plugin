## Purpose
Change Tracking displays a list of Changes with progress, a detailed Change card with action buttons and Task groups, and a delete confirmation dialog.

## Requirements

### Requirement: Displaying Change Row in List
The system SHALL display each Change row with name, status indicator (`success` for completed, `warning` for active), and a progress bar with completed task counter.

#### Scenario: Active Change in List
- **WHEN** the Change has incomplete Tasks
- **THEN** the row displays a dot in the theme warning color before the name and a progress bar with the task counter enabled

#### Scenario: Completed Change in List
- **WHEN** all Tasks of the Change are completed
- **THEN** the row displays a dot in the theme success color before the name and a fully filled progress bar

### Requirement: Row Highlighting and Selection on Hover
The system SHALL highlight the Change row on cursor hover and handle click to navigate to the detail view.

#### Scenario: Cursor Hover on Row
- **WHEN** the user hovers over a Change row
- **THEN** the row background changes to a muted color, and progress bar text switches to the normal text color

#### Scenario: Click on Row
- **WHEN** the user clicks on a Change row
- **THEN** the selection handler is called with the Change name to open the detail view

### Requirement: Detail Card Header and Back Button
The system SHALL display "Active Change" or "Completed Change" header depending on status, and a back button to return to the list, using the shared DetailHeader primitive so all detail screens have consistent spacing.

#### Scenario: Opening Active Change
- **WHEN** the detail card opens for an incomplete Change
- **THEN** the header shows "Active Change" in the theme warning color, and a clickable "← back" button is displayed on the right

#### Scenario: Opening Completed Change
- **WHEN** the detail card opens for a completed Change
- **THEN** the header shows "Completed Change" in the theme success color

#### Scenario: Spacing Matches Other Detail Screens
- **WHEN** any Change detail card is open
- **THEN** there is exactly one empty line above the header, and no empty lines between the divider below the header and the Change name

### Requirement: Change Action Buttons
The sidebar SHALL offer Apply, Update and Delete on active changes and Archive and Update on completed changes. Apply and Update open editable command dialogs. Archive starts the validation turn directly. All workflow actions SHALL be disabled during agent work.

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

### Requirement: Delete Confirmation Dialog
The system SHALL display an inline confirmation dialog with a warning and Delete/Cancel buttons before deleting a Change. The final Delete button SHALL use the current busy gate; Cancel SHALL remain available.

#### Scenario: Confirming Deletion
- **WHEN** the user presses "Delete" in the confirmation dialog while the session is idle
- **THEN** the delete handler is called by Change name, followed by return to the list

#### Scenario: Cancelling Deletion
- **WHEN** the user presses "Cancel" in the confirmation dialog, including while busy or retrying
- **THEN** the dialog closes and Apply/Update/Delete action buttons are displayed again

#### Scenario: Session Becomes Busy With Confirmation Open
- **WHEN** the session becomes busy or retrying after the confirmation dialog opens and the user presses "Delete"
- **THEN** the wait message is shown, the delete handler is not called, and the confirmation stays open

#### Scenario: Session Returns To Idle
- **WHEN** the session returns to idle with the confirmation still open and the user presses "Delete"
- **THEN** the delete handler is called by Change name, followed by return to the list

### Requirement: Rendering Task Groups
Task groups SHALL render with an optional header at column zero and task rows with aligned task text and completion markers. Rows SHALL retain relative nesting and ordered-list labels. Visual nesting SHALL be capped at three levels to preserve reading space. Wrapped descriptions SHALL align under their text, and a blank description SHALL display "Untitled task".

#### Scenario: Completed Task in Group
- **WHEN** a Task has status done=true
- **THEN** a checkmark "✓" in the theme success color is displayed before the Task text, and the text is shown in muted color

#### Scenario: Incomplete Task in Group
- **WHEN** a Task has status done=false and an empty or whitespace checkbox
- **THEN** the sidebar and workspace leave the marker column blank

#### Scenario: Work in progress
- **WHEN** a live task carries `[~]`, including while the session is idle
- **THEN** its marker animates in the theme warning color and the task still counts as incomplete
- **AND** a completed task replaces the animation with a checkmark

#### Scenario: Historical work
- **WHEN** an archived task carries `[~]`
- **THEN** the spinner is frozen and the raw marker stays hidden

#### Scenario: Group Header
- **WHEN** a group has a title distinct from the enclosing section or occurs after the first group
- **THEN** the header is displayed above Tasks without leading indent and the header is muted when all tasks are complete and accented otherwise

#### Scenario: Sidebar document title
- **WHEN** the first heading in tasks.md is Tasks
- **THEN** the sidebar shows the collapsible Tasks heading once, with no empty group above the first task or subsection
- **AND** tasks directly under that heading and later headings are preserved
- **AND** the fullscreen Tasks tab retains the document heading

#### Scenario: Nested Ordered Tasks
- **WHEN** a completed ordered parent has an unfinished nested task
- **THEN** its original ordered label is shown, the child is indented, and the change remains active with Apply available and Archive absent

#### Scenario: Custom Unfinished Marker
- **WHEN** an unfinished task has another custom marker such as `-`
- **THEN** the row displays that bracketed marker and the task list explains that only checked tasks count as done

#### Scenario: Narrow Sidebar And Empty Description
- **WHEN** a deeply nested task wraps in a narrow sidebar or has no description
- **THEN** indentation is capped at six columns, wrapping stays aligned with its description, and an empty description is visible as "Untitled task"

### Requirement: Task Marker Spacing
The change card SHALL leave one blank cell between each task marker and its label. Continuation lines SHALL begin at the label column.

#### Scenario: Standard Markers
- **WHEN** a task changes from pending to in progress to complete
- **THEN** its label stays two columns after the start of the marker column in both views

#### Scenario: Nested Custom Marker
- **WHEN** a nested task with the marker `[-]` wraps
- **THEN** the marker stays intact and all label lines start four columns after the opening bracket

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

### Requirement: Proposal and Design Sections Content
"Proposal" SHALL display `proposal.md` sections in file order under their own headers; "Design" — the body of `design.md`. Section `## Capabilities` SHALL NOT be displayed. The set of sections SHALL not be hardcoded.

#### Scenario: Expanded Proposal Section
- **WHEN** the user expands the "Proposal" section for a Change whose `proposal.md` contains `## Why` and `## What Changes`
- **THEN** text from both sections is displayed, each under its own header, in file order

#### Scenario: Unknown Proposal Section
- **WHEN** `proposal.md` contains a section with any other name
- **THEN** it is displayed alongside others, under its own header

#### Scenario: Click on Teaser Expands Proposal
- **WHEN** the user clicks on the teaser of a collapsed "Proposal" section
- **THEN** the section expands, as when clicking the header

#### Scenario: `**` Characters Don't Leak Into UI
- **WHEN** artifact text contains inline markup `**text**`
- **THEN** "text" is displayed without `**` characters

#### Scenario: Capabilities Changes List Is Not Duplicated
- **WHEN** `proposal.md` contains section `## Capabilities`
- **THEN** its content is not displayed in the card

#### Scenario: Expanded Design Section
- **WHEN** the user expands "Design"
- **THEN** the full body of `design.md` is displayed, without length truncation

### Requirement: Proposal Teaser in Collapsed Section
Collapsed "Proposal" SHALL display a muted teaser — the beginning of `## Why`, or if absent — the beginning of the first section, truncated to two lines. If there's no text, the teaser is not displayed.

#### Scenario: Teaser Visible Without Expansion
- **WHEN** the Change card is open and "Proposal" section is collapsed
- **THEN** below its header the beginning of `## Why` is shown in `textMuted` color, with indent and ellipsis at truncation point

#### Scenario: Teaser Doesn't Grow With Proposal
- **WHEN** the `## Why` section contains several long paragraphs
- **THEN** only the beginning of the first paragraph appears in the teaser

#### Scenario: Proposal Without Why Section
- **WHEN** `proposal.md` has no `## Why` section
- **THEN** the teaser is taken from the first Proposal section

#### Scenario: Teaser Is Empty When Proposal Is Empty
- **WHEN** `proposal.md` has no sections with text
- **THEN** nothing is shown below the collapsed section header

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

### Requirement: Task Counter in Section Header
The "Tasks" section SHALL show only label without counter. Progress is displayed via ProgressBar with `showNumberOfTasks` below the Change name.

#### Scenario: Tasks Header Without Counter
- **WHEN** a Change card is open with nine Tasks, five of which are completed
- **THEN** the section header shows "Tasks" without number, and progress with counter is visible in ProgressBar below the Change name

#### Scenario: Progress Remains in Header
- **WHEN** a Change card is open with Tasks
- **THEN** below the Change name a progress bar with `showNumberOfTasks` is displayed showing "N/M tasks done"

### Requirement: Task List Readiness Guidance
The Tasks section SHALL explain when no tracked tasks exist. When every tracked task is checked, the change card SHALL remind the user to review before archiving; checkbox completion alone is not review or verification.

#### Scenario: No Tracked Tasks
- **WHEN** a change has no tracked checkboxes
- **THEN** the Tasks section displays "No tasks yet" and the change is not presented as complete

#### Scenario: All Tasks Checked
- **WHEN** all tracked tasks are complete
- **THEN** the card displays a review reminder alongside its existing Archive and Update actions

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

### Requirement: Current Review
The sidebar SHALL refresh an open change after the agent finishes and warn on incomplete delta sections.

#### Scenario: Agent updates a delta
- **WHEN** the active turn ends with a different proposed requirement
- **THEN** the open Review displays the new text without reopening the card

#### Scenario: Mixed valid and malformed sections
- **WHEN** a requirement follows a misspelled operation heading
- **THEN** Review reports an incomplete file and offers retry
