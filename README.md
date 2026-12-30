<h1 align="center"><img src="apps/apple/Branding/AppIcon.png" width="48" alt="" valign="middle"> Uriel Harness</h1>

<p align="center"><strong>Build and manage your AI agents and projects with multiple models.</strong></p>

<p align="center">
  <a href="#build-on-apple-silicon"><strong>Build for macOS</strong></a> ·
  <a href="https://github.com/PirateKing44/Uriel-Harness/archive/refs/heads/main.zip">Download source</a> ·
  <a href="#build-your-own-agents">Agents</a> ·
  <a href="#what-you-can-do">Features</a> ·
  <a href="#manage-your-projects-from-your-iphone">iPhone</a> ·
  <a href="#control-hermes-from-your-mac-and-iphone">Hermes</a> ·
  <a href="#how-uriel-runs-locally">Architecture</a> ·
  <a href="#start-with-limited-access">Security</a>
</p>

**Uriel Harness is an open-source workspace for builders.** Use GPT, Claude, Gemini and local models across your projects. Give each agent its own instructions and tools. Run your team on your Mac and check in from your iPhone.

Building a booking page? Let Codex design the form, Claude Code connect your calendar and Gemini CLI draft the confirmation email. Pick a different model for each one.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/team-dark.png">
  <img src="docs/images/team.png" alt="New Team in Orbit with GPT-6.3 Astra as the Codex lead, Claude Opus 5.5 in Claude Code and Gemini 4 Neon in Gemini CLI." width="100%">
</picture>

<sub>The Booking team in Orbit. Screenshots use sample projects, chats and model lists.</sub>

**[Build Uriel on your Mac](#build-on-apple-silicon)** with your own agents and accounts. This source preview includes the Mac app, web host, iPhone and iPad client, and a command-line connector. Model providers may charge for use. There’s no signed Mac download or public TestFlight link yet.

## Build your own agents

How often do you give an agent the same instructions when you start a project? Save them once in a custom assistant.

Open **Settings → Assistants → Create Assistant**. Choose an agent and write its rules. Add skills if the agent supports them. For example, give a launch writer these instructions.

> Read the project notes and draft an email for our first ten users. Lead with what they can do today. Leave out features we haven’t shipped. End with one thing to try.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/assistants-dark.png">
  <img src="docs/images/assistants.png" alt="My Assistants shows a launch writer, a product planner and a research partner, each with its own agent and instructions." width="100%">
</picture>

Enable the writer and you can use it in a chat, add it to a team or give it a weekly task. Keep a planner and a research partner on hand for your next project.

## Choose a model for each teammate

Click **+** next to a project and choose **New Team**. Add your agents and pick a model for each. Click the crown to choose who leads. In the example above, Codex leads with GPT-6.3 Astra. Its teammates use Claude Opus 5.5 and Gemini 4 Neon.

Send the lead a brief like this.

> Build a page where guests can book time without an account. Claude, get the open slots from my calendar. Gemini, write the confirmation email. Codex, connect the form to the calendar and show me a preview.

Open **Board** to see who owns each task. Filter by teammate to read what they’ve shared. When Gemini needs a sample booking for the email, it can ask Claude directly.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board-dark.png">
  <img src="docs/images/board.png" alt="The Booking team in Uriel for macOS. Codex, Claude Code and Gemini CLI share messages and track three tasks on the team board." width="100%">
</picture>

**Want to try two designs at once?** Turn on **Worktree** when you set up the team in a Git repo. Each agent gets its own branch and folder. Open **Worktrees → View changes** to compare their work and choose what to merge.

## Manage several projects at once

Each project starts with a folder on your Mac. Pin the ones you use most. Open separate chats for your booking page, calendar and launch copy. Each chat keeps its own history and model choice.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/mac-dark.png">
  <img src="docs/images/mac.png" alt="Orbit pinned above Field Notes and Atlas in the Mac sidebar. The Booking page chat shows how guests will pick a time." width="100%">
</picture>

While the Orbit team builds the page, switch to Field Notes to plan a search feature. When you come back, open **Booking page** to pick up where you left off. You can also search by a phrase you remember from the chat.

## Manage your projects from your iPhone

Open **Activity** to see what’s running across your projects. Tap **Needs you** to review a request. Here, Codex wants to start a local preview of the booking page. Read the command and tap **Allow once** or **Decline**.

<p align="center">
  <img src="docs/images/iphone-activity.png" width="300" alt="Activity on iPhone shows a request to preview the Orbit booking page alongside work on other projects.">
  <img src="docs/images/iphone-chat.png" width="300" alt="A follow-up request in the Orbit booking page chat on iPhone.">
</p>

Want guests to see their time zone next to each slot? Ask for it in the same chat on your phone. Your Mac does the work.

[Set up the Mac host](#set-up-a-host), then [build the iPhone or iPad app](apps/apple/README.md). You can also [connect from a browser or a second Mac](#connect-another-device). Use the same host on each device to share chats.

## What you can do

| When you want to… | Try this in Uriel |
| --- | --- |
| Organize your projects | Search across chats, messages and projects. Pin a project and keep several chats open under it. |
| Work with one agent | Start a chat with Codex, Claude Code, Gemini CLI, OpenCode or Uriel CLI. [Change the model](#switch-models-mid-chat) as you work. |
| Run a team | [Create a team](#choose-a-model-for-each-teammate). Follow tasks and messages on the board or send a note to a teammate. |
| Try a second approach | With worktrees on, start a subteam from the lead’s last commit. It gets fresh chats and worktrees. Its handoff adds a review item to the parent board. |
| Review the work | Preview a file next to the chat, compare changes in a diff or run a command in the terminal. |
| Pick up a long task | Use `/goal` in a supported chat. Track rounds, pause the work, edit the goal or resume it. |
| See who needs you | Check **Activity** across projects. Open the chat that needs your input or review a pending command. |
| Plan recurring work | Set up a [scheduled task](#give-your-mac-a-recurring-job). View past runs, pause the schedule or run it now. |
| Build an agent | [Create an assistant](#build-your-own-agents) with your own rules, skills and MCP tools. Review each tool’s permissions first. |
| Check model use | Open **Usage** for local Claude and Codex sessions. See tokens, limits and estimated costs at API rates. Your bill may differ. |
| Work with other agents | [Link Hermes](#control-hermes-from-your-mac-and-iphone) to see profiles, jobs and requests. Link Grok Bot to read threads and send messages when control is enabled. |
| Use a script or MCP client | The [Uriel Control connector](scripts/uriel-control/README.md) can list projects, read team boards and inspect changes. It starts with read-only tools. |

## Switch models mid-chat

Click the model name below your message. Pick a model for the next turn, raise the thinking level or turn on **Fast**. Your agent and account determine which controls you see.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/models-dark.png">
    <img src="docs/images/models.png" alt="Codex model menu with GPT-6.3 Astra selected, two other models, Thinking Level and Fast controls." width="480">
  </picture>
</p>

To switch agents, start a new chat in the same project. Your first chat stays where you left it.

## Bring your own models to New Chat

Have a model server on your Mac? Add its endpoint in **Settings → Model**. Open **New Chat**, choose **Uriel CLI** and pick a model from the list.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/composer-dark.png">
  <img src="docs/images/composer.png" alt="New Chat with a launch plan prompt. The model menu lists two local Qwen variants alongside Claude Opus 5.5 and GPT-6.3 Astra." width="100%">
</picture>

Here a local Qwen model gets a writing task. It can read the project notes, draft a launch plan and flag decisions that still need an owner. You supply the model or connect a provider.

## Give your Mac a recurring job

Open **Scheduled Tasks → New task**. Pick an agent, set the days and time, and give it a prompt like this.

> Each Friday, read this week’s Git log. Draft release notes grouped by feature. Link each item to its commit. Leave the draft in this chat.

Choose a fresh chat for each report or keep one thread so the agent can refer to last week’s notes. Use **Run now** to check the first draft. Keep the Mac awake and Uriel running for scheduled work.

## Control Hermes from your Mac and iPhone

Already run [Hermes Agent](https://hermes-agent.nousresearch.com/) on your Mac? The host owner can turn on **Settings → System → Link Hermes**. Linking grants full control by default. To start in view-only mode, set `AION_HERMES_MODE=read_only` on the host before you start it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-link-dark.png">
  <img src="docs/images/hermes-link.png" alt="The Link Hermes switch turned on in System settings." width="100%">
</picture>

**See which jobs need you.** Pick a profile to see chats and scheduled work. Here the morning build check is running, while the release notes need a decision.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-profiles-dark.png">
  <img src="docs/images/hermes-profiles.png" alt="Release, Research, Support and Docs profiles. Release shows a waiting thread, chats from the CLI and Telegram, and two scheduled jobs." width="100%">
</picture>

**Check the command in context.** Read the draft and the request to run `pnpm docs:preview` in the same thread. Allow it once, grant access for the session or deny it.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hermes-thread-dark.png">
  <img src="docs/images/hermes-thread.png" alt="Hermes drafts the Orbit release notes and asks for permission to preview the docs. The request offers Allow once, Allow for this session and Deny." width="100%">
</picture>

On iPhone, open **Hermes** and tap a waiting thread to review the request from your phone.

## How Uriel runs locally

**Your Mac runs the agents.** Open the desktop app and it starts a local service. Uriel saves chat history in a SQLite database on your Mac. Agents work in your project folder, where you can open the files and preview your work. You can start with one Mac and no remote access.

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

Download the [source ZIP](https://github.com/PirateKing44/Uriel-Harness/archive/refs/heads/main.zip) and unzip it. Open Terminal in the folder that contains this README.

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

Run `open "$work/release/Uriel.app"` in the same shell. Open a sample folder and [create your first assistant](#build-your-own-agents). An ad-hoc build is for your own development Mac. Keep any existing Uriel installation separate. Never disable Gatekeeper to run someone else’s build.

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

[Read the contribution guide](CONTRIBUTING.md) or [open an issue](https://github.com/PirateKing44/Uriel-Harness/issues). For a security issue, use [private reporting](SECURITY.md).

The project is based on [AionUi](https://github.com/iOfficeAI/AionUi) and [AionCore](https://github.com/iOfficeAI/AionCore). See the [Apache 2.0 license](LICENSE), [NOTICE](NOTICE) and [third-party notices](THIRD_PARTY_NOTICES.md). External products, trademarks and services retain their own terms.
