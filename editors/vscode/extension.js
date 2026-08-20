'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const { startBridge } = require('./bridge');

const BRIDGE_URL_VARIABLE = 'CODEX_FORK_VSCODE_BRIDGE_URL';
const BRIDGE_TOKEN_VARIABLE = 'CODEX_FORK_VSCODE_BRIDGE_TOKEN';
const BRIDGE_FILE_VARIABLE = 'CODEX_FORK_VSCODE_BRIDGE_FILE';

function quoteForPosixShell(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function badRequest(message) {
  return Object.assign(new Error(message), { statusCode: 400 });
}

function resolveWorkingDirectory(cwd) {
  try {
    const resolved = fs.realpathSync(cwd);
    if (!fs.statSync(resolved).isDirectory()) throw badRequest('cwd is not a directory');
    return resolved;
  } catch (error) {
    if (error.statusCode === 400) throw error;
    throw badRequest('cwd does not exist or cannot be read');
  }
}

async function activate(context) {
  const bridgeToken = crypto.randomBytes(32).toString('hex');
  const bridge = await startBridge({
    token: bridgeToken,
    onFork: async ({ threadId, cwd }) => {
      const workingDirectory = resolveWorkingDirectory(cwd);
      const folderName = path.basename(workingDirectory) || workingDirectory;
      const configuredCodexPath = vscode.workspace
        .getConfiguration('codexForkTab')
        .get('codexPath', 'codex');
      const terminal = vscode.window.createTerminal({
        name: `Codex fork: ${folderName}`,
        cwd: workingDirectory,
        iconPath: new vscode.ThemeIcon('git-branch'),
        isTransient: false,
      });

      terminal.show(false);
      terminal.sendText(
        `${quoteForPosixShell(configuredCodexPath)} fork ${threadId} -C ${quoteForPosixShell(workingDirectory)}`,
        true,
      );
    },
  });

  const storageDirectory = context.storageUri?.fsPath
    || path.join(context.globalStorageUri.fsPath, `window-${process.pid}`);
  fs.mkdirSync(storageDirectory, { recursive: true, mode: 0o700 });
  const bridgeFile = path.join(storageDirectory, 'bridge.env');
  const temporaryBridgeFile = `${bridgeFile}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryBridgeFile, `url=${bridge.url}\ntoken=${bridge.token}\n`, { mode: 0o600 });
  fs.renameSync(temporaryBridgeFile, bridgeFile);
  fs.chmodSync(bridgeFile, 0o600);

  const environment = context.environmentVariableCollection;
  environment.persistent = false;
  environment.description = 'Routes codex-fork-tab requests to this VS Code window.';
  const mutationOptions = { applyAtProcessCreation: true, applyAtShellIntegration: true };
  environment.replace(BRIDGE_URL_VARIABLE, bridge.url, mutationOptions);
  environment.replace(BRIDGE_TOKEN_VARIABLE, bridge.token, mutationOptions);
  environment.replace(BRIDGE_FILE_VARIABLE, bridgeFile, mutationOptions);

  context.subscriptions.push({
    dispose: () => {
      environment.delete(BRIDGE_URL_VARIABLE);
      environment.delete(BRIDGE_TOKEN_VARIABLE);
      environment.delete(BRIDGE_FILE_VARIABLE);
      try { fs.unlinkSync(bridgeFile); } catch (error) {
        if (error.code !== 'ENOENT') console.error(error);
      }
      void bridge.close();
    },
  });
}

function deactivate() {}

module.exports = { activate, deactivate, quoteForPosixShell, resolveWorkingDirectory };
