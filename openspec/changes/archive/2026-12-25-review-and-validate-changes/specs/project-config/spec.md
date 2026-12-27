## MODIFIED Requirements

### Requirement: CONFIG_PROMPT — Language Rule Persisted Verbatim
CONFIG_PROMPT SHALL persist the full shared sub-agent language rule verbatim with clear boundaries in context and forbid rewording or shortening it. The rule SHALL explicitly treat names following Requirement and Scenario markers as prose in the spec language. Only the marker itself is exempt.

#### Scenario: Rule Written Word For Word
- **WHEN** the agent writes `openspec/config.yaml`
- **THEN** the `context` block carries the language rule unchanged, with no paraphrase and nothing omitted

#### Scenario: Copy Boundaries Are Explicit
- **WHEN** the prompt presents the rule for copying
- **THEN** its start and end are marked, and the markers themselves are excluded from what gets copied

#### Scenario: Names Covered By The Persisted Rule
- **WHEN** an agent later generates an artifact reading only `context`
- **THEN** the rule there tells it that requirement and scenario names belong to the spec language, rather than staying in English

#### Scenario: One Text, Two Call Sites
- **WHEN** the rule persisted by config is compared with the one derivation gives its sub-agents
- **THEN** they are the same text, because both render one shared definition
