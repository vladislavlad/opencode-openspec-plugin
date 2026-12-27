// The agent has the project shell. Never interpolate arbitrary directory names into its command.
export function validArchiveName(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) && name !== "archive"
}

export function archivePrompt(name: string, workflow: string): string {
  if (!validArchiveName(name)) {
    throw new Error("Select one valid OpenSpec change to archive.")
  }
  return [
    `Archive only ${name}. Before any sync, write or archive, run \`openspec validate ${name} --strict --type change\` in this project.`,
    "Proceed only on success with all tasks complete. If validation fails, the CLI is unavailable, or the target is ambiguous, stop, report the blocker and leave files unchanged. Revalidate if the inputs change.",
    "Only after this check, follow the workflow below for that same change.",
    "After syncing, strictly validate each affected main spec with openspec validate <id> --type spec --strict. If it fails, stop and report the failure and whether the change already moved.",
    "",
    workflow,
  ].join("\n")
}
