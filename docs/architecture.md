# Architecture

This document describes how the FezaPlugin repository is organised, how generated files are
produced and how a skill turns input into a delivered document.

## Design goals

1. **One source of truth.** Every skill exists once, under `plugins/<package>/skills/<skill>/`.
2. **Self-contained skills.** A skill never refers to files outside its own folder. Plugin
   installers copy only the plugin directory, and many clients load single skill folders, so
   anything a skill needs must live inside it.
3. **No symbolic links.** Shared content is copied by a script, not linked, so the repository works
   the same on Windows, macOS and Linux.
4. **Drift is a CI failure.** Generated files are committed, and CI fails if they differ from what
   the sources would produce.

## Repository layout

```text
FezaPlugin/
├── .claude-plugin/marketplace.json     Claude Code marketplace (name: feza)
├── .agents/plugins/marketplace.json    Codex marketplace
├── .cursor-plugin/marketplace.json     Cursor marketplace (pluginRoot: plugins)
├── gemini-extension.json               Gemini CLI extension (uses root skills/)
├── VERSION                             Single version for all manifests
├── shared/                             Source of shared reference files
│   └── packages/<package>/             Shared files for one package only
├── plugins/
│   └── <package>/
│       ├── .claude-plugin/plugin.json
│       ├── .codex-plugin/plugin.json
│       ├── .cursor-plugin/plugin.json
│       ├── README.md
│       └── skills/<skill>/
│           ├── SKILL.md
│           └── references/             Skill references plus generated copies
├── skills/                             Generated flat mirror of every skill
├── tests/
│   ├── hci/                            HCI fixture suite (not mirrored into skills/)
│   │   ├── fixtures/                   `<E-code>-fail.html` / `-pass.html` pairs
│   │   ├── fixtures/static/            browserless `--static` fixtures
│   │   ├── expected.json               expected exit code and FAIL/null codes
│   │   ├── run.mjs                     fixture runner
│   │   └── tokens/                     DTCG token fixtures for contrast.py
│   ├── sunum/deck/                     deck script tests and fixtures (not mirrored into skills/)
│   └── game-review/                    game-review Python script tests (not mirrored into skills/)
├── scripts/
│   ├── sync.py                         Generates copies, mirror and versions
│   └── validate.py                     Static checks
├── docs/
└── .github/                            CI, issue and pull request templates
```

## Packages and namespaces

| Package | Namespace | Skills |
|---------|-----------|-------:|
| `feza-requirements` | `/feza-requirements:<skill>` | 6 |
| `feza-pm` | `/feza-pm:<skill>` | 12 |
| `feza-hci` | `/feza-hci:<skill>` | 9 |
| `feza-sqa` | `/feza-sqa:<skill>` | 7 |
| `feza-toolkit` | `/feza-toolkit:<skill>` | 6 |
| `feza-sunum` | `/feza-sunum:<skill>` | 1 |
| `feza-game-review` | `/feza-game-review:<skill>` | 1 |

Skill names are unique across packages, which allows the flat root `skills/` mirror and
name-based invocation in clients without namespaces.

## Platform manifests

| Platform | Catalog | Per-package manifest | Skills location |
|----------|---------|----------------------|-----------------|
| Claude Code | `.claude-plugin/marketplace.json` | `plugins/<pkg>/.claude-plugin/plugin.json` | `plugins/<pkg>/skills/` (default) |
| Codex | `.agents/plugins/marketplace.json` | `plugins/<pkg>/.codex-plugin/plugin.json` | `"skills": "./skills/"` |
| Cursor | `.cursor-plugin/marketplace.json` | `plugins/<pkg>/.cursor-plugin/plugin.json` | `"skills": "./skills/"` |
| Gemini CLI | none (one extension per repository) | `gemini-extension.json` | root `skills/` |
| Agent Skills clients | none | none | root `skills/` |

Marketplace entries in the Claude Code catalog do not carry a version; the plugin manifest is
authoritative.

## The sync flow

`python scripts/sync.py` performs five steps:

1. **Shared references.** Every file in `shared/` is copied into every skill's `references/`
   folder. Each copy starts with `<!-- generated from shared/<file> — do not edit -->`.
   Files in `shared/packages/<package>/` are copied only into the skills of that package (for
   example `shared/packages/feza-pm/srs-gate.md`, the SRS requirement of every feza-pm skill).
2. **Cross-skill references.** Some skills reuse a reference file owned by another skill, for
   example `srs-review` reads `well-formed-requirements.md` from `srs-generate`. These pairs are
   listed explicitly in `CROSS_SKILL_REFERENCES` in `scripts/sync.py`, and the file is copied into
   the consumer's `references/` folder with the same generated header.
3. **Cross-skill scripts.** Helper scripts under a skill's `scripts/` folder are copied to other
   skills with the `CROSS_SKILL_SCRIPTS` list, so a shared script has a single source and is never
   copied by hand. Package-scoped shared files are limited to their recipients by the
   `PACKAGE_SHARED_SCOPE` map, which distributes each file to exactly the named skills:
   `shared/packages/feza-hci/fix-mode.md` reaches the four evaluation skills as
   `references/fix-mode.md`, `evidence-rubric.md` reaches `heuristic-eval`, `hci-review`,
   `color-audit` and `cognitive-load`, `deceptive-patterns.md` reaches `heuristic-eval`,
   `hci-review` and `hci-execute`, and `thresholds.md` reaches the five HCI skills that measure
   or apply the E1-E29 set.
4. **Root mirror.** Every `plugins/<package>/skills/<skill>/` folder is copied to `skills/<skill>/`,
   and `skills/README.md` marks the directory as generated. Stale files are removed.
5. **Versions.** The `version` field of every plugin manifest and of `gemini-extension.json`, and
   the version badge in both READMEs, are set from `VERSION`.

`python scripts/sync.py --check` performs the same computation without writing and exits with
status 1 if anything differs. CI runs it on every push and pull request.

```text
shared/*.md ──────────────┐
                          ├──> plugins/<pkg>/skills/<skill>/references/   (generated copies)
other skill's references ─┘                    │
                                               └──> skills/<skill>/       (generated mirror)
VERSION ──> plugin.json x 21, gemini-extension.json, README badges
```

## Validation

`python scripts/validate.py` checks:

- the package map: each package contains exactly the expected skills;
- frontmatter: `name` equals the folder name, matches `^[a-z0-9]+(-[a-z0-9]+)*$` and is at most
  64 characters; `description` is 1 to 1024 characters;
- references: every `references/<file>.md` a skill mentions exists inside that skill;
- self-containment: no `../`, `shared/` or other-skill paths inside skills;
- cross-links: every `/feza-<package>:<skill>` command names an existing skill in that package;
- manifests: valid JSON, consistent names, versions, licence and marketplace entries;
- generated files: every `references/` copy and every file in the `skills/` mirror matches its source;
- thresholds: the machine-readable thresholds in `shared/packages/feza-hci/thresholds.md`, the
  `THRESHOLDS` block in `verify-ui.mjs` and the E1-E29 rows in `shared/quality-gate.md` stay in sync;
- banned terms: legacy names that must not appear anywhere in the repository, including `tests/`.

The `tests/hci/` fixture suite is not a skill and is not mirrored into `skills/`; it is run
separately by `node tests/hci/run.mjs` and in CI's `hci-fixtures` job.

The script uses relative paths from the repository root and only the Python standard library.

The `tests/sunum/deck/` suite tests the `deck` skill's scripts with `node:test` and is not mirrored
into `skills/` either. It is run by `node --test "tests/sunum/deck/*.test.mjs"` and in the `deck`
job of the `.github/workflows/sunum.yml` workflow, which runs when `plugins/feza-sunum/**` or
`tests/sunum/**` changes.

The `tests/game-review/` suite tests the `game-review` Python scripts (`birlestir.py`, `rapor.py`,
`oyna.py`) with `unittest` and is not mirrored into `skills/` either. It is run by
`python -m unittest discover -s tests/game-review -v` and in `.github/workflows/game-review.yml`
when `plugins/feza-game-review/**` or `tests/game-review/**` changes.

## Skill execution model

Every document-producing skill follows the same pipeline, defined by the shared references:

1. **Input discovery** (`references/input-discovery.md`): look for a brief, the codebase and
   earlier FezaPlugin outputs; ask for a brief only if nothing usable exists; ask at most three
   questions about critical gaps; detect the output language.
2. **Generation**: draft the document in memory using the skill's own references.
3. **Quality gate** (`references/quality-gate.md`): score the draft against the criteria set of
   the package that produced it (feza-requirements, feza-pm, feza-hci, feza-sqa, feza-sunum,
   feza-game-review, or integrated package report), fix blocking issues, and revise up to two times
   when the draft is below the threshold. The gate is internal: scores, criteria tables and revision
   notes are never shown to the user or written to files.
4. **Delivery** (`references/output-conventions.md`, `references/delivery-format.md`): write the
   final version with a cover page, abstract, numbered table of contents, references, appendices
   and a "Known Gaps" section, or a short header in plain format, then post a short summary in chat.

Conversational skills (`help`, `conflict-resolve`) do not produce documents and skip the gate.
