# Reporting security issues

Use **Security → Report a vulnerability** on the Uriel Harness repository when available. If the button is unavailable, open a public issue asking for a private contact channel without sharing any details. Never include hostnames, screenshots of real accounts, logs, credentials or reproduction steps in a public issue.

Include the version, operating system, affected feature, expected behavior and impact in your private report. Use a disposable local account and synthetic data. Only test systems that you control.

## Trust boundaries and data flow

See the [architecture diagrams](README.md#how-uriel-runs-locally) for the local and remote paths.

- **Desktop app.** The [Mac app](apps/aionui/packages/desktop/src/index.ts) starts an [embedded backend](apps/aionui/packages/web-host/src/backend-launcher.ts) in local mode. It relies on access to your Mac session and skips the standalone host login. Keep this service private to the Mac. Treat the [SQLite database](services/aioncore/crates/aionui-db/src/database.rs), logs and backups as sensitive.
- **Standalone host.** The [web host](apps/aionui/packages/web-host/src/index.ts) enables authentication. The [service installer](scripts/install-macos-host.sh) leaves the listener on loopback. Other processes on the Mac can reach that address. For remote use, restrict the HTTPS proxy to trusted devices and require the host login. Never proxy the embedded desktop backend.
- **iPhone and iPad.** The [native app](apps/apple/README.md) stores a [device-only Keychain token](apps/apple/App/KeychainTokenStore.swift) [bound to the issuing host](apps/apple/Sources/CommandCenterCore/HostCredential.swift). A signed-in device can display chat content and download temporary copies of files. Protect the device and any copies you share.
- **Models and tools.** A local chat database does not make inference private. A cloud provider can receive prompts, file excerpts and tool output. Check which endpoint your agent uses and what its tools can send. A local model does not disable network access for other tools.
- **Hermes and MCP.** When linked, Hermes defaults to full control. For viewing only, set [`AION_HERMES_MODE=read_only`](services/aioncore/crates/aionui-hermes/src/domain.rs) on the host process. This limits actions through Uriel and leaves independent Hermes jobs running. The [MCP connector](scripts/uriel-control/README.md) requires [`--write`](scripts/uriel-control/cli.js) for write tools. Its [optional HTTP listener](scripts/uriel-control/mcp.js) binds to loopback and requires a separate bearer token. Read-only access can still reveal sensitive data.

## Operating a host

Use a dedicated macOS account and grant access only to the projects you intend to share. Agents can run commands with that account’s permissions. Review access requests, especially for shell, file operations, connectors and merges. Treat project instructions, extensions and third-party skills as executable code. Keep unrestricted execution disabled unless you understand the consequences.

Start on loopback. Put remote access behind an authenticated private network and HTTPS. Do not forward the HTTP port from the internet. Use a unique host password. If a device or token is lost, change the host password and revoke active sessions. Remove access to the device from your private network.

## Maintainers

Review the exact source and dependencies before running a release build. Run pull requests on isolated GitHub-hosted runners only. Keep the signing account, Apple API keys and deployment hosts separate from pull-request jobs. Never grant a public workflow access to an operator machine. Review edits to workflows and the secret-scan baseline independently. Distribute only artifacts matched to a reviewed commit and verified with the platform’s signature checks.
