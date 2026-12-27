## Context

The sidebar already polls project files and the host catalog. Check Versions currently queries npm and legacy stamps. V2 also reads `plugin.tooling-version` from configuration. V1 reads stamps alone, so a completed refresh of unstamped skills can leave the version unknown.

## Decisions

- Derive the Settings actions from the existing project state and registry results. An uninitialized project keeps its Init flow. A V2 catalog issue keeps its Retry commands flow.
- Reread project state on explicit Check Versions clicks. Keep registry access out of periodic polling and keep CLI writes in the existing explicit agent flows.
- Use the V2 configuration key for the V1 backport. Preserve V1 host reload behavior and support projects with legacy skill stamps.

## Risks / Trade-offs

The recorded version reflects the last verified project tooling. An external CLI installation does not update that record until the tooling itself has been verified.
