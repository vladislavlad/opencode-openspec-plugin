## Decisions

A missing root means the project can be initialized. Missing optional paths are normal, including grouped capabilities without a spec.md. A failed list or read cannot establish absence. Publish the summary, project flags and tooling state together after a successful read. An inconclusive catalog may coexist with confirmed workflow files. If neither source establishes tooling availability or absence, withhold initialization.

Keep the last complete snapshot on failure, suppress Init and disable actions based on stale data. The warning identifies the failed operation without displaying server error details. Retry reading uses the existing serialized read path without a model turn. Manual version checks cannot report success while project data is stale.

## Compatibility

This delta extends the polling requirement in reduce-idle-sidebar-polling, following migrate-opencode-v2. Apply it last when reconciling those changes. Keep optional proposal and design reads independent. Catalog verification still follows recover-openspec-catalog-after-refresh.
