## Decisions

Use `openspec version --json` to identify the active package. Installation scope and skill scope are different. The existing registry lookup already supplies the target version. Avoid downloading or reconstructing old releases. Use one concise report or name the blocked operation.

## Evidence and trade-offs

In a temporary project with OpenCode skills from 2.2.0, Claude files from 1.14.3 and global skills from 2.4.1, the 2.4.2 preview listed 32 project operations. Default noninteractive update refreshed both project integrations and left global skills unchanged. The next plan had zero project changes but still showed asks and a possible global write. A separate test of init with only OpenCode selected also migrated legacy Claude files. A potential write on its own does not prove which scope is active. A prompt guides the agent but cannot enforce filesystem isolation.
