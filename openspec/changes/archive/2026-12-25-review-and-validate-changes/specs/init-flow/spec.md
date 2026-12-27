## MODIFIED Requirements

### Requirement: Final Init Section Removes Marker Without Extra Validation
The final init step SHALL remove the setup marker unless validation still fails after fixes. Skip validation when derivation already ran it or there are no specs. At installation failure the prompt SHALL explicitly stop and preserve the marker in the project config for Resume. Only after removal SHALL the agent invite work, first announcing that OpenSpec is configured.

#### Scenario: Empty Project
- **WHEN** derivation didn't run or produced no specifications
- **THEN** validation is skipped but marker is still removed — sidebar doesn't remain in incomplete-setup state

#### Scenario: Same Ending For Any Successful Outcome
- **WHEN** marker removed — specs derived, derivation declined or nothing to derive
- **THEN** ending is the same: message that OpenSpec is configured and ready, then two sidebar buttons — **Explore** and **Propose** — and commands `/opsx-explore` and `/opsx-propose` equivalent in action

#### Scenario: Derivation Didn't Cover Project Fully
- **WHEN** final section reaches greeting
- **THEN** it mentions `/opsx-baseline` as a way to supplement specifications: re-run refines and extends existing ones, doesn't duplicate them

#### Scenario: Derivation Already Validated
- **WHEN** derivation step completed by running `openspec validate --specs` in this same turn
- **THEN** final section doesn't run validation again

#### Scenario: Validation Fails
- **WHEN** after fixes `openspec validate --specs` still reports errors
- **THEN** `init:` block remains in config.yaml, agent reports what exactly is broken, and doesn't invite to Explore/Propose

#### Scenario: Final Section Assembled For Included Stages
- **WHEN** prompt is assembled without installation step or without derivation step
- **THEN** final section doesn't mention absent steps: neither installation stops nor "No" answer on derivation

#### Scenario: Failed openspec init Leaves Marker
- **WHEN** `openspec init` ended with error
- **THEN** turn stops with error message, and installation step itself instructs to leave config.yaml with marker — sidebar will offer Resume
