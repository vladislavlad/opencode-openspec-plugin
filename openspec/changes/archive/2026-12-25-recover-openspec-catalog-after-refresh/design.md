# Catalog verification after a native reload

## Context

`reloadTooling` sets the banner from the immediate native reload and catalog read. The sidebar's existing poll updates command availability independently. The Assistman server log confirms the location rebuild, and a later query confirms catalog readiness. The precise result observed by the TUI client on its first attempt is unavailable.

## Goals / Non-goals

Use the existing sidebar poll to keep the warning current. The native reload endpoint and the existing workflow detection rules are outside the scope of this change.

## Decisions

- Track the native reload result separately from catalog verification. A ready catalog after an acknowledged reload can clear a warning caused by the initial catalog read. A ready catalog alone can still contain pre-existing entries after a rejected reload.
- Use the normal polling cadence for later verification. Use reads started after the relevant reload so an older in-flight result cannot clear its warning. A new reload supersedes the earlier verification.
- Check the TUI client when reproducing the issue. A successful server-side rebuild and an interrupted client request can coexist. Capture the outcome of the reload call and of the first catalog read independently to identify which part caused the visible warning.

## Risks / Trade-offs

Automatic recovery can take up to one poll interval after the server is ready. Retry commands remains available while the agent is idle and verification is still failing.

## Verification on OpenCode 2.5.1

An isolated server and session served a temporary Git project with seven OpenSpec skills. The OpenTUI render harness used the native file, location, command and skill APIs, simulated the agent turn, then triggered the regular polling callback. Before the fix, the reload resolved, both immediate reads returned zero OpenSpec skills and the next poll returned seven. Retry commands stayed visible. With the fix, one fresh read after acknowledgement returned zero, then the next poll found seven and cleared the warning. This reproduces the failure mode without asserting what the original Assistman client received.

A second run used the real fifteen-second idle timer. The simulated turn recorded 2.4.1 in the test project. After the native catalog recovered, Settings showed 2.4.1 and only Check Versions. Separately, the packaged build loaded in the OpenCode 2.5.1 terminal from an extracted npm archive.
