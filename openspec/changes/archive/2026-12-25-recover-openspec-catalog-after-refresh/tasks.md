# Tasks

## 1. Catalog recovery

- [x] 1.1 Reproduce Refresh OpenSpec in an OpenCode 2.5.1 test session and capture the native reload result and first catalog result. Update the sidebar to clear catalog verification warnings from a fresh read after an acknowledged reload. Cover delayed availability, persistent unavailability, stale reads, and a rejected native reload in the sidebar render tests.
- [x] 1.2 Add a `MIGRATIONS` entry for the next plugin release in `src/lib/migrations.ts`. Verify that it describes automatic recovery and has empty post-update instructions.

## 2. Integration verification

- [x] 2.1 Verify in an OpenCode 2.5.1 test session that Refresh OpenSpec clears the warning automatically once the native catalog is ready. Run `bun run test`, `bun run lint`, `bun run typecheck`, `bun run build`, and `openspec validate recover-openspec-catalog-after-refresh --strict`.
