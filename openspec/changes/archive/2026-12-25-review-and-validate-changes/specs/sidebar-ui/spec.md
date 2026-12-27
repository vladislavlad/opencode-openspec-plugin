## MODIFIED Requirements

### Requirement: Action Row In Overview
Sidebar SHALL show at the top a header line with text "OpenSpec", full-line version hover tooltip, Settings button on right, and an action row with Explore, Propose and Archive buttons. Execution guidance SHALL be shown in the editable command dialog rather than as persistent helper lines below the action row.

#### Scenario: Compact Action Row
- **WHEN** the overview displays its action buttons
- **THEN** it does not also repeat edit/run instructions or Plan/Build policy below them; the command dialog retains its agent/model details

#### Scenario: Explore And Propose
- **WHEN** user presses Explore or Propose
- **THEN** a native editable command dialog opens with `/opsx-explore ` or `/opsx-propose `; Enter runs it and Escape cancels without touching the main draft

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
- **THEN** version hides, Settings button returns to `textMuted` color

#### Scenario: Settings Button At Rest
- **WHEN** sidebar shows overview or any detail view and cursor is not on header line
- **THEN** right side of header displays Settings button in `textMuted` color

#### Scenario: Settings Button On Line Hover
- **WHEN** cursor is over header line
- **THEN** Settings button changes color to `accent`

#### Scenario: Update Available — Persistent Accent For Settings Button
- **WHEN** `pluginUpdate` or `cliUpdate` are not `null`
- **THEN** Settings button displays in `accent` color regardless of hover

#### Scenario: Pressing Settings Button
- **WHEN** user presses Settings button
- **THEN** Settings screen opens, overlaying current content

### Requirement: Specifications Section
The collapsible Specifications section SHALL show a search field above the filtered tree. It SHALL render the current area or the root if the area is missing or unset. Its header SHALL name the displayed node and count all query matches across levels, regardless of the open area.

#### Scenario: Root Node Shown By Default
- **WHEN** the section is expanded and no area has been entered
- **THEN** it shows the search field, then the root node — areas and capabilities without an area

#### Scenario: Header Count Spans All Levels
- **WHEN** specifications live inside areas
- **THEN** the header counts all of them, not only the ones visible at the current level

#### Scenario: Area That Disappeared Leaves No Header
- **WHEN** the area being shown is gone from the next poll, because files moved
- **THEN** the section renders the root node and the area header disappears with it, instead of naming an area that no longer exists

#### Scenario: Search Field Stays Above The Node
- **WHEN** the user has entered an area
- **THEN** the search field is still the first element of the section, above the area header and the node

#### Scenario: Displaying Specifications
- **WHEN** summary contains specification list and search query is empty
- **THEN** "Specifications" section displays search field, then `SpecRow` rows below it, with total item count in header

#### Scenario: Auto-open On Items Appear
- **WHEN** specifications appear for the first time after load
- **THEN** section auto-expands once

#### Scenario: Search Field Above List
- **WHEN** "Specifications" section is expanded
- **THEN** first element of section, before all specification rows, displays search field — its behavior is described in `spec-search`

#### Scenario: Filtering List By Query
- **WHEN** user entered query in search field
- **THEN** list shows only specifications matching query, and counter in section header reflects number found

#### Scenario: Empty Result
- **WHEN** query is not empty and no specification matches it
- **THEN** muted text "No matches" displays instead of list

#### Scenario: Query Reset
- **WHEN** query is cleared
- **THEN** list shows all specifications again, counter — their total count

### Requirement: Reading Open Change Artifacts
On open or retry the sidebar SHALL list the selected change, read present documents and inspect its spec deltas outside the summary poll. It SHALL preserve readable results on partial failure, distinguish missing files from errors and ignore stale responses even after reopening the same change.

#### Scenario: Opening Change
- **WHEN** user selects a Change from list
- **THEN** Change directory is read once, and its artifacts are passed to `ChangeDetail`

#### Scenario: Poll Doesn't Grow Expensive
- **WHEN** a periodic poll reads the sidebar summary at either cadence
- **THEN** `proposal.md` and `design.md` are omitted from the poll

#### Scenario: Changing Selected Change
- **WHEN** user returns to list and opens a different Change
- **THEN** previously read artifacts reset, new ones re-read

#### Scenario: Artifact Unavailable
- **WHEN** artifact file read ends with error
- **THEN** the card names the failed path, offers retry and retains the summary and readable documents
