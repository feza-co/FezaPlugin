# feza-sunum

Presentation skills for [FezaPlugin](https://github.com/feza-co/FezaPlugin#readme). 1 skill.

Presentation skills for hackathons and juries: deck builds a jury-specific, evidence-backed HTML and PDF presentation from a project repository.

## Skills

| Command | What it does | Output |
|---------|--------------|--------|
| `/feza-sunum:deck` | Builds a jury-specific presentation from a project repository: collects evidence from documents (and, with your approval, by running the project), derives the style from the jury, writes a single-file HTML deck and its PDF, and checks every page against readability, contrast and evidence thresholds. | `SUNUM_<project>.html`, `SUNUM_<project>.pdf`, `SUNUM_KANIT_<project>.md` |

## Installation

Claude Code:

```text
/plugin marketplace add feza-co/FezaPlugin
/plugin install feza-sunum@feza
```

Codex:

```bash
codex plugin marketplace add feza-co/FezaPlugin
```

Then run `/plugins` in Codex and install `feza-sunum`.

Cursor, Gemini CLI and other Agent Skills clients: see
[docs/installation.md](https://github.com/feza-co/FezaPlugin/blob/main/docs/installation.md).

## License

[MIT](https://github.com/feza-co/FezaPlugin/blob/main/LICENSE)
