# feza-game-review

Game UX and HCI review skills for [FezaPlugin](https://github.com/feza-co/FezaPlugin#readme). 1 skill.

Playtest-based game review: `game-review` adapts the HCI rules of `feza-hci` for games—separating
interface friction (which should be removed) from intentional gameplay challenge (which should be
fair, legible and meaningful)—and audits a game across 48 structured checks in 9 groups. It
collects evidence from both source code and live gameplay (screenshots, frame strips, tables and
charts), applies a second-pass counter-argument check to high-severity items, and renders a
self-contained, light-theme HTML report (`index.html`) that passes the E1-E29 web accessibility
checks. This package is independent of the documentation packages.

## Skills

| Command | What it does | Output |
|---------|--------------|--------|
| `/feza-game-review:game-review` | Evaluates a game across 48 checks in 9 groups: player controls (`yapabildikleri`), information and readability (`anlattiklari`), decisions and balance (`kararlar`), numbers and systems (`sayilar`), pacing and bots (`zaman`), world logic (`dunya`), genre comparison and edge cases (`saglamlik`), visual craft (`gorsel`) and liveliness (`canlilik`). Audits the full game, a single group or a focused topic; verifies claims against source code and live gameplay captures; filters weak findings with a second pass and counter-argument; merges multi-group runs (`scripts/birlestir.py`); generates a single-file interactive HTML report with embedded WebP captures, animated frame strips, SVG charts, tables and reviewer feedback export (`scripts/rapor.py`); and validates the generated page against E1-E29 (`scripts/verify-ui.mjs`). | `Builds/inceleme/<name>/bulgular.json`, `Builds/inceleme/<name>/index.html` |

## Installation

Claude Code:

```text
/plugin marketplace add feza-co/FezaPlugin
/plugin install feza-game-review@feza
```

Codex:

```bash
codex plugin marketplace add feza-co/FezaPlugin
```

Then run `/plugins` in Codex and install `feza-game-review`.

Cursor, Gemini CLI and other Agent Skills clients: see
[docs/installation.md](https://github.com/feza-co/FezaPlugin/blob/main/docs/installation.md).

## Dependencies

| Dependency | Required for | Notes |
|------------|--------------|-------|
| **Python 3.10+** | `scripts/birlestir.py`, `scripts/rapor.py`, `scripts/oyna.py` | Standard library for `birlestir.py` and `oyna.py` |
| **Pillow** (`pip install pillow`) | `scripts/rapor.py` | Crops, resizes and embeds WebP screenshots and animated frame strips into `index.html` |
| **Node.js 18+** (optional) | `scripts/verify-ui.mjs` | Runs the automated E1-E29 accessibility check on the generated `index.html` (Playwright and axe-core are cached per user, never inside your repository) |
| **Unity Editor** (optional) | `scripts/oyna.py` | Optional batch-mode adapter with FIFO queue locking for Unity projects that expose a step-runner editor method; configurable via `UNITY_EXE`, `GAME_REVIEW_METHOD` and `GAME_REVIEW_OUT`. Games on other engines (Godot, Unreal, web, custom) work with any screenshot capture tool and the same `bulgular.json` schema. |

## Outputs

| File | Content |
|------|---------|
| `Builds/inceleme/<name>/bulgular.json` | Structured findings, evidence links, positive observations (`iyi`), human-playtest questions (`sor`), full control/visual inventory (`envanter`) and unexamined items (`bakilmadi`) |
| `Builds/inceleme/<name>/index.html` | Self-contained, light-theme HTML report with embedded WebP images, zoom/animation modal, SVG charts, decision and group filters, and one-click reviewer response export |

## How the skill works

`game-review` first reads the game's design document, team decisions and known-issues list to
understand what the game promises. For the selected scope (a single group, a topic or `full`), it
builds a complete inventory before writing any finding, runs the game-adapted O/H/D/B/R/Y/A rules,
verifies suspected issues in live gameplay with visual or numeric evidence, and tests every
severity 3-4 finding against the strongest counter-argument. It writes `bulgular.json`, merges
group folders with `scripts/birlestir.py` when running a full review, builds `index.html` with
`scripts/rapor.py` and validates the report page with `scripts/verify-ui.mjs`. Shared FezaPlugin
rules are bundled in the skill's `references/` folder; edit them in the repository's
[`shared/`](https://github.com/feza-co/FezaPlugin/tree/main/shared) directory, not here.

## License

[MIT](https://github.com/feza-co/FezaPlugin/blob/main/LICENSE)
