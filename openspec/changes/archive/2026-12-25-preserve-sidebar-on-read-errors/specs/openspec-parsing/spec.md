## ADDED Requirements

### Requirement: Project Read Failures

The summary reader SHALL distinguish a missing root or optional path from a failed read. It SHALL propagate permission and transport failures to the caller.

#### Scenario: Missing Optional Paths
- **WHEN** a changes or specs directory, tasks file or area-level spec file is absent
- **THEN** the reader continues with the other available content

#### Scenario: Failed Project Read
- **WHEN** the root, a nested directory, a task file or a specification cannot be read due to an error other than absence
- **THEN** the reader rejects the snapshot without reporting an empty project
