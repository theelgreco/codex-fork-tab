# codex-fork-tab

Open an exact fork of your active Codex CLI chat in a new terminal tab—without leaving the conversation you are in.

![codex-fork-tab demo](demo/codex-fork-tab.gif)

Codex can already fork chats. `codex-fork-tab` adds the missing parallel workflow: the source stays open in one tab while the fork starts beside it with the same history and working directory.

## Install

Requirements: macOS, [Codex CLI](https://github.com/openai/codex), and either VS Code or iTerm2.

```bash
git clone https://github.com/theelgreco/codex-fork-tab.git
cd codex-fork-tab
./install.sh
```

For VS Code, reload the window and open a new integrated terminal after installation. iTerm2 needs no companion extension.

The installer adds:

- `codex-fork-tab` under `~/.local/bin`
- the `$fork-tab` Codex skill under `~/.codex/skills`
- the authenticated VS Code companion extension, when the `code` command is available

Use `./install.sh --help` to select a different prefix or skip optional components.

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
- **VS Code:** a loopback-only bridge asks the owning VS Code window to create an integrated terminal.

The VS Code bridge uses a fresh 256-bit bearer token for each activation, stores connection details with owner-only permissions, validates all request fields, limits request size, and deduplicates retries.

## Support

| Environment | Status |
| --- | --- |
| VS Code integrated terminal on macOS | Supported |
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
