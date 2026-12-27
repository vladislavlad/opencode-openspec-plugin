## Purpose
Provide a session workspace for reviewing proposed changes and reading project specifications without losing the current conversation.

## Requirements

### Requirement: Session Workspace
The V2 plugin SHALL open a native fullscreen session panel via Expand, /openspec-view, the palette or Review. Views for a session and project SHALL share selection, search, polling and action gates. The header SHALL separate the accented Settings and ← chat controls. The chat control SHALL omit its Escape hint while an inline question owns Escape. Panel failure SHALL leave the sidebar usable.

#### Scenario: Expand Review
- **WHEN** a reviewer opens the panel from a change
- **THEN** the same change opens on Review without another poll or an agent turn

#### Scenario: Keyboard And Narrow Layout
- **WHEN** terminal width cannot fit both panes
- **THEN** navigation and content remain accessible one at a time and Escape leaves focused search before returning to chat

#### Scenario: Scope Changes
- **WHEN** the session or project changes
- **THEN** the previous selection and asynchronous results cannot enter the new scope

### Requirement: Session Activity
The workspace SHALL reserve a compact panel at the bottom of the document pane for the session's agent, model, provider, selected variant, activity and compact context usage. It SHALL use existing host data without polling.

#### Scenario: Current turn
- **WHEN** the session starts or finishes work
- **THEN** animated dots with the agent's color, fading trail and chat timing replace `idle` only while the agent is working without a pending form or permission
- **AND** the variant is muted and the last measured context includes a percentage when the model limit is known

#### Scenario: No current measurement
- **WHEN** no measured assistant message remains after compaction or undo
- **THEN** the context field shows a dash

### Requirement: Session Interaction
The workspace SHALL offer inline commands and replies in the current session. It SHALL preserve the chat draft, submission guards and Archive checks. The idle panel SHALL have five rows with a message on the second and session details on the fourth.

#### Scenario: Edit a command
- **WHEN** a user chooses Explore, Propose, Apply or Update or starts a message
- **THEN** the editor expands in place with the selected agent and model, Enter submits, Shift+Enter inserts a newline and Escape cancels
- **AND** the left border and agent name use the agent color, with context on the right of the agent line
- **AND** the footer shows esc Cancel and enter Send outside the input
- **AND** closing the workspace abandons any unsubmitted command

#### Scenario: Idle panel
- **WHEN** the panel shows a message preview
- **THEN** the first and third rows are blank, with a muted left border and agent name
- **AND** the fifth row extends the panel background and left border down to the footer divider

#### Scenario: Clear a draft
- **WHEN** the workspace editor has focus and the user presses Ctrl+C
- **THEN** only the inline text is cleared and the editor stays focused, even if it was already empty
- **AND** nothing is sent, the session stays open and the main chat draft is preserved

#### Scenario: Return to a draft
- **WHEN** the user clicks outside the composer
- **THEN** the editor releases focus, navigation shortcuts return and only the left border and agent name become muted
- **AND** clicking anywhere in the composer restores focus and editing shortcuts without discarding or sending the draft

### Requirement: Inline Session Questions
The workspace SHALL replace the composer and agent activity with the current session’s pending question or permission notice. It SHALL offer inline replies only for a single visible, unconditional yes/no or single-choice field with up to five listed options.

#### Scenario: Respond to a question
- **WHEN** a supported question is pending in the session
- **THEN** the user can choose a response by mouse or keyboard and submit it to that form exactly once
- **AND** a failed reply remains retryable

#### Scenario: Continue in chat
- **WHEN** permissions or unsupported forms need attention
- **THEN** the panel offers a return to chat without automatically submitting a response

#### Scenario: Request replaced or resolved elsewhere
- **WHEN** the displayed request changes before a reply or dismissal
- **THEN** the previous controls cannot answer or dismiss the new request

#### Scenario: Agent waits for a choice
- **WHEN** the session presents a supported question while the agent is running
- **THEN** the panel shows Questions, the prompt, numbered choices with their descriptions, and ↑↓ select, enter submit and esc dismiss
- **AND** the selected answer and left border share the theme's interactive color
- **AND** agent activity resumes only after the request clears if the session is still running

#### Scenario: Custom answer
- **WHEN** a single-choice field allows custom text
- **THEN** Type your own answer opens a separate input and Ctrl+C clears that input without closing OpenCode
- **AND** Escape leaves text editing without submitting an answer

#### Scenario: Dismiss a question
- **WHEN** the user presses Escape on the active answer list
- **THEN** the workspace requests dismissal of that form without selecting any answer or leaving the workspace
- **AND** a failed dismissal remains retryable

### Requirement: Inspect Project
The workspace SHALL offer searchable navigation, change documents and tasks, expandable requirements, source Markdown and on-demand read-only archive browsing. Current changes SHALL use the same workflow and validation gates as the sidebar.

#### Scenario: Read History
- **WHEN** the user opens an archived entry
- **THEN** only its own documents are read and no write actions or historical comparison are offered

#### Scenario: Inspect A Specification
- **WHEN** the user selects a nested specification
- **THEN** they can read its requirements, scenarios and original text using its full path

### Requirement: Review Differences
Review SHALL offer proposed text and line differences against current requirements by full capability path and title. A missing or ambiguous baseline SHALL be explicit. Failed reads SHALL support retry.

#### Scenario: Changed Scenario
- **WHEN** a modified requirement changes a scenario
- **THEN** the user can inspect the old and proposed lines and navigate to another affected file

#### Scenario: Missing Baseline
- **WHEN** no matching requirement exists for a modification
- **THEN** the proposed text stays readable with a comparison warning

#### Scenario: Switch Files
- **WHEN** several capability paths are present
- **THEN** the native selector offers search and the previous and next controls flank the selected path and wrap at the ends

### Requirement: Workspace Search
The workspace SHALL distinguish the search field from its keyboard shortcut.

#### Scenario: Search Shortcut
- **WHEN** the workspace is ready for navigation
- **THEN** a magnifier marks the search input, the footer shows / Search and pressing / focuses that input

#### Scenario: Click Search
- **WHEN** a user clicks the field or magnifier and types
- **THEN** the query filters the list, panel shortcuts stay inactive while typing and Escape leaves search without closing the panel

#### Scenario: Browse From The Left Pane
- **WHEN** navigation is visible
- **THEN** the inset pane places Explore and Propose below search and uses the sidebar's section headings, progress bars and requirement counts
- **AND** the overview offers Archive only for completed changes

### Requirement: Workspace Footer
The workspace SHALL keep a shaded footer below a divider and offer clickable shortcuts for the current view and focus.

#### Scenario: Footer during interaction
- **WHEN** the user edits a message or answers a question
- **THEN** the divider and shaded footer remain visible while inactive navigation hints disappear

#### Scenario: Footer Controls
- **WHEN** the user clicks an available shortcut in the separated footer
- **THEN** it performs the corresponding keyboard action and file navigation appears only for a multi-file Review

### Requirement: Workspace Overview Access
The workspace SHALL provide a return to overview from every detail and remind users to review completed changes before archiving.

#### Scenario: Sidebar hidden
- **WHEN** the user returns to overview from a document
- **THEN** Explore and Propose are reachable in the same workspace

#### Scenario: Completed change
- **WHEN** all tasks are checked in a live change
- **THEN** the review reminder appears with Archive

#### Scenario: Filtered overview
- **WHEN** the user filters the workspace
- **THEN** only matching completed changes are eligible for the overview Archive action

#### Scenario: Browse archived changes
- **WHEN** the user expands Archive in the navigation pane
- **THEN** the workspace displays read-only history without starting the Archive workflow
- **AND** the workspace reserves no footer button or hotkey for history

### Requirement: Specification Accents
The workspace SHALL use the theme accent for specification names, requirement headings and OpenSpec keywords in prose and scenario steps.

#### Scenario: Read a scenario
- **WHEN** an expanded requirement includes WHEN and THEN steps
- **THEN** the keywords use the same accent as SHALL and the surrounding text retains its normal color
