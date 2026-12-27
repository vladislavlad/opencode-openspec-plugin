## MODIFIED Requirements

### Requirement: The Spec Language Rule Is One Shared Definition
Configuration and derivation prompts SHALL share one verbatim language rule for context and sub-agents. The rule SHALL cover Purpose, requirement statements and names, scenario names and WHEN/THEN prose. Only structural markers, SHALL/WHEN/THEN keywords and code identifiers stay unchanged. A marker covers only itself.

#### Scenario: One Definition, Both Call Sites
- **WHEN** the configuration prompt and the derivation prompt are assembled
- **THEN** both contain the same language rule text, because both render one definition

#### Scenario: Heading Names Are Named As Prose
- **WHEN** the rule is read
- **THEN** it says outright that the names following `### Requirement:` and `#### Scenario:` are written in the spec language, rather than leaving that to be inferred from "requirement statements and scenario text"

#### Scenario: A Marker Covers Only Itself
- **WHEN** the rule lists `### Requirement:` among the markers to keep unchanged
- **THEN** it also states that the name after the marker is not part of it, so a heading is never left in the wrong language because its marker is English

#### Scenario: Identifiers Are Not Prose
- **WHEN** a spec names a class, function, file, field, enum value or API term
- **THEN** the rule leaves it unchanged, since only prose follows the spec language
