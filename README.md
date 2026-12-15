# OpenCode Profile

Run **`/profile`** to see your current session's profile, provider, model, plan,
and subscription limits. Press **r** to refresh and **Esc** to close.

ChatGPT subscription usage is supported. Other providers still show profile and
model information; additional usage providers can be added independently.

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

OpenCode loads the server and dialog together. Connect your ChatGPT profile using
`/connect`; API keys do not provide subscription limits. Usage is fetched only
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
