## ADDED Requirements

### Requirement: Catalog Verification Recovers After A Reload

After a successful native reload prompted by Refresh OpenSpec, the sidebar SHALL continue checking the active project's native catalog when the initial read cannot confirm availability. It SHALL clear the retry warning automatically once a fresh read confirms the expected commands or workflow skills. A confirmed native reload failure SHALL remain retryable.

#### Scenario: Catalog Becomes Available After The First Read
- **WHEN** the first catalog read after a successful native reload fails or reports missing tooling and a subsequent read confirms the expected tooling
- **THEN** the sidebar clears the retry warning without requiring a click or restart

#### Scenario: Expected Tooling Remains Unavailable
- **WHEN** the project is readable, workflow files are present and fresh catalog reads still cannot confirm the expected tooling
- **THEN** the idle sidebar continues to offer Retry commands

#### Scenario: Native Reload Fails With Existing Tooling
- **WHEN** OpenCode confirms that a reload failed and the previous workflow catalog is still available
- **THEN** the sidebar retains Retry commands and keeps the existing actions available

#### Scenario: Old Results Arrive After Reload
- **WHEN** a catalog read started before the latest reload was acknowledged
- **THEN** its result cannot verify the new catalog or clear the warning
