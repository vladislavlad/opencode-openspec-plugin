## MODIFIED Requirements

### Requirement: Update Completion Prompt
The prompt SHALL open with the version range and restart context, then delimit each later stage with --- on both sides. Silently execute versioned migration instructions when present and clear only a flag that supplied the range, preserving other config. Only the final ## Release Notes stage SHALL reach the user, with a request to summarize versioned bullet lists.

#### Scenario: Steps Exist In Range
- **WHEN** at least one entry in range has non-empty `instructions`
- **THEN** prompt contains migration stage with imperative heading, steps by versions and separators `---` before and after block

#### Scenario: No Steps, Only Release Notes
- **WHEN** all entries in range have empty `instructions`
- **THEN** migration stage is skipped entirely, prompt proceeds to next stage

#### Scenario: Range From Flag
- **WHEN** range obtained from `plugin.update-in-progress`
- **THEN** prompt contains separate stage with instruction to delete block `plugin.update-in-progress`, preserving rest of config.yaml content, separated by `---`

#### Scenario: Agent Doesn't Paraphrase Actions
- **WHEN** agent receives prompt with separated stages and separators
- **THEN** agent executes migration and flag removal silently, and passes user only summary from release notes

#### Scenario: Release Notes Have Section Heading
- **WHEN** release notes stage is assembled
- **THEN** it starts with `## Release Notes` heading before any version blocks

#### Scenario: Release Notes Items Are Bullet List
- **WHEN** a migration entry has multiple release note items
- **THEN** each item renders as a separate bullet list line (`- Item text`) instead of being joined into a paragraph
