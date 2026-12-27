## Why

V2 offers Refresh OpenSpec after a successful refresh. V1 can also keep offering it for modern skills because they carry no version stamp and V1 does not record the version verified during setup or refresh.

## What Changes

- Offer only the maintenance action the current version and workflow state call for.
- Have Check Versions reread the project and check the registry.
- Record and display the verified tooling version on both maintenance lines.

## Non-goals

- Changes to CLI installation scope or to how the OpenCode hosts load commands.

## Capabilities

### Modified Capabilities

- `update-flow` covers when Settings offers update and refresh actions.
