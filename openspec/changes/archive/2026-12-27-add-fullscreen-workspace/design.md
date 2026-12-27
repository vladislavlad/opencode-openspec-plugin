## Context

The existing V2 sidebar owns the project read loop and submission guards. The Review panel currently receives a one-time snapshot.

## Goals / Non-Goals

Keep the quick sidebar and provide a wider inspection surface using native session slots. Do not shell out, modify specs directly or add background archive scans.

## Decisions

- Share one Solid model per session and project across both views. Each slot renders its own layout and owns its input bindings.
- Keep the original spec text from the existing read. Compare only expanded requirements against the selected capability. Archive entries have no trustworthy previous baseline.
- Use two panes on wide terminals and a navigation switch at small widths. Keep workflow actions on the existing transport.
- Reuse the action gate's session activity signal. Read context from the latest measured assistant message in the host store after compaction and before any undo boundary. Match the model by provider and ID.
- Use a shared command editor with the existing submission path. Reply to a session form by ID through the host store. Leave permissions, complex forms and full history in chat.

- Use the explicit `[~]` task marker for progress independently of agent activity. Use one animation timer per visible task list with such markers. Keep the existing project poll and completion rules. The agent updates the file through Apply.
- Use OpenCode theme roles across both views. The accent identifies navigation and headings. The interactive hue identifies editing and setup. Success marks progress, Apply and Archive. Warning marks active work and cautions. Error marks failures and destructive actions. Preserve agent colors and diff tokens supplied by the host.

## Risks / Trade-offs

A marker can outlive an interrupted turn. The spinner shows the recorded task state. The session panel reports actual agent activity separately. Archive views freeze the indicator.

A panel can replace the sidebar during a session. Defer disposal through a slot handoff and release orphaned polls. Ignore late reads. Bound comparison work and make unavailable comparisons visible.
