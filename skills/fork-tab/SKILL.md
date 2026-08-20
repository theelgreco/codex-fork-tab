---
name: fork-tab
description: Open an exact fork of the active Codex CLI chat in a new terminal tab while leaving the source chat open. Use when the user asks to fork, branch, duplicate, or continue the current Codex conversation in another terminal, including phrases such as “fork this into a new tab” or “open a parallel copy of this chat.”
---

# Fork the active chat into a new tab

Run `codex-fork-tab` in the current working directory. The command reads the active thread ID from the `CODEX_THREAD_ID` environment variable injected into Codex shell commands.

Do not ask the user to copy a thread ID. Do not run `codex fork` in the current terminal: the helper routes the fork to the terminal application and preserves the source chat.

If the command succeeds, tell the user the fork is open. If it reports that the command is missing, direct the user to install `codex-fork-tab`. If it reports that the terminal or VS Code bridge is unavailable, preserve the exact remediation from the command output.
