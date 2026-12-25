# Installation

FezaPlugin ships seven packages from one repository:

| Package | Skills |
|---------|-------:|
| `feza-requirements` | 6 |
| `feza-pm` | 12 |
| `feza-hci` | 9 |
| `feza-sqa` | 7 |
| `feza-toolkit` | 6 |
| `feza-sunum` | 1 |
| `feza-game-review` | 1 |

Install only what you need. `/feza-toolkit:full-package` calls skills from the documentation
packages, so install all five of them (`feza-requirements`, `feza-pm`, `feza-hci`, `feza-sqa` and
`feza-toolkit`) if you plan to use it. It does not use `feza-sunum` or `feza-game-review`.

- [Claude Code](#claude-code)
- [Codex](#codex)
- [Cursor](#cursor)
- [Gemini CLI](#gemini-cli)
- [Other Agent Skills clients](#other-agent-skills-clients)
- [Runtime dependencies of feza-sunum](#runtime-dependencies-of-feza-sunum)
- [Runtime dependencies of feza-game-review](#runtime-dependencies-of-feza-game-review)
- [Updating and removing](#updating-and-removing)
- [Troubleshooting](#troubleshooting)

## Claude Code

The repository is a Claude Code plugin marketplace named `feza`
(`.claude-plugin/marketplace.json`). Each package is a separate plugin under `plugins/`.

```text
/plugin marketplace add feza-co/FezaPlugin
/plugin install feza-requirements@feza
/plugin install feza-pm@feza
/plugin install feza-hci@feza
/plugin install feza-sqa@feza
/plugin install feza-toolkit@feza
/plugin install feza-sunum@feza
/plugin install feza-game-review@feza
```

Skills are then available as `/feza-<package>:<skill>`, for example
`/feza-requirements:srs-generate`. Run `/feza-toolkit:help` to list them.

Local development from a clone:

```bash
claude --plugin-dir ./plugins/feza-pm
claude plugin validate .
```

Claude Code copies an installed plugin into its plugin cache. Files outside a plugin directory are
not copied, which is why every skill carries its own copies of the shared references (see
[architecture.md](architecture.md)).

## Codex

The repository provides a Codex marketplace at `.agents/plugins/marketplace.json`, and each
package has a Codex manifest at `plugins/<package>/.codex-plugin/plugin.json`.

```bash
codex plugin marketplace add feza-co/FezaPlugin
```

Open Codex, run `/plugins`, choose the `feza` marketplace and install the packages you need.
Invoke a skill by name, for example `$srs-generate`, or describe the task and let Codex select the
skill.

Without the plugin system, copy skill folders into a skills directory Codex scans:

```bash
mkdir -p ~/.agents/skills
cp -r skills/srs-generate ~/.agents/skills/
```

Project-level skills can live in `.agents/skills/` at the root of your repository.

## Cursor

Each package has a Cursor manifest at `plugins/<package>/.cursor-plugin/plugin.json`, and the
repository has a Cursor marketplace file at `.cursor-plugin/marketplace.json`
(`pluginRoot: plugins`).

- **Teams and Enterprise:** in the Cursor dashboard open Plugins, choose Add Marketplace, then
  Import from Repo and enter `https://github.com/feza-co/FezaPlugin`.
- **Cursor Marketplace:** public marketplace listing is not yet available. This section will be
  updated when it is.
- **Local plugin:** copy a package into Cursor's local plugin directory and restart Cursor:

  ```bash
  mkdir -p ~/.cursor/plugins/local
  cp -r plugins/feza-pm ~/.cursor/plugins/local/
  ```

- **Skills only:** Cursor also reads skills from `.agents/skills/`, `.cursor/skills/` and
  `~/.cursor/skills/`. Copy individual folders from the root `skills/` directory there.

## Gemini CLI

The repository root is a Gemini CLI extension (`gemini-extension.json`). Its skills come from the
generated root `skills/` directory, which contains all 42 skills.

```bash
gemini extensions install https://github.com/feza-co/FezaPlugin
```

For development from a clone:

```bash
gemini extensions link .
```

## Other Agent Skills clients

Any client that supports the [Agent Skills](https://agentskills.io/specification) format can use
the root `skills/` directory.

With the `skills` CLI:

```bash
npx skills add feza-co/FezaPlugin                    # all skills
npx skills add feza-co/FezaPlugin -s srs-generate    # one skill
npx skills add feza-co/FezaPlugin -a <agent>         # target a specific agent
```

On Windows add `--copy` so files are copied instead of linked.

Manual installation: copy the skill folders you need from `skills/` into the directory your client
scans, for example:

| Client | Project directory | User directory |
|--------|-------------------|----------------|
| Shared convention | `.agents/skills/` | `~/.agents/skills/` |
| GitHub Copilot | `.github/skills/` or `.agents/skills/` | `~/.copilot/skills/` |
| OpenCode | `.opencode/skills/` or `.agents/skills/` | see the OpenCode documentation |

Always copy the whole skill folder, including `references/`.

## Runtime dependencies of feza-sunum

The `deck` skill in `feza-sunum` runs Node.js scripts, so it needs Node.js 20 or later. Its
browser and PDF dependencies are not stored in the repository. On first use the scripts install
them into a per-user cache: `playwright` 1.64.1 (Apache-2.0), `@axe-core/playwright` 4.14.0
(MPL-2.0), `pdfjs-dist` 6.4.299 (Apache-2.0) and the Chromium browser used by Playwright.

The cache root is the value of `FEZA_SUNUM_CACHE` when it is set. Otherwise it is:

| Platform | Cache root |
|----------|------------|
| Windows | `%LOCALAPPDATA%\feza-sunum` |
| macOS | `~/Library/Caches/feza-sunum` |
| Linux | `${XDG_CACHE_HOME:-~/.cache}/feza-sunum` |

npm packages go to `<root>/node/` and browsers to `<root>/ms-playwright/`. Set
`FEZA_SUNUM_NO_INSTALL=1` to disable installation, for example on an offline machine or in CI
where the cache is prepared in advance; a missing dependency then stops the script with exit
code 2 and a message naming it. From the installed `deck` skill folder,
`node scripts/deps.mjs --check` lists what the cache holds and `node scripts/deps.mjs --install`
fills it ahead of time.

## Runtime dependencies of feza-game-review

The `game-review` skill in `feza-game-review` runs Python 3.10+ helper scripts:

- `scripts/birlestir.py` and `scripts/oyna.py` use only the Python standard library.
- `scripts/rapor.py` requires **Pillow** (`pip install pillow`) to crop, resize and embed WebP
  screenshots and animated frame strips into the single-file `index.html` report.
- `scripts/verify-ui.mjs` (optional, Node.js 18+) validates the generated HTML report against
  E1-E29 using the same per-user Playwright/axe-core cache as `feza-hci`.
- `scripts/oyna.py` (optional) integrates with Unity batch mode via `UNITY_EXE`,
  `GAME_REVIEW_METHOD` and `GAME_REVIEW_OUT`; non-Unity games use standard screenshot capture with
  the same `bulgular.json` format.

## Updating and removing

- **Claude Code:** `/plugin marketplace update feza`, then reinstall or update the plugins from
  `/plugin`. Remove a package with `/plugin uninstall <package>@feza`.
- **Codex:** use `/plugins` to update or remove packages.
- **Gemini CLI:** `gemini extensions update feza` and `gemini extensions uninstall feza`.
- **Copied skills:** replace or delete the copied folders.

## Troubleshooting

- **A skill cannot find `references/...`:** make sure the whole skill folder was copied,
  including `references/`. Every skill is self-contained.
- **`full-package` reports a missing package:** install all five documentation packages
  (every package except `feza-sunum` and `feza-game-review`).
- **`deck` stops with a missing dependency:** install Node.js 20 or later, unset
  `FEZA_SUNUM_NO_INSTALL`, and run `node scripts/deps.mjs --install` from the `deck` skill folder.
  On Linux, follow the printed `install-deps` command if Chromium's system libraries are missing.
- **Commands do not appear in Claude Code:** run `/plugin` to confirm the plugins are enabled, then
  restart the session.
