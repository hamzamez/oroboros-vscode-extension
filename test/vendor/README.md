# Vendored for the tests only

`markdown.tmLanguage.json` is VS Code's Markdown grammar (the `markdown-basics` extension of VS Code
1.149), converted from microsoft/vscode-markdown-tm-grammar at commit
`0812fc4b190efc17bfed0d5b4ff918eff8e4e377`. Copyright (c) Microsoft Corporation, MIT License.

`test/markdown.test.mjs` injects our ```oro grammar into it exactly as VS Code does. It is never
packaged (`.vscodeignore` ships nothing under `test/`).
