'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');
const cli = path.join(projectRoot, 'bin', 'codex-fork-tab');
const threadId = '123e4567-e89b-12d3-a456-426614174000';

function executable(file, source) { fs.writeFileSync(file, source, { mode: 0o755 }); }
function run(args = [], env = {}) {
  return spawnSync('bash', [cli, ...args], {
    cwd: projectRoot,
    env: { ...process.env, CODEX_THREAD_ID: '', ...env },
    encoding: 'utf8',
  });
}

test('prints help without requiring a Codex context', () => {
  const result = run(['--help']);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Open an exact fork/);
});

test('prints the release version', () => {
  const result = run(['--version']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.trim(), 'codex-fork-tab 0.3.0');
});

test('rejects a missing thread ID', () => {
  const result = run(['--terminal', 'vscode']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /CODEX_THREAD_ID is unavailable/);
});

test('falls back to environment credentials when the bridge file is malformed', () => {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-fork-tab-test-'));
  const mockBin = path.join(temporaryDirectory, 'bin');
  const curlLog = path.join(temporaryDirectory, 'curl.log');
  const bridgeFile = path.join(temporaryDirectory, 'bridge.env');
  fs.mkdirSync(mockBin);
  fs.writeFileSync(bridgeFile, 'url=not-a-loopback-url\ntoken=bad\n');
  executable(path.join(mockBin, 'uuidgen'), '#!/bin/sh\nprintf "%s\\n" "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"\n');
  executable(path.join(mockBin, 'curl'), '#!/bin/sh\nprintf "%s\\n" "$@" > "$CURL_LOG"\n');

  const result = run(['--terminal', 'vscode'], {
    PATH: `${mockBin}:${process.env.PATH}`,
    CURL_LOG: curlLog,
    CODEX_THREAD_ID: threadId,
    CODEX_FORK_VSCODE_BRIDGE_FILE: bridgeFile,
    CODEX_FORK_VSCODE_BRIDGE_URL: 'http://127.0.0.1:43210',
    CODEX_FORK_VSCODE_BRIDGE_TOKEN: 'a'.repeat(64),
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(curlLog, 'utf8'), /http:\/\/127\.0\.0\.1:43210\/fork/);
});

test('passes positional arguments to the iTerm adapter', () => {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-fork-tab-iterm-'));
  const mockBin = path.join(temporaryDirectory, 'bin');
  const adapterDirectory = path.join(temporaryDirectory, 'lib');
  const osascriptLog = path.join(temporaryDirectory, 'osascript.log');
  fs.mkdirSync(mockBin);
  fs.mkdirSync(adapterDirectory);
  fs.writeFileSync(path.join(adapterDirectory, 'iterm.applescript'), '-- mock\n');
  executable(path.join(mockBin, 'codex'), '#!/bin/sh\nexit 0\n');
  executable(path.join(mockBin, 'osascript'), '#!/bin/sh\nprintf "%s\\n" "$@" > "$OSASCRIPT_LOG"\n');

  const result = run(['--terminal', 'iterm', '--thread-id', threadId, '--cd', temporaryDirectory], {
    PATH: `${mockBin}:${process.env.PATH}`,
    OSASCRIPT_LOG: osascriptLog,
    CODEX_FORK_TAB_LIB_DIR: adapterDirectory,
  });

  assert.equal(result.status, 0, result.stderr);
  const invocation = fs.readFileSync(osascriptLog, 'utf8');
  assert.match(invocation, new RegExp(threadId));
  assert.match(invocation, new RegExp(temporaryDirectory.replaceAll('/', '\\/')));
  assert.doesNotMatch(fs.readFileSync(path.join(projectRoot, 'lib', 'iterm.applescript'), 'utf8'), /&& exec/);
});

test('detects native Terminal.app and invokes its adapter', () => {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-fork-tab-terminal-'));
  const mockBin = path.join(temporaryDirectory, 'bin');
  const adapterDirectory = path.join(temporaryDirectory, 'lib');
  const osascriptLog = path.join(temporaryDirectory, 'osascript.log');
  fs.mkdirSync(mockBin);
  fs.mkdirSync(adapterDirectory);
  fs.writeFileSync(path.join(adapterDirectory, 'terminal.applescript'), '-- mock\n');
  executable(path.join(mockBin, 'codex'), '#!/bin/sh\nexit 0\n');
  executable(path.join(mockBin, 'osascript'), '#!/bin/sh\nprintf "%s\\n" "$@" > "$OSASCRIPT_LOG"\nprintf "%s\\n" "window"\n');

  const result = run(['--thread-id', threadId, '--cd', temporaryDirectory], {
    PATH: `${mockBin}:${process.env.PATH}`,
    TERM_PROGRAM: 'Apple_Terminal',
    OSASCRIPT_LOG: osascriptLog,
    CODEX_FORK_TAB_LIB_DIR: adapterDirectory,
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(osascriptLog, 'utf8'), /terminal\.applescript/);
  assert.match(result.stdout, /new terminal window/);
});

test('installer selects only requested components and uninstaller cleans them up', () => {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-fork-tab-install-'));
  const prefix = path.join(temporaryDirectory, 'prefix');
  const skillRoot = path.join(temporaryDirectory, 'skills');
  const install = spawnSync('bash', [path.join(projectRoot, 'install.sh'), '--prefix', prefix, '--skill-root', skillRoot, '--components', 'terminal,skill'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  assert.equal(install.status, 0, install.stderr);
  assert.equal(fs.statSync(path.join(prefix, 'bin', 'codex-fork-tab')).mode & 0o111, 0o111);
  assert.ok(fs.existsSync(path.join(prefix, 'lib', 'codex-fork-tab', 'terminal.applescript')));
  assert.equal(fs.existsSync(path.join(prefix, 'lib', 'codex-fork-tab', 'iterm.applescript')), false);
  assert.ok(fs.existsSync(path.join(skillRoot, 'fork-tab', 'SKILL.md')));

  const uninstall = spawnSync('bash', [path.join(projectRoot, 'uninstall.sh'), '--prefix', prefix, '--skill-root', skillRoot, '--skip-vscode'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  assert.equal(uninstall.status, 0, uninstall.stderr);
  assert.equal(fs.existsSync(path.join(prefix, 'bin', 'codex-fork-tab')), false);
  assert.equal(fs.existsSync(path.join(skillRoot, 'fork-tab', 'SKILL.md')), false);
});
