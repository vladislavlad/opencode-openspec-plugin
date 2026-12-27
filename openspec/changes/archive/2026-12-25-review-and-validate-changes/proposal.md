## Why

A missing document and an unreadable one look identical. Reviewers cannot see requirement changes in a card, and Archive can start before the target is clear or validated. Long requirements also prevent strict verification of the synchronized specs.

## What Changes

- Show recoverable read failures and inspect the proposed changes by capability.
- Give Archive a single target and require the agent to validate it first.
- Shorten long requirements without dropping scenarios.

## Capabilities

### Modified Capabilities

- change-tracking-ui, sidebar-ui and prompt-sending cover review and archive behavior.
- init-flow, project-config, prompt-style, spec-derivation, sidebar-ui and update-flow get shorter requirement statements.

## Non-goals

No release, host shell execution, automatic acceptance of changes or background reads of delta files.

## Impact

Sidebar, agent prompts, documentation, render and workflow tests.
