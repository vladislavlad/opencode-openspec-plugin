## MODIFIED Requirements

### Requirement: Derivation Offers Areas Mode When Grouping Would Help
After orientation, derivation MAY explain and offer grouping only for flat projects where inventory and estimated scale justify it. It SHALL use judgment without a fixed threshold, never offer flattening or regrouping when settings or IDs show grouping, and leave declines unchanged for future runs. Acceptance SHALL set `specStructure: hierarchical` in context and propose areas from existing capabilities and code.

#### Scenario: Offer Before The Full Scan
- **WHEN** the light orientation suggests a scale where one flat list would be unwieldy, and the project is not already grouped
- **THEN** the agent asks whether to split by areas before the full scan runs

#### Scenario: Re-Run Over An Already Flat Project
- **WHEN** derivation runs again on a project whose specifications are all flat, and finds nothing it has not already covered
- **THEN** the offer is still raised, judged on the existing specifications alone

#### Scenario: One Direction Only
- **WHEN** the setting is already `hierarchical`, or the inventory already holds `<area>/<capability>` ids
- **THEN** no structure question is asked — and no run, whatever the setting, offers to flatten grouped specs

#### Scenario: No Offer For A Small Project
- **WHEN** the combined picture is small
- **THEN** derivation proceeds flat and does not raise the question

#### Scenario: Declined Offer
- **WHEN** the user declines the switch
- **THEN** derivation continues flat, `specStructure` is left as it was, and a later run may offer again

### Requirement: Areas Confirmed With The User Before Filling
Derivation SHALL ask for areas first via multi-select with proposed capabilities and free-form additions. If the set changes, remap it and discover capabilities for new areas before asking more. Ask one multi-select per confirmed area, drop empty selections and confirm the full area map before writing. With nothing selected, report and stop without a flat fallback.

#### Scenario: Area Set Settled First
- **WHEN** areas mode reaches confirmation
- **THEN** the first question is which areas to create, and no capability question precedes it

#### Scenario: Edited Set Redoes The Orientation
- **WHEN** the user drops a proposed area or types one the proposal lacked
- **THEN** the capability mapping is redone under the confirmed set before the per-area questions are shown

#### Scenario: Typed Area Gets Real Capabilities
- **WHEN** the user adds an area the agent had not proposed
- **THEN** its capabilities come from looking at the code again, not from redistributing the stale list

#### Scenario: One Question Per Area
- **WHEN** the area set is settled
- **THEN** each confirmed area gets its own multi-select question over its capabilities

#### Scenario: Empty Area Dropped
- **WHEN** an area's question ends with nothing selected
- **THEN** that area is dropped and does not reach the Detail stage

#### Scenario: Final Picture Confirmed
- **WHEN** the per-area questions are done
- **THEN** the user sees the whole areas × capabilities selection and confirms it before anything is written

#### Scenario: Nothing Confirmed Anywhere
- **WHEN** no area survives confirmation
- **THEN** derivation reports there is nothing to derive and stops

### Requirement: Derivation Places Specs Where The Confirmed Picture Puts Them
Only after final confirmation SHALL derivation move existing specs from root or between areas according to the confirmed map, preserving content and leaving no copy behind. It SHALL leave unassigned capabilities in place and remove directories with neither capabilities nor sub-areas.

#### Scenario: Root Spec Moved Into An Area
- **WHEN** the capability `auth` sits at the root and the picture assigns it to `backend`
- **THEN** its spec lives at `openspec/specs/backend/auth/spec.md` and `openspec/specs/auth/spec.md` no longer exists

#### Scenario: Spec Moved Between Areas
- **WHEN** `frontend/auth-ui` exists and the picture assigns that capability to `backend-shared`
- **THEN** its spec is carried to `openspec/specs/backend-shared/auth-ui/spec.md` and nothing remains under `frontend`

#### Scenario: Relocation Waits For The Final Confirmation
- **WHEN** the user has accepted the switch but not yet confirmed the areas × capabilities picture
- **THEN** nothing has moved yet

#### Scenario: Content Preserved On The Move
- **WHEN** an existing spec is relocated
- **THEN** its requirements and scenarios travel with it unchanged, save for whatever this run deliberately refines

#### Scenario: Unassigned Capability Stays Flat
- **WHEN** the picture leaves a capability out of every area
- **THEN** it remains at the root, alongside the areas

#### Scenario: Emptied Area Directory Removed
- **WHEN** every capability of an area has moved out and it holds no sub-areas
- **THEN** its directory is removed rather than left behind empty

### Requirement: Derivation Does Not Relocate A Spec An Active Change Targets
Derivation SHALL keep capabilities targeted by active deltas at their original paths throughout the run and leave changes untouched. A blocked root capability SHALL stay while others move. A blocked outgoing move from an area SHALL keep that entire area intact. Report each skipped capability and the change blocking its move.

#### Scenario: Blocked Root Capability Skipped Alone
- **WHEN** `openspec/changes/<name>/specs/auth/spec.md` exists and `auth` was assigned to an area
- **THEN** `auth` stays at the root, the other root capabilities still move, and the summary names it with its change

#### Scenario: Blocked Capability Stops Its Whole Area
- **WHEN** one capability of `backend` has a delta under an active change and the picture moves all of `backend` elsewhere
- **THEN** none of `backend`'s capabilities move, `backend` is left as it is, and the summary says why

#### Scenario: Rest Of The Picture Still Proceeds
- **WHEN** one area is left alone because a delta blocks it
- **THEN** the other areas of the confirmed picture are still carried out

#### Scenario: A Skipped Capability Is Derived Where It Actually Is
- **WHEN** a capability did not move and the Detail stage reaches it
- **THEN** its spec is written at its current path, not at the path the picture wanted, so the skip does not produce the duplicate it was avoiding

#### Scenario: Changes Directory Untouched
- **WHEN** derivation relocates specs
- **THEN** nothing under `openspec/changes/` is moved, rewritten or deleted

### Requirement: Derivation Verifies What It Wrote
Derivation SHALL run `openspec validate --specs` and reopen every confirmed spec. Count requirements and scenarios from the files per capability, per area when grouped and across the run. Reports SHALL use these counts exclusively. Report missing files and any capability with fewer than one requirement or one scenario as incomplete even when validation succeeds.

#### Scenario: Empty Result Caught
- **WHEN** a confirmed capability ended with no spec file, or one with no requirement
- **THEN** derivation reports it instead of treating a clean `openspec validate --specs` as success

#### Scenario: Counts Come From The Files
- **WHEN** the summary states how many requirements and scenarios a capability has
- **THEN** those numbers were counted from the spec on disk after the last write, not taken from a sub-agent's report or from memory

#### Scenario: A Sub-Agent's Own Tally Is Not Authoritative
- **WHEN** a sub-agent reports a count and then keeps editing its spec
- **THEN** the summary carries the count from the finished file, not the one the sub-agent named

#### Scenario: A Relocated Spec Left No Copy Behind
- **WHEN** capabilities were relocated into areas during this run
- **THEN** the check confirms each one exists at its new path and no longer at the old one, so a copy-instead-of-move is caught rather than shipped as a duplicate

#### Scenario: Verification Is Not Only Validation
- **WHEN** derivation finishes
- **THEN** it has both run `openspec validate --specs` and checked the confirmed capabilities against what is on disk

### Requirement: Sub-Agents Receive The Language Rule, Not Only The Language
Derivation SHALL send each sub-agent the selected language and a full copy of the language rule. It SHALL state that only the marker itself is exempt and the names after Requirement and Scenario markers must use the spec language.

#### Scenario: Rule Travels With The Language
- **WHEN** a sub-agent is spawned to write a spec
- **THEN** it receives the language rule in full, not just the name of the language

#### Scenario: Requirement And Scenario Names Are Prose
- **WHEN** a spec is written for a project whose language is not English
- **THEN** the text after `### Requirement:` and after `#### Scenario:` is in that language, alongside the requirement statement and the WHEN/THEN lines

#### Scenario: A Marker Covers Only Itself
- **WHEN** the rule lists `### Requirement:` among the markers to keep unchanged
- **THEN** it also says that the name following the marker is not part of it and gets written in the spec language

#### Scenario: Code Identifiers Still Stay As They Are
- **WHEN** a requirement refers to a class, field, enum value or API term
- **THEN** that identifier is left in its original form, since only prose is subject to the language

### Requirement: Derivation Checks For Overlap After Its Sub-Agents
After each area and across the run, derivation SHALL reread touched and existing neighboring specs and compare behaviors by SHALL statement, trigger and outcome. A shared subject alone is insufficient. Keep each duplicate behavior in the capability whose purpose owns it, remove the other copy and report the decision. Preserve both and report unresolved overlap when ownership is unclear.

#### Scenario: Overlap Inside A Group Caught At Its Check
- **WHEN** two capabilities of the same area come back specifying the same behavior
- **THEN** the overlap is found at that area's check, before the next area starts

#### Scenario: Overlap Across Areas Caught At The End
- **WHEN** capabilities in two different areas specify the same behavior
- **THEN** the whole-run pass finds it, since no per-area check spans two areas

#### Scenario: Specs Not Touched This Run Are Compared Too
- **WHEN** a sub-agent specifies behavior an untouched neighbouring spec already carries
- **THEN** the comparison catches it, because the inventory's specs are part of it

#### Scenario: Shared Subject Is Not An Overlap
- **WHEN** two capabilities both refer to the same thing but only one states the behavior over it
- **THEN** nothing is removed — the check is on behavior, not on subject

#### Scenario: Resolved Overlap Is Reported
- **WHEN** a behavior is specified twice and one capability's purpose plainly owns it
- **THEN** it stays there, is removed from the other, and the summary names the behavior, the keeper and the loser

#### Scenario: Unclear Ownership Is Left Alone
- **WHEN** a behavior appears twice and neither capability plainly owns it
- **THEN** both requirements stay as they are and the summary reports the overlap as unresolved
