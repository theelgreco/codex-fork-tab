on run argv
  if (count of argv) is not 3 then error "Expected thread ID, working directory, and Codex executable"

  set threadId to item 1 of argv
  set workingDirectory to item 2 of argv
  set codexExecutable to item 3 of argv
  set forkInvocation to quoted form of codexExecutable & " fork " & quoted form of threadId & " -C " & quoted form of workingDirectory
  set forkCommand to "cd " & quoted form of workingDirectory & " && " & forkInvocation & "; status=$?; if [ $status -ne 0 ]; then printf '\\n\\033[31mcodex-fork-tab: fork failed (exit %s)\\033[0m\\n' \"$status\"; printf 'Press Return to close this tab… '; read -r _; fi; exit $status"

  tell application "iTerm2"
    activate
    if (count of windows) is 0 then
      set newWindow to create window with default profile
      tell current session of newWindow to write text forkCommand
    else
      tell current window
        set newTab to create tab with default profile
        tell current session of newTab to write text forkCommand
      end tell
    end if
  end tell
end run
