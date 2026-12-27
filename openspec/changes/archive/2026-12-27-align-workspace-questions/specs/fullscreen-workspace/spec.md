## ADDED Requirements

### Requirement: Inline Session Questions
The workspace SHALL replace the composer and agent activity with a chat-style question while a response is pending.

#### Scenario: Agent waits for a choice
- **WHEN** the session presents a supported question while the agent is running
- **THEN** the panel shows the question, numbered options, each available description and selection shortcuts
- **AND** the selected answer and left border share the theme's interactive color
- **AND** agent activity resumes only after the request clears if the session is still running

#### Scenario: Custom answer
- **WHEN** a single-choice field allows custom text
- **THEN** the user can type a response without changing the chat draft
- **AND** Escape leaves text editing without submitting an answer

#### Scenario: Dismiss a question
- **WHEN** the user presses Escape on the active answer list
- **THEN** the workspace requests dismissal of that form without selecting any answer or leaving the workspace
- **AND** a failed dismissal remains retryable
