#!/usr/bin/env bash
set -euo pipefail

install_prefix="${HOME}/.local"
skill_root="${CODEX_HOME:-${HOME}/.codex}/skills"
uninstall_vscode=1

while (($#)); do
  case "$1" in
    --prefix) (($# >= 2)) || { printf '%s\n' '--prefix requires a value' >&2; exit 1; }; install_prefix="$2"; shift 2 ;;
    --skill-root) (($# >= 2)) || { printf '%s\n' '--skill-root requires a value' >&2; exit 1; }; skill_root="$2"; shift 2 ;;
    --skip-vscode) uninstall_vscode=0; shift ;;
    *) printf 'Unknown option: %s\n' "$1" >&2; exit 1 ;;
  esac
done

command_path="${install_prefix}/bin/codex-fork-tab"
adapter_path="${install_prefix}/lib/codex-fork-tab/iterm.applescript"
terminal_adapter_path="${install_prefix}/lib/codex-fork-tab/terminal.applescript"
skill_file="${skill_root}/fork-tab/SKILL.md"
skill_metadata="${skill_root}/fork-tab/agents/openai.yaml"

[[ ! -f "${command_path}" ]] || rm "${command_path}"
[[ ! -f "${adapter_path}" ]] || rm "${adapter_path}"
[[ ! -f "${terminal_adapter_path}" ]] || rm "${terminal_adapter_path}"
[[ ! -f "${skill_file}" ]] || rm "${skill_file}"
[[ ! -f "${skill_metadata}" ]] || rm "${skill_metadata}"
rmdir "${install_prefix}/lib/codex-fork-tab" 2>/dev/null || true
rmdir "${skill_root}/fork-tab/agents" 2>/dev/null || true
rmdir "${skill_root}/fork-tab" 2>/dev/null || true

if ((uninstall_vscode)) && command -v code >/dev/null 2>&1; then
  code --uninstall-extension stelioskakoliris.codex-fork-tab >/dev/null 2>&1 || true
fi
printf '%s\n' 'codex-fork-tab was removed.'
