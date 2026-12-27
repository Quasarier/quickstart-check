# quickstart-check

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

## Install for Codex

Clone into your personal skills directory and start a fresh session.

```sh
git clone https://github.com/Quasarier/quickstart-check.git ~/.agents/skills/quickstart-check
```

Try “Use $quickstart-check to review the Getting Started section of this npm project. Show the first blocker and the smallest README edit that would fix it.”

## What gets checked

The helper reads the first Quickstart, Quick Start, Quick-start, Getting Started or Installation heading and its subsections. Use `--section "Local development"` to select another heading. Use Markdown hash headings and fenced shell blocks with one command per line. Review the extracted plan for prose instructions, platform alternatives and omitted blocks.

Supported commands include npm ci, install, start, test, run SCRIPT, node FILE.js (also .cjs and .mjs), version checks and simple cd paths. Shell operators, interactive processes and servers are outside the intended scope. JSON includes README line numbers, exit codes and the tail of each output stream. Exit 0 means review completed or commands passed. Exit 1 means execution failed. Exit 2 means unsupported command or input error.

## Execution boundaries

**Use --run-trusted only for code you trust.** Scripts run with your account's permissions and can access the network and files outside the temporary directory. Review output for sensitive data before sharing. For unknown code, stick to preview or use a separate disposable sandbox.

Use a clean checkout. Each replay copies existing files including generated builds, skips .git, node_modules, .npmrc and .env files except .env.example, and rejects symbolic links. npm starts offline with an empty cache. External dependencies may need a separate environment. Each command has a 30-second timeout and 256 KiB output limit. Background children may outlive a command.

## Tests

Run `node --test tests/check.test.mjs` from the repository root. The [eight sample projects](examples) include two working paths and six failures with corrected READMEs. Tests check the failing line, confirm later commands were skipped, and verify the final output after each correction.

MIT licensed.
