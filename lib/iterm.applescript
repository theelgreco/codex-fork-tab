on run argv
  if (count of argv) is not 3 then error "Expected thread ID, working directory, and Codex executable"

  set threadId to item 1 of argv
  set workingDirectory to item 2 of argv
  set codexExecutable to item 3 of argv
  set forkCommand to "cd " & quoted form of workingDirectory & " && exec " & quoted form of codexExecutable & " fork " & quoted form of threadId & " -C " & quoted form of workingDirectory

  tell application "iTerm2"
    activate
    if (count of windows) is 0 then
      create window with default profile command forkCommand
    else
      tell current window
        create tab with default profile command forkCommand
      end tell
    end if
  end tell
end run
