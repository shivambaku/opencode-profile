# OpenCode plugins

Plugins for OpenCode V2:

- **status-footer** — account, activity, context usage, and cost in the prompt footer.
- **openai-usage** — ChatGPT subscription limits in the footer and `/openai-usage` dialog.
- **notifications** — desktop notifications when sessions finish (Linux/macOS).

## Setup

Add the plugins you want to `~/.config/opencode/opencode.json`:

```json
{
  "plugins": [
    "github:shivambaku/opencode-plugins#main::path:packages/openai-usage",
    "github:shivambaku/opencode-plugins#main::path:packages/notifications"
  ]
}
```

For the custom footer, add these entries to `~/.config/opencode/cli.json`:

```json
{
  "plugins": [
    "-opencode.prompt.footer",
    "github:shivambaku/opencode-plugins#main::path:packages/status-footer"
  ]
}
```

Keep your other settings. OpenAI usage loads its terminal UI automatically;
the custom footer is optional. Linux notifications require `notify-send`.

Restart OpenCode after setup. To update installed plugins:

```sh
opencode plugin update
```

## Development

Requires Node 24+, npm 11+, Git, and OpenCode.

```sh
npm ci
npm run check
npm test
npm run check:packages
```

For local development, replace a Git reference with the absolute path to its
package directory. No build step is needed.
