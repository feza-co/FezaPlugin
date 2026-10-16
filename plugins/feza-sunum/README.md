# feza-sunum

Presentation skills for [FezaPlugin](https://github.com/feza-co/FezaPlugin#readme). 1 skill.

Presentations for hackathons and juries: `deck` builds a jury-specific, evidence-backed HTML and
PDF presentation from a project repository. Every figure in the deck is traced to an evidence
ledger, the style is derived from the jury (brand colour, sector language, the jury's own figures)
and every page is checked against readability, contrast and evidence thresholds before delivery.
This package is independent of the documentation packages; it reads their outputs, such as
`DEMO_SCRIPT_<project>.md` from `/feza-toolkit:demo-script`, when they are present.

## Skills

| Command | What it does | Output |
|---------|--------------|--------|
| `/feza-sunum:deck` | Builds a jury-specific presentation for a hackathon or jury from a project repository. Collects evidence from the repository and its documents first (README, `docs/`, manifests, test and benchmark scripts, earlier FezaPlugin outputs) and runs the project only after you approve the list of commands; takes the flow and timing from `DEMO_SCRIPT_<project>.md` when present. Derives the style from the jury: the sponsor's brand colour (darkened only as far as WCAG AA text contrast requires), the sector's own language and the jury's own published figures. Every figure in the deck is tied to an evidence ledger entry and carries a visible provenance label (measurement, test scenario, simulation, design target, estimate or external source); every limitation comes with an answer or a next step. The single-file HTML deck is checked against the S1-S16 thresholds with `verify-deck` (title >= 72 px, body >= 48 px, at most 60 words per page, AA contrast against the real background, no unsourced figure, no external resource, axe-core), rendered to PDF with Chromium and reviewed page by page. Writes no PPTX and no Q&A bank (that is `/feza-toolkit:demo-script`'s job). | `SUNUM_<project>.html`, `SUNUM_<project>.pdf`, `SUNUM_KANIT_<project>.md` |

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

## Dependencies

The deck scripts need **Node.js 20 or later**. `verify-deck`, `render`, `shoot` and `profile` also
use three npm packages with pinned versions:

| Package | Version | License | Used for |
|---------|---------|---------|----------|
| [`playwright`](https://www.npmjs.com/package/playwright) | 1.64.1 | Apache-2.0 | Chromium: measuring pages, PDF and page images, screenshots |
| [`@axe-core/playwright`](https://www.npmjs.com/package/@axe-core/playwright) | 4.14.0 | MPL-2.0 | Accessibility scan (S16) |
| [`pdfjs-dist`](https://www.npmjs.com/package/pdfjs-dist) | 6.4.299 | Apache-2.0 | Reading a reference deck given as PDF (`profile`) |

They are not bundled with the plugin. On first use they are installed with npm into a user cache,
and Playwright's Chromium is downloaded there the first time a browser is needed; nothing is ever
installed into your repository (no `node_modules` is written to the project). A cached package
with a different version counts as missing and is reinstalled. To install everything ahead of
time, run `node scripts/deps.mjs --install` from the skill folder; `node scripts/deps.mjs --check`
lists what is already in the cache.

### Cache location

| Platform | Cache root |
|----------|------------|
| Any | `FEZA_SUNUM_CACHE`, when set |
| Windows | `%LOCALAPPDATA%\feza-sunum` |
| macOS | `~/Library/Caches/feza-sunum` |
| Linux | `${XDG_CACHE_HOME:-~/.cache}/feza-sunum` |

npm packages go to `<root>/node/` and browsers to `<root>/ms-playwright/` (an existing
`PLAYWRIGHT_BROWSERS_PATH` takes precedence). On Linux, if Chromium's system libraries are
missing, the error message suggests Playwright's `install-deps` command (run with `sudo`).

### Offline and CI use

Set `FEZA_SUNUM_NO_INSTALL=1` to disable installation: nothing is downloaded, and a missing
dependency makes the scripts exit with code 2 and a message that names the missing tool. The
skill then reports that the automatic check did not run and falls back to a manual checklist.
CI uses this mode with a prepared cache (see `.github/workflows/sunum.yml`).

## Outputs

| File | Content |
|------|---------|
| `SUNUM_<project>.html` | Single-file deck, 1920 x 1080 canvas; images embedded, no external resources |
| `SUNUM_<project>.pdf` | Chromium print of the same deck |
| `SUNUM_KANIT_<project>.md` | Evidence file in the FezaPlugin delivery format: deck summary, evidence ledger (table and `json` block), limitations and their answers, jury card and sources, verification results, speaker notes per page, references and known gaps |
| `.feza/deck/<YYYYMMDD-HHMMSS>/` | Intermediate files, not deliverables: `report.json`, page images, screenshots, reference style profile, command logs |

The three deliverables are written to the project root.

## How the skill works

`deck` reads the repository and earlier FezaPlugin outputs, asks at most three questions about
the competition (type, duration, jury or sponsor, scoring rubric, delivery), researches the jury
and derives a palette from its brand colour, and asks you to confirm the style. It builds the
evidence ledger from documents first; when figures or screenshots are missing it shows the
commands it would run and runs them only with your approval. The deck is written from the bundled
component template, checked with `verify-deck` (S1-S16), rendered with `render`, and then reviewed
visually page by page, with at most two revision rounds; anything left open goes to the "Known
Gaps" section of the evidence file. The shared rules are bundled in the skill's `references/`
folder; edit them in the repository's
[`shared/`](https://github.com/feza-co/FezaPlugin/tree/main/shared) directory, not here.

## License

[MIT](https://github.com/feza-co/FezaPlugin/blob/main/LICENSE)
