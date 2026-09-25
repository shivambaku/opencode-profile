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

OpenCode loads the TypeScript source directly; no build or dependency installation
is needed to use the plugin. Update with `git pull`, then restart OpenCode and its
background service (`opencode service restart`) to reload the source.

## Development

```sh
npm ci
npm run check
npm test
```

Provider adapters live in `src/providers/` and are registered in `src/provider.ts`.
