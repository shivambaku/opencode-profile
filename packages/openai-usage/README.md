# OpenAI plan usage

OpenCode V2 server/TUI plugin for ChatGPT subscription limits. The footer shows
remaining percentages and reset countdowns for the windows returned by OpenAI.
`/openai-usage` opens a dialog with progress bars, local reset times, and the last
successful update time. Refreshes once per minute and on account switches.

The footer is limited to sessions using the OpenAI integration. Other providers,
environment connections, and API-key accounts do not display a subscription meter.
The provider-independent `status-footer` plugin supplies the account label and
formats the footer. This plugin publishes quota items through its generic
renderer-local contribution interface; the footer never calls OpenAI.

The server resolves the active OAuth connection through OpenCode and requests
`https://chatgpt.com/backend-api/wham/usage`. This is an internal ChatGPT endpoint;
unexpected responses are displayed as unavailable. Credentials stay on the server,
and quota snapshots are kept only in memory. No model calls are made.

## Install

Add this package to `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "github:shivambaku/opencode-plugins#main::path:packages/openai-usage"
  ]
}
```

OpenCode loads both the server plugin and its exported TUI component. Do not add
it again to `cli.json`. When connecting to a remote server, install the plugin on
that server so the RPC method is available.

Enable [status-footer](../status-footer/README.md) in `cli.json` to display the
quota row. The packages communicate through renderer events and have no runtime
dependency on one another. Without the footer plugin, `/openai-usage` still opens
the usage dialog.

The plain server export and RPC definition use type-only SDK imports. OpenCode
supplies the TUI runtime. No build step or npm publication is required.
