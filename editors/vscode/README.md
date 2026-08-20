# Codex Fork Tab for VS Code

Companion extension for [`codex-fork-tab`](https://github.com/theelgreco/codex-fork-tab). It routes authenticated requests from a Codex CLI chat to the VS Code window that owns its integrated terminal.

The extension listens only on `127.0.0.1`, uses a fresh 256-bit bearer token on every activation, and validates every request before creating a terminal.

Install the complete project rather than this extension alone; the command-line helper is required.
