# Session notifications

OpenCode V2 server plugin that sends a desktop notification when a session
becomes idle. Each plugin instance filters events to its own location.

## Install

Merge this entry into `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    "github:shivambaku/opencode-plugins#main::path:packages/notifications"
  ]
}
```

- Linux requires `notify-send` and a desktop notification service.
- macOS uses the built-in `osascript` command.
- Other operating systems do not send notifications.

Notifications run on the **server's machine**. This plugin is intended for a
local desktop server; it does not forward notifications to a remote terminal.
It does not use the TUI's focus-based notification preferences.

The plugin subscribes to session events without making model calls. Unloading
aborts the subscription and pending notification commands.
