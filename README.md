<p align="center">
  <img src="branding/daucord-256.png" width="120" alt="Daucord logo">
</p>

# Daucord

<p align="center">
  <a href="https://github.com/realdausita/Daucord/releases/latest"><img src="https://img.shields.io/github/v/release/realdausita/Daucord?style=flat-square" alt="Latest release"></a>
  <a href="https://github.com/realdausita/Daucord/releases"><img src="https://img.shields.io/github/downloads/realdausita/Daucord/total?style=flat-square" alt="Downloads"></a>
  <a href="https://github.com/realdausita/Daucord/stargazers"><img src="https://img.shields.io/github/stars/realdausita/Daucord?style=flat-square" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/realdausita/Daucord?style=flat-square" alt="License: GPL-3.0"></a>
</p>

Daucord is a Discord client mod forked from Vencord. It uses Vencord's plugin system and adds bundled themes, a Windows installer, an updater and a handful of small widgets.

The source is in this repository under GPL-3.0. Builds are minified with esbuild, not obfuscated.

**[Download](https://github.com/realdausita/Daucord/releases/latest)** · **[Plugin list](PLUGINS.md)** · **[Themes](#themes)** · **[Build from source](#building-from-source)** · **[Security](SECURITY.md)**

## Features

- **652 plugins** — the full Vencord set plus Equicord and other GPL forks, each reviewed before inclusion; only 14 enabled by default
- **One-click Windows installer** — no Node.js, admin rights or network needed; migrates your Vencord/Equicord settings automatically
- **Verified updates** — downloads are checked against the SHA-256 in the release manifest, with rollback on failed writes
- **15 built-in themes** that apply live with no restart, plus Theme Studio and full QuickCSS / BetterDiscord theme support
- **Browser builds** — Chromium and Firefox extension zips and an auto-updating userscript in every release
- **Private by default** — no telemetry, no obfuscated code, no Discord process control from the installer

## Install

Get `DaucordInstaller.exe` from Releases, run it, choose Install, and restart Discord yourself when it finishes. The installer never closes Discord.

You need Windows 10 or 11 and the Discord desktop app (Stable, PTB, Canary or Development). The exe carries its own payload and uses the .NET Framework already on Windows, so there is no Node.js, no admin prompt and no network access during installation.

If Vencord or Equicord is installed, their injector is moved to `app.asar.backup-<timestamp>`. Discord's own file is kept as `_app.asar`, and uninstall puts it back.

![Daucord installer](branding/installer-preview.png)

The GUI also has Uninstall, Repair, Status and Migrate. The small link at the bottom ("already installed?") updates what is installed: it applies the build in the exe, checks GitHub for a newer release, verifies SHA-256 and runs the newer installer quietly.

Same operations from the CLI:

```bat
DaucordInstallerCli.exe status --branch all
DaucordInstallerCli.exe install [--branch all] [--dry-run]
DaucordInstallerCli.exe repair
DaucordInstallerCli.exe uninstall [--force]
DaucordInstallerCli.exe migrate [--from <path>]
DaucordInstallerCli.exe install --discord-dir "D:\Discord"
```

Both executables are compiled with the `csc.exe` that ships with Windows. To build them yourself, run `pnpm build` followed by `pnpm buildInstaller`.

## Linux and macOS

On Linux and macOS, clone the source, build it locally, and use the same menu as the Windows installer:

```sh
curl -fsSL https://raw.githubusercontent.com/realdausita/Daucord/main/install.sh | bash
```

It needs Git and Node.js 18 or newer (pnpm comes via corepack), builds Daucord from source into `~/.local/share/daucord`, then offers Install, Uninstall, Repair, Status, Migrate settings, Verify and Rollback against the Discord folder it detects (or one you enter). Restart Discord yourself after installing, same as on Windows. On macOS, Discord may ask about the modified app on first launch after a Discord update replaces `app.asar`; just run the installer again.

## Browser

Each release also carries browser builds: `DaucordBrowser-Chromium.zip` and `DaucordBrowser-Firefox.zip` (unzip and load them as unpacked extensions) and `Daucord.user.js`, a userscript for Tampermonkey or Violentmonkey. Desktop-only plugins are excluded from the web build.

## Android

Releases also carry `Daucord-Android.apk`, a small native shell app (single WebView activity, in `android/`) that loads `discord.com` and injects the same web build at document start, like the browser extension does. Sideload it on Android 10 or newer and sign in as usual; your settings and login persist in the app. It is a side project next to the desktop mod, so expect rough edges: no push notifications while the app is closed, voice goes through the regular WebView media permissions, and each APK is signed with a fresh CI key, which means you may need to uninstall the old version before installing a newer one. Alternatively, install `Daucord.user.js` in Firefox Android with Violentmonkey — no APK needed.

## Discord Phoenix (unofficial installer)

Releases also carry `DaucordPhoenix-Setup.exe`, a small standalone installer for Discord Phoenix, Discord's new native app. It is not made by Discord and it does not mod Phoenix: it downloads the pinned Phoenix build in `phoenix/pin.json` from Discord's own servers, verifies its size and SHA-256, unpacks it to `%LOCALAPPDATA%\Programs\Discord Phoenix`, and adds shortcuts plus an Apps & features entry. Discord only lets accounts in its Phoenix alpha past the start screen, and this installer does not change that.

```bat
DaucordPhoenix-Setup.exe --status
DaucordPhoenix-Setup.exe --install [--no-desktop] [--start]
DaucordPhoenix-Setup.exe --uninstall [--quiet]
```

To build it yourself, build the unpacker from `phoenix/unpacker` with Cargo, then run `phoenix/build.ps1`.

## Settings from Vencord or Equicord

Daucord keeps its files in `%APPDATA%\Daucord`. It does not touch Vencord's or Equicord's folders.

On first install, if Daucord has no settings yet, the installer copies `settings.json`, `quickCss.css`, `native-settings.json` and the files in `themes/` from Vencord or Equicord. Existing Daucord settings are backed up before anything is overwritten. You can run the same copy later from Migrate in the GUI or with `DaucordInstallerCli.exe migrate`.

Settings for Equicord-only plugins are ignored.

## Updates

Daucord checks GitHub when Discord starts. If a newer release exists, you get a notification. The files are downloaded, checked against the SHA-256 in the manifest and written to `%APPDATA%\Daucord\dist`. Discord restarts only when you click the restart notification. There is also an Update Now button under Settings → Daucord → Updater.

To publish a release, bump the version in `package.json`, regenerate `PLUGINS.md` (`pnpm generatePluginJson dist/plugins.json dist/plugin-readmes.json`, then `node scripts/renderPluginsMd.mjs`), push the commit, tag it `v<version>` and create a GitHub release. The workflow attaches the dist files, the generated manifest, the installer executables and the browser builds. A plain commit does not notify users.

## Plugins

Daucord ships **652 plugins** in total, including **16 Daucord-specific** plugins; **14 are enabled by default**. Vencord plugins are included, and `FunnyDiscord` has been removed. Full list with descriptions: [PLUGINS.md](PLUGINS.md).

| Plugin | What it does | Default |
| --- | --- | --- |
| DaucordPerf | Turns off animations and effects that cost CPU/GPU and memory | on |
| DaucordThemes | Fifteen built-in themes that apply without a restart | on, theme: None |
| DaucordClock | Draggable clock widget that remembers its position | off |
| DaucordMessageTools | Adds "Copy Creation Time" to the message context menu | on |
| GlobalBadges | Shows cross-mod profile badges from the GlobalBadges service to users who have the plugin | off |
| DaucordWaterReminder | Draggable water reminder with interval, desktop notification and custom sound settings | off |
| DaucordBadgeChanger | Client-side badge picker for your own profile, 79 presets plus a custom image and tooltip | off |
| DaucordSpotifyLyrics | Spotify lyrics in the player or in a draggable window; word timing, cache and a timing offset | off |
| DaucordSnowy | Winter theme with lightweight canvas snowfall that keeps working when animations are disabled | off |
| AntiNickname | Automatically resets a nickname someone assigned to you in a server | off |
| DmReadReceipt | Shows a Seen indicator on your DM messages | off |

Other plugins were adapted from GPL-3.0 forks: [Endcord](https://github.com/Endcord/Endcord), [Equicord](https://github.com/Equicord/Equicord), [Suncord](https://github.com/verticalsync/Suncord), [discord-plus](https://github.com/rossinskiy/discord-plus), [Kittycord](https://github.com/KittyCord-Production/Kittycord), [Renuxcord](https://github.com/Renuxchan/Renuxcord), [Plexcord](https://github.com/MutanPlex/Plexcord), [Velocity](https://github.com/RoScripter999/Velocity), [Zycord](https://github.com/izynu/Zycord-Client) and [Sernicord](https://github.com/Szmelc-INC/Sernicord). Plugins that need native modules, WASM, npm packages, external upload services, token handling or third-party telemetry were left out after source review. The ported ones are under `src/plugins`, and their settings are in the Daucord section of Discord's settings.

Endcord header bar buttons are mapped to Vencord's chat bar buttons, so ported plugins still have working controls.

The NEW badge follows plugin code: it shows on first launch for new plugins and after an update only for plugins whose code changed.

## Themes

Pick one of the fifteen built-in themes in DaucordThemes. They recolour Discord's CSS variables live, with no restart. QuickCSS and online theme links work as they do in Vencord, and the raw CSS files are in `themes/`.

## Branding

The logo source is `branding/daucord-logo.svg`, with PNG sizes from 16 to 1024 and a multi-size `daucord.ico` next to it. To regenerate the icon set:

```bat
powershell -ExecutionPolicy Bypass -File branding/make-icons.ps1
```

## Building from source

```bat
pnpm install --frozen-lockfile
pnpm build --dev
pnpm test:ts
pnpm lint
```

The output goes into `dist/`, which is where the installer reads `patcher.js` from. `dist/SHA256SUMS.txt` holds the checksums of the packaged installers.

## Security

See [SECURITY.md](SECURITY.md). Short version: no telemetry, no obfuscated code, the installer does not manage Discord processes, and updates are verified before they are applied.

## Licence

GPL-3.0-or-later, same as Vencord. Vencord's copyright headers are preserved: Vencord, Copyright (c) 2022 Vendicated and contributors. Daucord changes, Copyright (c) 2026 Daucord contributors.

Discord is a trademark of Discord Inc. This project is not affiliated with Discord Inc. Client mods may violate Discord's Terms of Service; use at your own risk.
