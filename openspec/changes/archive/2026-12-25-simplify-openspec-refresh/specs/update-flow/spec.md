## ADDED Requirements

### Requirement: Refresh Uses The Active CLI And Effective Plan

The refresh prompt SHALL use the active CLI's installation metadata and the native update plan. It SHALL preserve skill scope, avoid forced writes and record the verified version only after a successful refresh.

#### Scenario: Multiple Installations
- **WHEN** the active CLI reports a known global package manager
- **THEN** the agent uses that manager only if an upgrade is needed and verifies the active version

#### Scenario: Optional Global Switch
- **WHEN** project skills are installed and the preview offers a possible switch to global skills
- **THEN** the agent keeps project scope and skips investigation of the unused global templates

#### Scenario: Unsafe Or Ambiguous Update
- **WHEN** the plan risks a customization, has unresolved failures or would remove files for another integration without approval
- **THEN** the agent reports the affected paths before writing and leaves the recorded version unchanged until resolved

#### Scenario: No Project Work Pending
- **WHEN** the effective plan is empty and the expected workflow skills are present
- **THEN** the agent verifies the active version and records it without reinstalling the CLI or tools

#### Scenario: Routine Refresh
- **WHEN** the agent can determine the installation and plan from the CLI
- **THEN** the prompt asks for locally filtered output and a short result without reading implementation code, fetching old versions or comparing templates
