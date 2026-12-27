import type { Context } from "@opencode/plugin/tui/context"
import { localRoot, removeLocal } from "./local-fs"
import { ROOT } from "./openspec"
import { sendPrompt } from "./send-prompt"

// Return true once the directory is removed locally. The agent fallback may need another turn.
export async function deleteChange(api: Context, name: string, allowAction: () => boolean): Promise<boolean> {
  if (!allowAction()) return false
  const dir = await localRoot(api)
  // Resolving the directory yields to the host; the session may have started a turn meanwhile.
  if (!allowAction()) return false
  if (dir && await removeLocal(dir, `${ROOT}/changes/${name}`)) return true
  if (allowAction()) await sendPrompt(api, `delete openspec change ${name}`)
  return false
}
