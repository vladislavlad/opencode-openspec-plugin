## 1. V2 Settings

- [x] 1.1 Derive refresh and retry availability from project and catalog state, and reread project state on Check Versions. Verify current, outdated, unverified, missing, and unloaded tooling in sidebar render tests. Document the new behavior in the next migration entry and the Settings help in the README.

## 2. V1 maintenance

- [x] 2.1 Record the verified version after Init and Refresh, read it in Settings with the stamp fallback, and align the maintenance actions with the V1 lifecycle. Verify the recorded-version transition in render tests and add the corresponding migration entry.

## 3. Integration verification

- [x] 3.1 Run lint, typecheck, build, and the full test suite on both plugin lines. Validate the change with OpenSpec strict validation.
