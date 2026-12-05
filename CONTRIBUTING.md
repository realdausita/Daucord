# Contributing to Daucord

Thanks for helping out. Daucord is a GPL-3.0 fork of Vencord; keep changes small, focused and explained in the pull request.

## Building

You need Node.js 24 and pnpm (see `packageManager` in `package.json`). Windows is required for the installer builds.

```bat
pnpm install --frozen-lockfile
pnpm fmt
pnpm test
pnpm build
pnpm buildWebStandalone
pnpm buildInstaller
```

- `pnpm test` runs the type check, the plugin-name duplicate check, lint and both builds.
- Never touch a running Discord. The installer and updater never close or restart Discord for you; restart it yourself after installing.

## Plugins

New plugins are reviewed before they land. A plugin is rejected when it needs:

- native modules, WASM, extra npm packages or new executables/archives
- external upload services, token handling or third-party telemetry
- obfuscated or minified code you cannot read in the pull request

Only reviewed HTTPS source text goes into the repo. Keep the original GPL headers, do not duplicate an existing plugin's name or job, and make sure `pnpm test` passes (it also checks for duplicate plugin names).

If you add, remove or rename a plugin, regenerate the plugin list before committing:

```bat
pnpm generatePluginJson dist/plugins.json dist/plugin-readmes.json
node scripts/renderPluginsMd.mjs
```

## Releases

Bump `version` in `package.json`, regenerate `PLUGINS.md`, run `pnpm fmt`, `pnpm test`, `pnpm build` and `pnpm buildInstaller`, refresh `dist/Installer/SHA256SUMS.txt`, then commit with an English message, push `main` and tag `v<version>`. The release workflow attaches the installer, the update manifest and the browser builds; verify the asset checksums after it runs.

## Issues

Search existing issues first. For bugs, include your Daucord version, Discord branch (Stable/PTB/Canary), steps to reproduce and any red errors from the developer console (`Ctrl+Shift+i`).
