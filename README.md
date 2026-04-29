# Obsidian Vault Widget for Übersicht

A macOS desktop widget that displays your Obsidian vault notes — three modes switchable from a settings panel.

![screenshot](screenshot.png)

## Modes

| Mode | Description |
|------|-------------|
| **Recent Notes** | 8 most recently modified notes with title + preview. Click to open in Obsidian. |
| **Daily Note** | Today's `YYYY-MM-DD.md` with markdown rendering (headings, tasks, bullets). |
| **Pinned Note** | A specific note you configure, always visible on your desktop. |

Switch modes via the ⚙ gear icon in the widget header.

## Requirements

- [Übersicht](https://tracesof.net/uebersicht/) (free)
- Python 3 (pre-installed on macOS)
- An Obsidian vault on the local filesystem

## Install

```bash
# 1. Install Übersicht
brew install --cask ubersicht

# 2. Clone into your Übersicht widgets directory
git clone https://github.com/dnplkndll/obsidian-vault.widget \
  "$HOME/Library/Application Support/Übersicht/widgets/obsidian-vault.widget"

# 3. Make the data script executable
chmod +x "$HOME/Library/Application Support/Übersicht/widgets/obsidian-vault.widget/lib/notes.sh"
```

The widget appears on your desktop immediately. Click ⚙ to set your vault path.

## Settings (in-widget)

| Setting | Default | Description |
|---------|---------|-------------|
| Vault path | `~/obsidian/dkendall/dkendall` | Absolute path to your vault |
| Pinned note | _(empty)_ | Relative path within vault, e.g. `welcome.md` |
| Note count | 8 | How many recent notes to show |
| Refresh | 30s | How often to re-read the vault |

## Daily Notes

Uses Obsidian's default Daily Notes format: `YYYY-MM-DD.md` in the vault root. If you use a custom folder or format, set the vault path accordingly.

## Clicking notes

Clicking a note in Recent or opening the widget opens it in Obsidian via the `obsidian://open` URI scheme. Obsidian must be installed and running.
