## ADDED Requirements

### Requirement: Task Marker Spacing
The change card SHALL leave one blank cell between each task marker and its label. Continuation lines SHALL begin at the label column.

#### Scenario: Standard Markers
- **WHEN** a checked or unchecked task appears in the sidebar
- **THEN** its label starts two columns after the start of the checkmark or circle

#### Scenario: Nested Custom Marker
- **WHEN** a nested task with the marker `[~]` wraps
- **THEN** the marker stays intact and all label lines start four columns after the opening bracket
