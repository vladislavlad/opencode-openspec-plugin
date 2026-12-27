## ADDED Requirements

### Requirement: Current Review
The sidebar SHALL refresh an open change after the agent finishes and warn on incomplete delta sections.

#### Scenario: Agent updates a delta
- **WHEN** the active turn ends with a different proposed requirement
- **THEN** the open Review displays the new text without reopening the card

#### Scenario: Mixed valid and malformed sections
- **WHEN** a requirement follows a misspelled operation heading
- **THEN** Review reports an incomplete file and offers retry
