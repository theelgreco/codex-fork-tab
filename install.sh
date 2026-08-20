#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
install_prefix="${HOME}/.local"
skill_root="${CODEX_HOME:-${HOME}/.codex}/skills"
install_vscode=1
install_skill=1
install_iterm=1
install_terminal=1

usage() {
  cat <<'EOF'
Usage: ./install.sh [OPTIONS]

  --prefix PATH       Installation prefix (default: ~/.local)
  --skill-root PATH   Parent directory for the Codex skill
  --components LIST   Comma-separated: vscode,iterm,terminal,skill (default: all)
  --skip-vscode       Do not install the VS Code companion extension
  --skip-skill        Do not install the Codex skill
  -h, --help          Show this help
EOF
}

while (($#)); do
  case "$1" in
    --prefix) (($# >= 2)) || { printf '%s\n' '--prefix requires a value' >&2; exit 1; }; install_prefix="$2"; shift 2 ;;
    --skill-root) (($# >= 2)) || { printf '%s\n' '--skill-root requires a value' >&2; exit 1; }; skill_root="$2"; shift 2 ;;
    --components)
      (($# >= 2)) || { printf '%s\n' '--components requires a value' >&2; exit 1; }
      install_vscode=0
      install_skill=0
      install_iterm=0
      install_terminal=0
      IFS=',' read -r -a requested_components <<< "$2"
      for component in "${requested_components[@]}"; do
        case "${component}" in
          all) install_vscode=1; install_skill=1; install_iterm=1; install_terminal=1 ;;
          vscode) install_vscode=1 ;;
          iterm) install_iterm=1 ;;
          terminal) install_terminal=1 ;;
          skill) install_skill=1 ;;
          none|'') ;;
          *) printf 'Unknown component: %s\n' "${component}" >&2; exit 1 ;;
        esac
      done
      shift 2
      ;;
    --skip-vscode) install_vscode=0; shift ;;
    --skip-skill) install_skill=0; shift ;;
    -h|--help) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; exit 1 ;;
  esac
done

mkdir -p "${install_prefix}/bin"
install -m 0755 "${project_root}/bin/codex-fork-tab" "${install_prefix}/bin/codex-fork-tab"
printf 'Installed command: %s\n' "${install_prefix}/bin/codex-fork-tab"

if ((install_iterm || install_terminal)); then
  mkdir -p "${install_prefix}/lib/codex-fork-tab"
fi
if ((install_iterm)); then
  install -m 0644 "${project_root}/lib/iterm.applescript" "${install_prefix}/lib/codex-fork-tab/iterm.applescript"
  printf 'Installed adapter: %s\n' 'iTerm2'
fi
if ((install_terminal)); then
  install -m 0644 "${project_root}/lib/terminal.applescript" "${install_prefix}/lib/codex-fork-tab/terminal.applescript"
  printf 'Installed adapter: %s\n' 'Terminal.app'
fi

if ((install_skill)); then
  mkdir -p "${skill_root}/fork-tab/agents"
  install -m 0644 "${project_root}/skills/fork-tab/SKILL.md" "${skill_root}/fork-tab/SKILL.md"
  install -m 0644 "${project_root}/skills/fork-tab/agents/openai.yaml" "${skill_root}/fork-tab/agents/openai.yaml"
  printf 'Installed skill:   %s\n' "${skill_root}/fork-tab"
fi

if ((install_vscode)); then
  if ! command -v code >/dev/null 2>&1; then
    printf '%s\n' 'Skipped VS Code extension: code command not found.'
  elif [[ ! -f "${project_root}/dist/codex-fork-tab.vsix" ]]; then
    printf '%s\n' 'Skipped VS Code extension: dist/codex-fork-tab.vsix is missing.'
    printf '%s\n' 'Run npm run package:vscode, then rerun this installer.'
  else
    code --install-extension "${project_root}/dist/codex-fork-tab.vsix" --force
  fi
fi

case ":${PATH}:" in
  *":${install_prefix}/bin:"*) ;;
  *) printf 'Add %s/bin to PATH, then restart your shell.\n' "${install_prefix}" ;;
esac
printf '%s\n' 'Done. In Codex, ask: “Fork this chat into a new terminal tab.”'
