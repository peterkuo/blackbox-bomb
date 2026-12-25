# Blackbox Bomb

Live app: https://peterkuo.github.io/blackbox-bomb/
Source: https://github.com/peterkuo/blackbox-bomb
More free offline tools: https://peterkuo.github.io/webApps/

**Blackbox Bomb** is a minimalist, zero-dependency, 100% offline pass-the-phone party game with a hidden fuse. Designed like a quiet matte mechanical timer (Dieter Rams / Braun inspired), exact remaining time is **never** shown during play—only an accelerating WebAudio heartbeat tick and concentric radial pulse warn the table that detonation is near.

> Current release: `v001 · Beta`

## Key Features

- **3-second quick start**: Choose from **All Mixed** or 4 themed decks (**Dinner & Drinks**, **Camp & Roadtrip**, **Family & Kids**, **Rapid Categories**), plus a local **Custom Prompt Deck** saved in `localStorage`.
- **280 handcrafted prompts**: 140 unique prompts in Traditional Chinese (`zh-TW`) and 140 in English (`en`).
- **3 hidden fuse ranges**:
  - **Fast**: 15–30 seconds
  - **Standard**: 20–45 seconds
  - **Torture**: 30–60 seconds
- **Prompt flow toggle**: Switch between **New per turn** (fresh prompt every pass) and **Same prompt relay** (everyone answers the same prompt until detonation).
- **Anti-drop tactile controls**: Giant bottom **NEXT PLAYER** switch with anti-double-tap debounce (`220ms`) and a clearly separated **PASS (−3s)** penalty button that swaps prompts instantly while subtracting 3 seconds from the hidden fuse and triggering a warning chirp.
- **Dramatic detonation recap**: High-contrast strobe flash (respects `prefers-reduced-motion`), vibration pattern (where supported), WebAudio boom + klaxon siren, fatal prompt display, survived pass count, penalty count, revealed actual fuse duration, and persistent **Best Streak**.
- **Pure WebAudio synthesis**: Zero audio files, zero CDNs, zero external fonts, zero image assets downloaded at runtime.
- **18-language interface shell**: Complete UI translations across 18 locales including Arabic RTL layout (`?lang=` supported). Built-in prompts are provided in English and Traditional Chinese.

## Platforms & Install

Works on iOS Safari, Android Chrome, and desktop browsers (keyboard shortcuts: `Space` / `Enter` Next, `P` Pass −3s, `Esc` Abort, `Ctrl+S` / `⌘S` Download offline HTML).

- **iPhone / iPad**: Safari → Share → Add to Home Screen → Add.
- **Android**: Chrome → `⋮` menu → Install or Add to Home screen.
- **Portable offline copy**: Open `?` → **Download offline HTML** to save a self-contained single HTML file that never auto-updates.

## Offline & Privacy

- All prompts, custom decks, sound preferences, and best-streak records stay strictly on your device in `localStorage`. No accounts, no uploads, no tracking parameters.
- When opened online on the official GitHub Pages origin (`https://peterkuo.github.io/blackbox-bomb/`), one anonymous page view is counted via [GoatCounter](https://www.goatcounter.com/help/pixel) using the fixed path `/blackbox-bomb/` (`credentials: 'omit'`, `referrerPolicy: 'origin'`). Local previews, `file://` offline HTML files, and archived versions never send analytics.
- See [docs/RIGHTS.md](docs/RIGHTS.md) for asset provenance and licensing details.

## Development

```bash
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node tools/smoke.mjs
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](LICENSE) © 2026 TaiOne.
