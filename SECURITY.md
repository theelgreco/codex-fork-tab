# Security

Please report security issues privately through GitHub's **Report a vulnerability** flow rather than opening a public issue.

The VS Code companion listens only on `127.0.0.1` and authenticates requests with a fresh random bearer token. Treat bridge environment variables and the generated `bridge.env` file as sensitive local process data.
