# Contributing

Issues and focused pull requests are welcome. Please include the terminal, operating system, Codex version, and reproduction steps for behavioral changes.

Before submitting code, run:

```bash
npm run check
npm test
```

New terminal adapters should pass arguments without constructing unquoted shell commands and should include an automated test where practical.
