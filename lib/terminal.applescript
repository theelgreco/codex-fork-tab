on run argv
  if (count of argv) is not 3 then error "Expected thread ID, working directory, and Codex executable"

  set threadId to item 1 of argv
  set workingDirectory to item 2 of argv
  set codexExecutable to item 3 of argv
  set forkInvocation to quoted form of codexExecutable & " fork " & quoted form of threadId & " -C " & quoted form of workingDirectory
  set forkCommand to "cd " & quoted form of workingDirectory & " && " & forkInvocation & "; status=$?; if [ $status -ne 0 ]; then printf '\\n\\033[31mcodex-fork-tab: fork failed (exit %s)\\033[0m\\n' \"$status\"; printf 'Press Return to close this terminal… '; read -r _; fi; exit $status"

  tell application "Terminal"
    set hadWindow to (count of windows) > 0
    activate
  end tell

  set savedClipboard to the clipboard
  try
    set the clipboard to forkCommand
    tell application "System Events"
      tell process "Terminal"
        if hadWindow then
          click menu item "New Tab" of menu "Shell" of menu bar item "Shell" of menu bar 1
          set launchSurface to "tab"
        else
          click menu item "New Window" of menu "Shell" of menu bar item "Shell" of menu bar 1
          set launchSurface to "window"
        end if
        delay 0.25
        keystroke "v" using command down
        key code 36
      end tell
    end tell
    delay 0.1
    set the clipboard to savedClipboard
    return launchSurface
  on error errorMessage number errorNumber
    set the clipboard to savedClipboard
    error "Terminal tab automation needs macOS Accessibility permission: " & errorMessage number errorNumber
  end try
end run
