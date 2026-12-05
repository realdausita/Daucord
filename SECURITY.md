# Security

Daucord collects no usage data and ships no obfuscated code. The installer does not manage Discord processes, and updates are checked before they are used.

## What is in the repository

All source is here. Production builds are minified with esbuild. There is no obfuscation and no embedded binary. `pnpm build --dev` reproduces the output from source.

Dependencies are installed from the lockfile with `pnpm install --frozen-lockfile`.

NoTrack is on by default and blocks Discord's analytics and crash-reporting requests. The installer only touches local files. The client itself talks to Discord's CDN and, if you enable it, the Vencord Cloud backend. Update checks contact GitHub for releases and upstream tags. Anything else is contacted only by a plugin or theme you enabled.

A release manifest carries SHA-256 hashes for every file it replaces, and the downloaded installer is checked against the digest GitHub publishes for the asset. A mismatched download is discarded.

The installer never starts, stops or restarts Discord. It changes the `resources/app.asar` entry point, keeps Discord's original file as `_app.asar`, backs up another mod's injector separately and rolls back its changes if a step fails.

## Check it yourself

```bat
pnpm install --frozen-lockfile
pnpm test:ts
pnpm lint
pnpm build --dev
```

`dist/SHA256SUMS.txt` has the hashes of the packaged installers. You can send them to VirusTotal or any other scanner. If a scanner flags something, the code is here so it can be traced back to a line.

## Known false positive: the unsigned installer

Windows Defender sometimes reports `Trojan:Win32/Wacatac.C!ml` for `DaucordInstaller.exe`. The `!ml` suffix means a machine-learning guess, not a known malware signature, and Wacatac is a family name that is frequently attached to harmless unsigned programs. The installer is a tiny C# program compiled with Windows' own `csc.exe`; it embeds Daucord's built JavaScript payload as resources and, only on the self-update path, starts the newer installer after checking its SHA-256 against the digest GitHub publishes.

What makes the heuristic nervous is the shape, not the code: an unsigned executable, downloaded from the internet (Windows marks it with the "downloaded" zone), that carries megabytes of embedded JavaScript and can run another executable. That is also why the fix is trust, not code: a code-signing certificate and Microsoft's SmartScreen reputation.

Until then:

- Compare the downloaded installer's SHA-256 with the `digest` GitHub lists for the release asset (and `dist/SHA256SUMS.txt` for the packaged one): `Get-FileHash .\DaucordInstaller.exe -Algorithm SHA256`.
- Choose "More info" → "Run anyway" in the SmartScreen dialog, or remove the download mark first: right-click the file → Properties → Unblock, or `Unblock-File .\DaucordInstaller.exe`.
- If Defender already quarantined it, restore it from Windows Security → Virus & threat protection → Protection history and allow it.
- You can also report it to Microsoft as a false positive at <https://www.microsoft.com/en-us/wdsi/filesubmission>, which is what usually gets the detection removed for everyone.

The installer does not need network access to install; you can also install manually with the CLI or from source (see README).

## Report a problem

If you find a security issue, tell the repository owner privately instead of opening a public issue.

## Out of scope

Discord itself is not covered here. Themes and plugins you load from QuickCSS or online theme links are your own responsibility. Only use sources you trust.
