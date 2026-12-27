# quickstart-check

[![Tests](https://github.com/Quasarier/quickstart-check/actions/workflows/test.yml/badge.svg)](https://github.com/Quasarier/quickstart-check/actions/workflows/test.yml)
![Agent Skills](https://img.shields.io/badge/Agent_Skills-SKILL.md-275D51)
![Codex](https://img.shields.io/badge/Codex-demo_passed-267054)
![Copilot](https://img.shields.io/badge/Copilot_CLI-demo_passed-267054)
![OpenCode](https://img.shields.io/badge/OpenCode-demo_passed-267054)
![MIT](https://img.shields.io/badge/license-MIT-5A4678)

Test a Node.js README quickstart with npm. Find the first failing setup command, identify missing prerequisites and verify a documentation fix in a fresh project copy. [View quickstart-check on skills.sh](https://skills.sh/quasarier/agent-skills/quickstart-check)

Find the first broken command in a Node.js README and test a proposed correction in a fresh copy. Includes a Codex skill and a standalone helper. Requires Node.js 22+ and npm. No dependencies to install.

## Try the missing build example

Run these from the repository root. The first command previews the plan. The second intentionally exits 1 because the entry point has not been built. The third checks the [corrected instructions](examples/missing-build/fixed.md).

```sh
node scripts/check.mjs examples/missing-build
node scripts/check.mjs examples/missing-build --run-trusted
node scripts/check.mjs examples/missing-build --run-trusted --readme examples/missing-build/fixed.md
```

| README | First command | Outcome |
| --- | --- | --- |
| Original | Line 6, `npm start` | Cannot find dist.js |
| Corrected | Line 6, `npm run build` | `npm start` prints `Demo ready` |

## Install

Run this from a project root with Git, Node.js 22+ and npm. It copies this skill into the project. Remove agent names you do not use. Review existing same-name folders before updating.

```sh
npx --yes skills@1.12.2 add Quasarier/agent-skills --skill quickstart-check --agent codex claude-code github-copilot opencode --copy -y
```

For manual installation, copy the whole skill folder into the parent directory below. Start a new session in the project.

| Agent | Project directory | How to use |
| --- | --- | --- |
| Codex | `.agents/skills/` | Type `$` and choose the skill. |
| Claude Code | `.claude/skills/` | Enter `/quickstart-check` followed by the task. |
| GitHub Copilot CLI | `.agents/skills/` | Check `copilot skill list` and request the skill by name. |
| OpenCode | `.agents/skills/` | Ask the agent to load the skill by name. |

## Demo

From the skill directory, ask “Replay the trusted missing-build example and identify the first failing line.”

**Sample result** · Line 6 runs npm start before dist.js exists.

[View all six skills and compatibility details](https://github.com/Quasarier/agent-skills#compatibility)

## What gets checked

The helper reads the first Quickstart, Quick Start, Quick-start, Getting Started or Installation heading and its subsections. Use `--section "Local development"` to select another heading. Use Markdown hash headings and fenced shell blocks with one command per line. Review the extracted plan for prose instructions, platform alternatives and omitted blocks.

Supported commands include npm ci, install, start, test, run SCRIPT, node FILE.js (also .cjs and .mjs), version checks and simple cd paths. Shell operators, interactive processes and servers are outside the intended scope. JSON includes README line numbers, exit codes and the tail of each output stream. Exit 0 means review completed or commands passed. Exit 1 means execution failed. Exit 2 means unsupported command or input error.

## Execution boundaries

**Use --run-trusted only for code you trust.** Scripts run with your account's permissions and can access the network and files outside the temporary directory. Review output for sensitive data before sharing. For unknown code, stick to preview or use a separate disposable sandbox.

Use a clean checkout. Each replay copies existing files including generated builds, skips .git, node_modules, .npmrc and .env files except .env.example, and rejects symbolic links. npm starts offline with an empty cache. External dependencies may need a separate environment. Each command has a 30-second timeout and 256 KiB output limit. Background children may outlive a command.

## Tests

Run `node --test tests/check.test.mjs` from the repository root. The [eight sample projects](examples) include two working paths and six failures with corrected READMEs. Tests check the failing line, confirm later commands were skipped, and verify the final output after each correction.

MIT licensed.
