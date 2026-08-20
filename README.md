# codex-fork-tab

Open an exact fork of your active Codex CLI chat in a new terminal tab—without leaving the conversation you are in.

![codex-fork-tab demo](demo/codex-fork-tab.gif)

Codex can already fork chats. `codex-fork-tab` adds the missing parallel workflow: the source stays open in one tab while the fork starts beside it with the same history and working directory.

Currently works with VS Code, Terminal.app, and iTerm2—with more terminal integrations being considered.

## Install

Requirements: macOS, [Codex CLI](https://github.com/openai/codex), and VS Code, Terminal.app, or iTerm2.

```bash
git clone https://github.com/theelgreco/codex-fork-tab.git
cd codex-fork-tab
./install.sh
```

For VS Code, reload the window and open a new integrated terminal after installation. Terminal.app requires one-time macOS Accessibility permission so the adapter can invoke **New Tab** and paste the fork command. iTerm2 needs no additional setup.

The installer adds:

- `codex-fork-tab` under `~/.local/bin`
- the `$fork-tab` Codex skill under `~/.codex/skills`
- the authenticated VS Code companion extension, when the `code` command is available
- adapters for Terminal.app and iTerm2

Install only the integrations you use with `--components`. The command-line helper is always installed:

```bash
./install.sh --components vscode,skill
./install.sh --components terminal,skill
./install.sh --components iterm,skill
```

Use `./install.sh --help` to select a different prefix or combine components.

## Use

Ask Codex:

> Fork this chat into a new terminal tab.

The bundled `$fork-tab` skill runs the helper inside the active chat. You can also ask Codex to run `codex-fork-tab` explicitly.

For scripting or troubleshooting:

```bash
codex-fork-tab --help
codex-fork-tab --thread-id <uuid> --terminal iterm
```

## How it works

Codex exposes the active chat as `CODEX_THREAD_ID` to commands it runs. The helper validates that ID and launches:

```text
codex fork <thread-id> -C <working-directory>
```

- **iTerm2:** an AppleScript adapter creates a new tab and starts the fork.
- **Terminal.app:** an AppleScript adapter invokes the native New Tab command and starts the fork. macOS requires one-time Accessibility permission for this UI automation.
- **VS Code:** a loopback-only bridge asks the owning VS Code window to create an integrated terminal.

The VS Code bridge uses a fresh 256-bit bearer token for each activation, stores connection details with owner-only permissions, validates all request fields, limits request size, and deduplicates retries.

## Support

| Environment | Status |
| --- | --- |
| VS Code integrated terminal on macOS | Supported |
| Terminal.app on macOS | Supported (one-time Accessibility permission) |
| iTerm2 on macOS | Supported |
| Other terminal emulators | Not yet supported |
| Linux and Windows | Not yet supported |

## Develop

```bash
npm --prefix editors/vscode install
npm run check
npm test
npm run package:vscode
```

The project uses Node's built-in test runner. The VS Code extension has no runtime dependencies.

## Uninstall

```bash
./uninstall.sh
```

## License

MIT. This is an independent community project and is not affiliated with or endorsed by OpenAI.
