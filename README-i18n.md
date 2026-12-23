# BELIMON — FR / EN

Open `index.html`. The first launch offers French or English, with a choice in the header and settings available at any time. The preference is stored separately as `belimon_ui_language_v1` when local storage is available.

The presentation layer translates the existing interface, guide, accessible labels, dynamic messages and animations. It does not change combat values, class/item IDs, timers, simulation, asset files, save/export formats or audio. The game still saves canonical messages in their original language and preserves authored player, slot and waifu names. Old/custom messages not represented in the dictionary remain original; numbers and dates retain their original format. Rare generated outcomes and every possible combination of historic text have not been exhaustively played or proofread.

Tests:
- `node --test tests/tests/i18n.test.cjs` — dictionary and placeholder integrity.
- `CHROMIUM_PATH=/path/to/chromium node --test tests/tests/i18n.browser.test.cjs` — Playwright available to Node. Uses the exact stable commit (available in this branch's history) to create and resume an IndexedDB save, checks custom names, save equality across locale switches, menu/guide/settings, actual combat and chest/trap results, direct mobile index and unavailable preference storage.
- The 46 existing top-level Node regression scripts were run both before and after the localization changes. Both versions have the same 16 passing and 30 failing scripts. The pre-existing failures include obsolete historical version/branding assertions, old relative paths and missing asset paths. No existing test was altered; historical Python browser scripts were not re-run and need to select a language on first launch.
