## MODIFIED Requirements

### Requirement: Rendering Task Groups
Task groups SHALL render with an optional header at column zero and task rows with aligned task text and completion markers. Rows SHALL retain relative nesting and ordered-list labels. Visual nesting SHALL be capped at three levels to preserve reading space. Wrapped descriptions SHALL align under their text, and a blank description SHALL display "Untitled task".

#### Scenario: Completed Task in Group
- **WHEN** a Task has status done=true
- **THEN** a green checkmark "✓" is displayed before the Task text, and the text is shown in muted color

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
- **WHEN** a group has a header (group.title)
- **THEN** the header is displayed above Tasks without leading indent and the header is muted when all tasks are complete and accented otherwise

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
