# Daucord for Android

A small native Android shell (single `WebView` activity) that loads
`discord.com` and injects the Daucord web bundle at document start, the same
way the browser extension and userscript builds run.

## How it works

- The app ships the standalone web bundle (`dist/Daucord.user.js`, produced by
  `pnpm buildWebStandalone`) as a bundled asset named `daucord.js`.
- On top of the bundle, a tiny userscript-manager polyfill
  (`GM_xmlhttpRequest` implemented with `fetch`, `unsafeWindow = window`) is
  prepended so the userscript build can run without Tampermonkey/Violentmonkey.
- Injection happens with `WebViewCompat.addDocumentStartJavaScript` for
  `https://*.discord.com/*` (pages in older WebViews fall back to
  `evaluateJavascript` on page start). Document-start injection is done by the
  browser itself, so Discord's CSP does not block it.
- Settings, themes and plugin data are stored by the web build itself
  (localStorage / IndexedDB), so logging in once persists across restarts.
- File uploads use the standard Android file picker, mic/camera access is
  requested at runtime and granted to the page when allowed.

## Building

GitHub Actions builds this on every release (see the `Android` job in
`.github/workflows/installer.yml`) and attaches `Daucord-Android.apk` to the
release. To build locally you need JDK 17 and the Android SDK:

```sh
pnpm install
pnpm buildWebStandalone
cp dist/Daucord.user.js android/app/src/main/assets/daucord.js
cd android && gradle :app:assembleRelease   # or ./gradlew once generated
```

Release builds are signed when the `DAUCORD_KEYSTORE`,
`DAUCORD_KEYSTORE_PASSWORD`, `DAUCORD_KEY_ALIAS` and `DAUCORD_KEY_PASSWORD`
environment variables are set; otherwise the APK is unsigned and will not
install. CI generates a throwaway debug keystore per run, so each release APK
has a different signature — uninstall the old app before installing a new
version.

## Limitations

- This is the Daucord web build inside a WebView, not the official Discord
  Android app: plugins that only exist in the desktop build are not included,
  and desktop-only native helpers are stubbed.
- Web push notifications are not wired up (no FCM), so Discord notifications
  only arrive while the app is open.
- Voice works through the WebView media stack (mic/camera permissions), but
  screen sharing uses the browser picker flow and may differ from desktop.
