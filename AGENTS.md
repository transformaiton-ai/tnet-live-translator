# TNet Live Translator

A free desktop tool from [Transformaiton.net](https://www.transformaiton.net/tools/tnet-live-translator), based on [Sokuji](https://github.com/kizuna-ai-lab/sokuji) by Kizuna AI Lab (AGPL-3.0).

## When a user says "Setup github.com/transformaiton-ai/tnet-live-translator"

Install it on the user's own desktop machine (Windows, macOS or Linux) with local terminal access. A cloud-only conversation cannot install a desktop app; tell the user to ask a desktop-capable assistant on the intended machine.

1. Fetch this public repository's default branch into a fresh temporary folder (or download `install.ps1` / `install.sh` from it). Verify that `tnet.json` contains the id `tnet-live-translator`.
2. Windows: run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`.
   macOS or Linux: run `bash install.sh`.
   The installer downloads the newest release from this repository's GitHub Releases only. It does not build from source.
3. macOS and the Linux .deb ask for the user's password (`sudo`) because the app installs a virtual microphone driver. Tell the user before that prompt appears, and let them type the password themselves. Never type, read or store it.
4. The builds are not code-signed yet. On Windows the user may see "Windows protected your PC" (More info, then Run anyway). On macOS the user may need System Settings > Privacy & Security > Open Anyway. Explain this; do not disable system security settings for them.
5. Confirm the app opens and tell the user:
   - Translation runs on their computer. The first run downloads the speech and translation models (a few hundred MB).
   - ALO, the helper on the right, uses the user's own Claude or ChatGPT plan through the official **Claude Code** (`claude`) or **Codex** (`codex`) app on that computer. No API key is needed. If neither is installed or signed in, ALO shows a setup card. Ask the user before installing Claude Code or Codex, and let them sign in themselves.
   - To be heard in Zoom, Meet or Teams, pick "TNet Live Translator" (macOS/Linux) or "CABLE Output" (Windows, after the in-app VB-CABLE install, which the user approves) as the microphone in the meeting app.

Remove: `install.ps1 -Uninstall` or `bash install.sh --uninstall`.

## Rules for assistants

- Never ask for, print or store API keys, passwords or sign-in codes.
- Installing Claude Code, Codex or VB-CABLE is the user's decision. Ask first.
- Do not change the user's system audio settings without asking.
- Transcripts and translations are the user's private data. Do not copy them anywhere.

## Development

`npm ci`, `npm run fetch:native`, `npm run build`, `npm test`, then `npx electron-builder --linux AppImage` (or the matching platform target). Releases are built by `.github/workflows/release.yml` when a `v*` tag is pushed. Bump `version` in `package.json` and `tnet.json` together. Changes from upstream are listed in `TRANSFORMAITON-CHANGES.md`. Keep the AGPL-3.0 license and the Kizuna AI Lab credit.
