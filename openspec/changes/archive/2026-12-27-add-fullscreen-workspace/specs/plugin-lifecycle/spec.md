## MODIFIED Requirements

### Requirement: V2 Sidebar Slot Registration
The system SHALL register sidebar.content and a session.panel workspace on supported hosts and release both on cleanup. The slots SHALL share one model per session and project location. Hiding the plugin block SHALL keep the workspace command available.

#### Scenario: Calling setup
- **WHEN** the plugin loads
- **THEN** sidebar.content is registered with a renderer receiving sessionID

#### Scenario: Slot Returns Sidebar Component
- **WHEN** the visible slot renders
- **THEN** the shared sidebar model receives the V2 context, slot sessionID and baseline availability

#### Scenario: Session Or Location Changes
- **WHEN** the session or its directory changes
- **THEN** the new scope starts without previous selections and the old scope stops polling
