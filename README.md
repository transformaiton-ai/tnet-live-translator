# TNet Live Translator

**Talk in your language. They hear theirs. ALO helps along the way.**

A free live translator for your calls and meetings. It listens, writes what is said and translates it as you speak, right on your computer. ALO, the Transformaiton robot, sits beside it to explain a phrase, suggest a reply or sum up the call, using the Claude or ChatGPT plan you already pay for. No API keys, no account. From [Transformaiton.net](https://www.transformaiton.net/tools/tnet-live-translator).

![TNet Live Translator with ALO](docs/screenshot.png)

## Install

Paste this into Claude Code, Codex, Cursor, Gemini CLI or another AI coding assistant on your computer:

```
Setup github.com/transformaiton-ai/tnet-live-translator
```

Your assistant follows [AGENTS.md](AGENTS.md): it downloads the newest release, installs it and opens it.

Or install it yourself:

- **Windows** (PowerShell):

  ```
  irm https://raw.githubusercontent.com/transformaiton-ai/tnet-live-translator/main/install.ps1 | iex
  ```

- **macOS / Linux** (Terminal):

  ```
  curl -fsSL https://raw.githubusercontent.com/transformaiton-ai/tnet-live-translator/main/install.sh | bash
  ```

Or download the installer for your system from [Releases](https://github.com/transformaiton-ai/tnet-live-translator/releases/latest).

The app is new and not code-signed yet. On Windows click **More info**, then **Run anyway**. On macOS, if it is blocked, open **System Settings > Privacy & Security** and click **Open Anyway**.

## What it does

- **Live captions and translation:** pick the language you speak and the one you want. Words show up as people talk, with the translation underneath.
- **Private by design:** speech recognition and translation run on your own computer. Your voice is not sent to any cloud service.
- **Speak into Zoom, Meet or Teams:** the app can read the translation aloud into a virtual microphone, so the other side hears your words in their language. Choose **TNet Live Translator** (macOS, Linux) or **CABLE Output** (Windows, after the free VB-CABLE install the app offers) as the microphone in your meeting app.
- **Hear the other side:** it can also listen to the meeting's sound and translate what others say for you.
- **Floating subtitles:** a small always-on-top bar shows the translation over any app.
- **History and recaps:** every session is saved on your computer. Ask ALO for a recap with decisions and to-dos.
- **30 interface languages.**

## ALO, your helper

ALO lives on the right side of the window (the robot button in the title bar shows or hides it).

- **Explain that:** what did they just mean?
- **Help me reply:** a short answer you can say next.
- **Check translations:** ALO reads the last lines and fixes anything that sounds wrong.
- **Sum up the call:** the key points, decisions and next steps.

ALO thinks with your own **Claude** plan (through the free [Claude Code](https://docs.anthropic.com/en/docs/claude-code) app) or your **ChatGPT** plan (through OpenAI's free [Codex](https://github.com/openai/codex) app). Install one, sign in once, and ALO finds it. Pick which in ALO's **Brain** menu. If neither is set up, the translator still works; ALO just shows you how to connect.

ALO also has a personality: leave him alone and he falls asleep, poke him and he dances, does a flip or worse. Turn on **Quiet mode** for serious calls. He never plays while you are live.

## Requirements

- Windows 10 or 11 (64-bit), a recent macOS (Apple Silicon or Intel), or a recent 64-bit Linux (Ubuntu 22.04 or newer works best).
- 8 GB of memory or more, and about 2 GB of free disk space for the speech and translation models (downloaded on first use).
- A microphone. For ALO: Claude Code or Codex signed in to your plan.

## Remove

- Windows: `install.ps1 -Uninstall`, or Settings > Apps.
- macOS / Linux: `bash install.sh --uninstall`.

## Credits and license

TNet Live Translator is built on **[Sokuji](https://github.com/kizuna-ai-lab/sokuji)** by **Kizuna AI Lab**, a great open-source live translator. Thank you for sharing it. What we changed is listed in [TRANSFORMAITON-CHANGES.md](TRANSFORMAITON-CHANGES.md).

Like Sokuji, this app is free software under the **GNU Affero General Public License v3.0** ([LICENSE](LICENSE)). You can use, study, share and change it; if you share a changed version, share its source too. Other open-source parts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The ALO character, the Transformaiton name and logo belong to Transformaiton and are not covered by the license.

Sokuji's original README is kept in [docs/upstream/SOKUJI-README.md](docs/upstream/SOKUJI-README.md).

---

Made with care by [Transformaiton.net](https://www.transformaiton.net). [Book a free intro call](https://www.transformaiton.net) to see what AI can do for your business.
