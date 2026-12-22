<h1 align="center"><img src="apps/apple/Branding/AppIcon.png" width="48" alt="" valign="middle"> Uriel</h1>

<p align="center"><strong>Run AI coding agents as a team on your Mac.</strong></p>

<p align="center">
  <a href="#build-on-apple-silicon"><strong>Build for macOS</strong></a> ·
  <a href="apps/apple/README.md">Build for iOS</a> ·
  <a href="https://github.com/PirateKing44/Uriel-OSS/archive/refs/heads/main.zip">Download source</a> ·
  <a href="#how-uriel-runs-locally">Architecture</a> ·
  <a href="#start-with-limited-access">Security</a> ·
  <a href="THIRD_PARTY_NOTICES.md">Licenses</a>
</p>

Uriel is an open-source Mac app for **Codex, Claude Code, Gemini CLI and OpenCode**. Pick a [model for each chat](#switch-models-mid-chat) or put several agents on one team. [Link Hermes](#control-hermes-from-your-mac-and-iphone) to see scheduled work and review commands from your Mac or iPhone.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board-dark.png">
  <img src="docs/images/board.png" alt="The Calendar team in Uriel for macOS. Codex, Claude Code and Gemini CLI share messages and track three tasks on the team board." width="100%">
</picture>

<sub>Screenshots use sample projects, chats and model lists. Uriel is a source preview. A signed Mac installer and public TestFlight link are pending verification.</sub>

## Put three agents on the same bug

A calendar app sends two reminders when you move a meeting. Ask Codex to lead the fix with **GPT-6.3 Astra**. Have Claude Code trace the extra alert with **Claude Opus 5.5** while Gemini CLI writes a test to catch it.

To build a multi-agent team, click **+** next to a project and choose **New team**. Pick a model for each member and click the crown to choose the lead. The lead assigns tasks and brings the results back to you. Open **Board** to see who’s working on what and read the messages they send each other.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/team-dark.png">
  <img src="docs/images/team.png" alt="New Team in Orbit with GPT-6.3 Astra as the Codex lead, Claude Opus 5.5 in Claude Code and Gemini 4 Neon in Gemini CLI." width="100%">
</picture>

**Run agents in parallel with Git worktrees.** With **Worktree** on, each teammate gets its own branch and working directory. Review the changes before you merge. Turn it off when you want the team to share a folder.

## Switch models mid-chat

Click the model name below your message. In this Codex chat, you can switch from **GPT-6.3 Astra** to **GPT-6.2 Sol** or **GPT-6 Luna**. For a tricky bug, try raising the thinking level. The models and controls you see depend on your agent and account.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/models-dark.png">
    <img src="docs/images/models.png" alt="Codex model menu with GPT-6.3 Astra selected, two other models, Thinking Level and Fast controls." width="480">
  </picture>
</p>

To try a different agent, start a new chat in the same project. Your first chat stays where you left it.

## Bring your own models to New Chat

Ask for a launch plan, a draft or a second opinion on your project notes. Open **New Chat**, choose a project and select **Uriel CLI**. The model menu groups your choices by provider.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/composer-dark.png">
  <img src="docs/images/composer.png" alt="New Chat with a launch plan prompt. The model menu lists two local Qwen variants alongside Claude Opus 5.5 and GPT-6.3 Astra." width="100%">
</picture>

Add a provider in **Settings → Model** to use your own endpoint. Here, a local server offers two community variants of Qwen3.8 27B, **Abliterated** and **Uncensored**. You supply the models and choose which ones to show.

## Control Hermes from your Mac and iPhone

Already running [Hermes Agent](https://hermes-agent.nousresearch.com/) on your Mac? The host owner can turn on **Settings → System → Link Hermes**. Open **Hermes** in the sidebar to see your agents alongside your projects.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-link-dark.png">
  <img src="docs/images/hermes-link.png" alt="The Link Hermes switch turned on in System settings." width="100%">
</picture>

**Find the work that needs you.** Pick a profile to see its chats and scheduled jobs. The morning build check is still running. Hermes needs your approval to preview the release notes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-profiles-dark.png">
  <img src="docs/images/hermes-profiles.png" alt="Release, Research, Support and Docs profiles. Release shows a waiting thread, chats from the CLI and Telegram, and two scheduled jobs." width="100%">
</picture>

**Check the command before it runs.** Open the thread to read the draft and see why Hermes wants to run `pnpm docs:preview`. Allow it once, grant access for the session or deny the request.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-thread-dark.png">
  <img src="docs/images/hermes-thread.png" alt="Hermes drafts the Orbit release notes and asks for permission to preview the docs. The request offers Allow once, Allow for this session and Deny." width="100%">
</picture>

**Away from your Mac?** Open Hermes in the iOS app to see what’s waiting. Here, Hermes asks before it ships a booking fix. Read the Git command and tap **Allow once** or **Deny**.

<p align="center">
  <img src="docs/images/iphone-hermes.png" width="300" alt="Hermes on iPhone showing a booking widget fix that needs a decision.">
  <img src="docs/images/iphone-hermes-approval.png" width="300" alt="The booking fix thread on iPhone with the proposed deployment command and options to allow or deny it.">
</p>

## Keep each project where you put it

Each project starts with a folder on your Mac. Use the **+** next to its name to start a chat or a team in that folder. Expand the project to find your recent chats by name and agent icon.

New projects go to the top of the **Projects** list. Pin the ones you use most and drag the rest into place. New replies won’t shuffle the list.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/mac-dark.png">
  <img src="docs/images/mac.png" alt="Orbit pinned above Field Notes and Atlas in the Mac sidebar. The Double reminders chat shows the fix and three test cases." width="100%">
</picture>

## Approve a test run from your iPhone

Run the [self-hosted server](#set-up-a-host) on your Mac and connect the native iOS app. Open **Activity** to see which projects need you. Read the command, then tap **Allow once** or **Decline**.

<p align="center">
  <img src="docs/images/iphone-activity.png" width="300" alt="iPhone Activity showing a request to run the reminder tests and two other tasks in progress">
  <img src="docs/images/iphone-chat.png" width="300" alt="The Orbit chat on iPhone with a follow-up test for a meeting that moves twice">
</p>

Think of a case you missed? Open the same chat on your phone and ask for one more test. Your Mac runs the tests and keeps your agent logins. You can also [connect from a browser or another Mac](#connect-another-device).

## How Uriel runs locally

**Your Mac runs the agents.** Open the desktop app and it starts a local service. Uriel saves chat history in a SQLite database on your Mac. Agents work in your project folder, where you can inspect the changes and run the tests. You can start with one Mac and no remote access.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/local-architecture-mobile-dark.png">
  <source media="(max-width: 600px)" srcset="docs/images/local-architecture-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/local-architecture-dark.png">
  <img src="docs/images/local-architecture.png" width="100%" alt="On the Mac, Uriel stores chat history in SQLite and runs agents that edit project files. With a cloud model, prompts and context travel to the provider.">
</picture>

**What leaves your Mac?** If you use a cloud model, its provider receives the prompt and the context your agent sends. That can include code, logs and command output. A model running on your Mac can process requests locally. Tools, plugins and integrations can still contact other services.

## Choose how to run Uriel

For one Mac, [build the desktop app](#build-on-apple-silicon). To share chats across devices, [set up the standalone host](#set-up-a-host) on the Mac with your projects. Connect each device to that host. The desktop app’s local database is separate.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/private-access-mobile-dark.png">
  <source media="(max-width: 600px)" srcset="docs/images/private-access-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/private-access-dark.png">
  <img src="docs/images/private-access.png" width="100%" alt="An iPhone connects over HTTPS to Tailscale Serve on the Mac. Serve forwards requests to the Uriel host on 127.0.0.1 port 25808. Uriel requires sign-in.">
</picture>

**Keep the host private.** In this setup, [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) handles HTTPS. The Uriel host listens only on the Mac’s loopback address. Limit network access to trusted devices and set a unique host password. Keep the Mac awake while you [work remotely](#connect-another-device).

**Keep model keys off your phone.** Sign in to your Uriel host. The iOS app saves its session token in the device Keychain and uses it only for that host. Your agent logins stay on the Mac.

## Start with limited access

1. **Use a separate Mac account.** Create a [standard user](https://support.apple.com/guide/mac-help/add-a-user-or-group-mchl3e281fc9/mac) and start with a test project. Keep private keys and production credentials out of that account.
2. **Review commands before granting access.** When your agent offers a choice, use a mode that asks for approval. Check the command and folder, then use **Allow once** for a single action. Agents can use the files and tools their Mac account can reach. A Git worktree separates edits but does not restrict access.
3. **Add integrations as needed.** Leave Hermes off until you need it. For viewing only, start the host with `AION_HERMES_MODE=read_only` before linking Hermes. The [optional MCP connector](scripts/uriel-control/README.md) starts with read-only tools.

**Check your setup.** The [host smoke test](scripts/smoke-host.py) in the build steps creates a disposable account. It checks that the host denies access to account details before sign-in and after logout, and returns them while signed in. See the [security guide](SECURITY.md) for the limits of each control and how to report an issue.

## Build on Apple silicon

Install Xcode 26 and its command-line tools, Rust through rustup, Node.js 22.17 or later, Bun 1.3.14 and Python 3. The Rust workspace pins its toolchain. Use a clean checkout with no local secrets or signing files. Builds download dependencies and a managed Node runtime. Sign in to your preferred supported agent on the host separately.

For a development build, run the following from the repository root. The scan list stays outside the source tree. Add any personal machine names, domains and directory prefixes you want to check, one per line.

```zsh
umask 077
work="$(mktemp -d)"
printf '%s\n' "$HOME" "$(hostname)" > "$work/private-markers"
export URIELOSS_PRIVATE_IDENTIFIER_FILE="$work/private-markers"
export URIELOSS_VERSION=0.1.0
export URIELOSS_MAC_SIGN_IDENTITY=-
./scripts/build-macos-public.sh "$work/release"
python3 scripts/smoke-host.py "$work/release/host"
```

Open `$work/release/Uriel.app` for local use. An ad-hoc build is for your own development Mac. Keep any existing Uriel installation separate. Never disable Gatekeeper to run someone else’s build.

## Set up a host

Place the entire built `host` directory in a permanent location. Run these commands from that directory on a clean Mac account. The first command initializes the built-in admin password with a hidden prompt. Use a new, unique password. Choose a fresh data directory and keep it out of cloud sync and Git.

```zsh
umask 077
data="$HOME/Library/Application Support/Uriel OSS/Host"
mkdir -p "$data"
./bundled-aioncore/darwin-arm64/aioncore --data-dir "$data" user set-password
./aionui-web start --data-dir "$data" --no-open --port 25808
```

Open [the local host](http://127.0.0.1:25808) and sign in as `admin`. Create a project and confirm a chat works before enabling remote access. Stop the foreground process with Control-C.

For automatic startup after login, run `./aionui-web install-service --data-dir "$data"` from the permanent host folder. Check it with `./aionui-web service-status`. Run `./aionui-web uninstall-service` to remove the service. Your data remains in the directory above. Keep an offline backup before upgrading. Stop the service before replacing files or restoring data.

## Connect another device

Keep the host bound to loopback. Put an HTTPS endpoint on a private network you control in front of it, with WebSocket support. For example, with Tailscale installed on your own devices, use [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) to proxy to `http://127.0.0.1:25808`. Limit access to the devices that need it. Avoid public tunnels and router port forwarding. For HTTPS-only deployments, run the foreground host with `AIONUI_HTTPS=true` and access it via HTTPS.

Enter your own HTTPS URL in the iOS setup screen. To use another Mac as a remote client, launch its app executable with `--connect https://your-host.example.com`, replacing the example with your private URL. Recheck the address before entering your password. The app does not need your agent provider keys on the phone. Automatic desktop updates from a paired host require explicit opt-in. Use reviewed manual releases by default.

## Contribute

See [the contribution guide](CONTRIBUTING.md). The project is based on [AionUi](https://github.com/iOfficeAI/AionUi) and [AionCore](https://github.com/iOfficeAI/AionCore). See the [Apache 2.0 license](LICENSE), [NOTICE](NOTICE) and [third-party notices](THIRD_PARTY_NOTICES.md). External products, trademarks and services retain their own terms.
