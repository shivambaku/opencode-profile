# OpenCode Profile

Run **`/profile`** to see your current session's profile, provider, model, plan,
and subscription limits. Press **r** to refresh and **Esc** to close.

With **Sign in with ChatGPT**, `/profile` shows your connected account and links to
[ChatGPT Settings → Usage](https://chatgpt.com/settings/usage). This sign-in
doesn't share remaining limits or reset times with apps.

Legacy Codex browser and device code sign-ins support live usage bars and reset
times. API keys and other providers still show profile and model information.

## Install

Requires OpenCode 2.0.15 or newer. Clone this repository:

```sh
git clone https://github.com/shivambaku/opencode-profile.git
```

Add its source directory to `~/.config/opencode/opencode.json`, replacing the path
with your checkout location:

```json
{
  "plugins": ["/absolute/path/to/opencode-profile/src"]
}
```

OpenCode loads the server and dialog together. The plugin uses your active
account. If you haven't connected one yet, use `/connect`. Usage is fetched only
while the dialog is open, and credentials stay on the server.

OpenCode and OpenCode Native both use this configuration and load the TypeScript
source directly. No build or dependency installation is needed. Update with
`git pull`. If Native previously marked the plugin as failed, open `/plugins`
and re-enable `opencode-profile-tui`.

## Development

```sh
npm ci
npm run check
npm test
```

Provider adapters live in `src/providers/` and are registered in `src/provider.ts`.
