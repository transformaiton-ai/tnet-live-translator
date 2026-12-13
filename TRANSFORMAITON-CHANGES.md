# Changes made by Transformaiton

TNet Live Translator is a modified version of **Sokuji** by Kizuna AI Lab
(https://github.com/kizuna-ai-lab/sokuji), imported at commit
`d93d69eadb13f4761153d227454268bdfbd53310` (December 11, 2026). Sokuji is licensed under the
GNU Affero General Public License v3.0, and so is this modified version (see `LICENSE`).
As section 5 of that license asks, this file lists what was changed and when.

## December 13, 2026 (version 1.0.0)

- **Name and brand:** renamed to TNet Live Translator (app id `net.transformaiton.livetranslator`);
  new icons, logo, colors (dark navy with cyan and gold) and fonts (DM Sans, Bricolage Grotesque);
  all 30 interface languages updated with the new name.
- **ALO helper:** new side panel (`src/components/Alo/`) with the Transformaiton mascot. It explains
  phrases, suggests replies, checks translations and sums up calls, and has a few playful moves.
- **Your own Claude or ChatGPT plan:** new `electron/tnet-plan-bridge.js` answers the app's
  OpenAI-compatible text requests through the official Claude Code (`claude -p`) or Codex
  (`codex exec`) apps already signed in on the computer. No API key is stored or needed.
- **Providers:** the choice is narrowed to translation on this device (native engine or in-browser)
  plus "Claude or ChatGPT (your plan)" for notes and ALO. Paid realtime cloud services, the Kizuna AI
  account, Microsoft Edge voices and Bing translation are switched off in this build. Their code is
  kept unchanged in `src/providers/` for anyone who wants to turn them back on.
- **No account, no tracking:** the Kizuna AI backend, PostHog analytics and the mobile beta check are
  switched off.
- **Updates and installers:** the updater, installer names and release workflow now point to
  `github.com/transformaiton-ai/tnet-live-translator`. Added `install.ps1`, `install.sh`, `tnet.json`
  and `AGENTS.md`. The upstream build workflows are kept in `docs/upstream/`.
- **Tests:** test files that check Sokuji's own provider list, account screens or brand text are
  excluded in `vitest.config.ts` (listed there); tests were added for the plan bridge.

All other code is Sokuji's own work. Thank you, Kizuna AI Lab.
