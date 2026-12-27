## Purpose
OpenSpec sidebar shell: single data poll, header, action row, three collapsible sections and navigation with detail views. Project configuration and updates live in their own capabilities (`init-flow`, `update-flow`) and receive data from this same poll.

## Requirements

### Requirement: Openspec Data Polling

The V2 sidebar SHALL poll the OpenSpec directory and OpenCode command registry. Polls SHALL run every three seconds while the session is busy and every fifteen seconds while it is idle. The sidebar SHALL reload immediately when opening a project, after a session turn completes, and after a successful sidebar-managed local edit.

#### Scenario: Periodic Polling
- **WHEN** the sidebar is active and a working directory is set
- **THEN** it polls at the interval for the current session state and releases the previous timer when the interval changes or the sidebar closes

#### Scenario: Directory Change
- **WHEN** the active project changes
- **THEN** the sidebar immediately reads the new project

#### Scenario: Checking Commands Availability
- **WHEN** the catalog check runs
- **THEN** a matching workflow skill set or legacy `opsx-propose` command marks the catalog ready, and an inconclusive result preserves the last known availability

#### Scenario: Load Error
- **WHEN** the sidebar's data reload fails
- **THEN** the sidebar keeps the last complete snapshot if available, warns the user, withholds Init and disables actions based on stale data

#### Scenario: Session Turn Finishes Between Polls
- **WHEN** an agent turn finishes and any in-flight read could predate the update
- **THEN** the sidebar reads fresh state after that read settles

#### Scenario: Local Edit Finishes Between Polls
- **WHEN** the sidebar clears an initialization marker or removes a change directly
- **THEN** the sidebar rereads the result without waiting for a timer

#### Scenario: First Read Fails
- **WHEN** no successful snapshot exists and the first read fails
- **THEN** the sidebar shows a read warning with Retry reading and does not suggest setup

#### Scenario: Read Recovers
- **WHEN** a poll, Retry reading or Check Versions successfully reads the project again
- **THEN** the sidebar clears the read warning and displays current project state without an agent turn

#### Scenario: Configuration Or Workflow Check Fails
- **WHEN** a configuration file read fails for a reason other than absence, or a failed workflow check leaves initialization uncertain
- **THEN** the sidebar withholds the incomplete snapshot and identifies the failed check without exposing server error details

#### Scenario: Missing Project Confirmed
- **WHEN** a successful retry establishes that there is no OpenSpec root
- **THEN** the sidebar can offer Init again

### Requirement: Action Row In Overview
Sidebar SHALL show at the top a header line with text "OpenSpec", the version on header hover, a ⌜⌟ Expand button on supported hosts and a theme-accented Settings button on the right, and an action row with Explore and Propose. Archive SHALL appear only for completed changes. The editable command dialog provides execution guidance.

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
- **THEN** the running plugin version appears in `textMuted` next to "OpenSpec" text

#### Scenario: Version Hidden On Cursor Leave
- **WHEN** cursor leaves header line
- **THEN** version hides, Settings stays accented

#### Scenario: Settings Button Accent
- **WHEN** the sidebar displays the overview or a detail view
- **THEN** the Settings button retains the theme accent at rest, on header hover and when updates are available

#### Scenario: Pressing Settings Button
- **WHEN** user presses Settings button
- **THEN** Settings opens and the header offers ← back

### Requirement: Action Lock During Agent Work
Sidebar SHALL lock action buttons that submit prompts while agent is busy, and indicate reason. Setup and update actions SHALL also hold this gate throughout asynchronous preparation and submission, before the host reports running. This submission lock SHALL NOT simulate an agent busy-to-idle transition.

#### Scenario: Button In Locked State
- **WHEN** agent is busy (V2 session status `running`)
- **THEN** action buttons display muted (color `textMuted`), and click shows toast "Wait until the agent finishes working" instead of executing

#### Scenario: Navigation Not Blocked
- **WHEN** agent is busy
- **THEN** navigation ("back" button, list rows, section collapse) remains available

### Requirement: Tasks Progress Under Active Changes
Sidebar SHALL show aggregated Tasks progress for active Changes under collapsed "Active Changes" section header.

#### Scenario: Summary When Section Collapsed
- **WHEN** "Active Changes" section is collapsed and there are more than zero active Changes
- **THEN** `X/Y tasks done` (color `textMuted`) and progress bar, aggregated across active Changes, display under header

#### Scenario: Hidden On Expand
- **WHEN** "Active Changes" section is expanded
- **THEN** summary doesn't show — Change rows are visible instead

#### Scenario: No Active Changes
- **WHEN** there are no active Changes
- **THEN** summary doesn't show

### Requirement: Active Changes Section
Sidebar SHALL display collapsible "Active Changes" section with all unfinished Changes.

#### Scenario: Displaying Active Changes
- **WHEN** summary contains Changes for which `isComplete()` returns `false`
- **THEN** "Active Changes" section displays `ChangeRow` rows with item count in header

#### Scenario: Auto-open On Items Appear
- **WHEN** active Changes appear for the first time after load
- **THEN** section auto-expands once

#### Scenario: Collapse And Expand
- **WHEN** user presses on section header
- **THEN** section toggles between collapsed and expanded states

### Requirement: Completed Changes Section
Sidebar SHALL display collapsible "Completed Changes" section with all completed Changes, expanding it once when completed Changes appear for the first time.

#### Scenario: Displaying Completed Changes
- **WHEN** summary contains Changes for which `isComplete()` returns `true`
- **THEN** "Completed Changes" section displays `ChangeRow` rows with item count in header

#### Scenario: Auto-open On Items Appear
- **WHEN** completed Changes appear for the first time after load
- **THEN** section auto-expands once, further state is determined by user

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

### Requirement: Navigation With Detail Views
Sidebar SHALL support detailed navigation through Changes, specifications and requirements with mutually exclusive selection state. Entering an area SHALL be part of that state: it holds the area's full path, and it resets the change, specification and requirement selections.

#### Scenario: Entering An Area
- **WHEN** the user clicks an area row
- **THEN** the section renders that area's node under an area header, and change, specification and requirement selections reset

#### Scenario: Area Header Shape
- **WHEN** the user is inside an area
- **THEN** an `Area` label shares one row with the back control, and the area's path sits on the row below it with the same marker its row carried, wrapping instead of colliding with the control

#### Scenario: Back Returns To The Parent Area
- **WHEN** the user presses back inside `area-1/area-1-a`
- **THEN** the section renders `area-1`, not the root

#### Scenario: Back From A Top-Level Area
- **WHEN** the user presses back inside `area-1`
- **THEN** the section renders the root node and the area header disappears

#### Scenario: Opening A Specification From Inside An Area
- **WHEN** the user selects a capability shown inside an area
- **THEN** `SpecDetail` opens for it, and returning from it comes back to that area, not to the root

#### Scenario: Opening Change Details
- **WHEN** user selects a row from Changes list
- **THEN** `ChangeDetail` displays, and spec and requirement selections reset

#### Scenario: Opening Specification Details
- **WHEN** user selects a row from specifications list
- **THEN** `SpecDetail` displays, and change and requirement selections reset

#### Scenario: Opening Requirement Details
- **WHEN** user selects a requirement within specification
- **THEN** `RequirementDetail` displays over `SpecDetail`

#### Scenario: "Back" Button
- **WHEN** user presses back button in any detail view
- **THEN** navigation returns to previous level, and hover state resets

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

### Requirement: Query Flattens The Specifications Tree
Sidebar SHALL search the whole tree regardless of the area the user is in, and while the query is non-empty SHALL drop the grouping and show matching specifications from every level as one flat list, so no match hides behind an area. Because the results are not confined to the current area, the area header and its back control SHALL be hidden while filtering. Clearing the query SHALL restore both, and the tree, at the area the user was in.

#### Scenario: Matches From Every Level Are Listed
- **WHEN** the query matches specifications inside areas and outside them
- **THEN** all of them appear in one list, with no `Areas` or `Capabilities` heading and no area rows

#### Scenario: Search Is Not Confined To The Current Area
- **WHEN** the user is inside `area-1` and the query matches a specification in `area-2`
- **THEN** that specification appears in the results

#### Scenario: Area Context Hidden While Filtering
- **WHEN** the query becomes non-empty while the user is inside an area
- **THEN** the area header and the back control disappear, since the list below them is no longer that area's

#### Scenario: Query Reset Restores The Current Area
- **WHEN** the user clears the query while inside `area-1`
- **THEN** the area header and back control return and the section renders `area-1`'s node, not the root

#### Scenario: Header Count Matches What Is Listed
- **WHEN** a query is active
- **THEN** the header count equals the number of rows shown

#### Scenario: Returning From A Specification Found By Search
- **WHEN** the user opens a specification from the flat result list and presses back
- **THEN** the query is still in the field and the flat result list is shown again
