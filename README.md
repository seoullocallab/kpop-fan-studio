# ✨ K-Pop Fan Studio

**3 free fan tools under one roof — 100% client-side, zero server, zero quota.**

Live: https://seoullocallab.github.io/kpop-fan-studio/

Photocard deco, Korean fan letters, concert LED signs and Hangul name lockscreens for K-Pop fans everywhere. No sign-up, no uploads, no ads.

## Tabs & deep links

The studio has **4 independent tabs** (the Concert LED sign was split out of the Fan Letter tab into its own tab, first in the row). Every tab has a URL hash so any tab can be linked directly:

| # | Tab | Hash |
| --- | --- | --- |
| 1 | 💡 Concert LED (default) | `#led` |
| 2 | 💌 Fan Letter | `#letter` |
| 3 | ✨ Photocard Deco | `#photocard` |
| 4 | 🔒 Bias Lockscreen | `#lockscreen` |

Opening `https://seoullocallab.github.io/kpop-fan-studio/#led` (or `#letter`, `#photocard`, `#lockscreen`) activates that tab immediately; with no hash the first tab (Concert LED) opens. Switching tabs updates the hash with `history.replaceState` — no page reload, no extra history entry and no extra GoatCounter pageview. On narrow screens (≤820px, including 390px phones) the 4 tabs lay out as a clean 2×2 grid with no horizontal overflow.

## The 3 tools

### 📸 Photocard Deco — Online Top-Loader Studio
- Upload any local photo (processed 100% in your browser with Canvas — it never leaves your device).
- **Photo shape** selector: **Rectangle**, **Rounded**, **Circle**, **Heart** — clean Canvas masking with zero buffering (no AI model download). Rectangle fills the whole inner photo area edge-to-edge; Rounded / Circle / Heart are borderless cutouts that float over the background, with a **Move photo / Move shape** drag-mode toggle and a **Shape size** slider (50%–115%, default 88%) to move and resize the cutout anywhere on the card (Reset restores position & size). Transparent PNGs (like iPhone subject cutouts) work automatically too! Stickers and the Hangul phrase always render on top of the photo/shape.
- 5 frames: **Holographic**, **Y2K Chrome**, **Pastel Sparkle**, **Birthday Cafe**, **Polaroid**.
- **6 preset backgrounds** (no photo needed): **Dreamy Aurora**, **Starry Night**, **Pastel Checkered**, **Y2K Sunset**, **Soft Clouds**, **Minimal Bias Color** (built from your Primary & Accent colors). An uploaded photo renders on top — picking another preset background only changes what is behind the photo (the photo stays on top), and **Use Preset Background** / **Use My Photo** toggles the photo on and off.
- **12 cute hand-drawn Canvas stickers**: **Heart, Star, Ribbon, Crown, Sparkles, Wings, Butterfly, Cherry, Cat Ears, Moon, Music Note, Clover** — tap to add, drag to move, shuffle to rearrange.
- Hangul fan phrases: 오늘도 내 최애 · 빛나는 너 · 사랑해 · 생일 축하해 · 평생 응원해.
- 5 font styles (Noto Sans, Jua, Nanum Pen Script, Black Han Sans, Gowun Batang), zoom + drag-to-pan, 1-click **Download PNG** (880 × 1360).

### 💌 Korean Fan Letter & Concert LED Board
- **Fan Letter Generator**: pick occasion (Comeback, Birthday, Concert, Daily Support, Thank You) + tone + bias nickname → 3 natural Korean messages ready for Weverse/Bubble, each with romanization and English meaning, plus **Copy Korean** / **Copy all**.
- **6 Korean fan letter tones** × 5 occasions × 3 variations = **90 ready-to-send messages**: 💛 **Sweet & Warm**, 🙇 **Polite & Respectful**, 🎀 **Cute & Playful**, 🔥 **Hype & Energetic**, 🌙 **Emotional & Poetic** (gentle lyrical 해요체), 💌 **Bestie / Casual** (warm 반말).
- Korean particles (이/가, 은/는, 을/를, 아/야) adapt automatically to the nickname's final syllable.
- **Concert LED Sign Mode**: custom text or preset cheering phrases (each preset chip shows its **English meaning** in small muted text, e.g. `사랑해` / `I love you`), **quick-insert symbol buttons** (`❤️ 🎤 💎 ♡ ★ ☆ ⭐ ✨ 👑 🎀 🔥 🫶 💜 🩷 ⚡`) right under the sign text input, **Primary & Accent** neon color pickers plus a **Symbol / Heart color** picker (default vivid red `#FF2E54`; Pink, Purple, Gold, White + custom) so `❤️ ♡ ★ ☆` pop vividly while emoji such as `⭐ ✨ 🎤 💎` keep their full colors, crisp neon text with finer LED dot-matrix, background colors, Glow / Pulse / Scroll toggles, 5 font styles, and **Fullscreen LED Mode** for concerts (portrait or landscape) — including a **🔄 Landscape / 🔄 Portrait** rotate button beside **✕ Exit** that turns the whole fullscreen sign 90° to fill the phone screen even with rotation lock on (Escape or Exit resets it).

### ✨ Bias Color & Hangul Name Lockscreen
- Type an English name → smart client-side Hangul transliteration (editable), choose a Hangul vibe phrase, pick a fandom-inspired color duo, and get a live 9:16 lockscreen preview → **Download Lockscreen PNG** (1080 × 1920).
- **6 wallpaper design styles** drawn on Canvas and dynamically adapting to your **Primary & Accent** colors: ✨ **Dreamy Aura** (soft glowing aura orbs + bokeh), 🌌 **Starry Night** (deep sky, twinkling 4-point stars, glowing crescent moon, constellations), 🪩 **Y2K Holo** (diagonal iridescent holo waves, pixel/Y2K stars, chrome-tint highlights), ☁️ **Pastel Clouds** (layered pastel sky, fluffy soft-lit clouds, warm glow), 🎀 **Coquette Grid** (pastel gingham/grid + bows & hearts border), 🖤 **Minimal Editorial** (magazine color blocks + thin hairline frame). Text stays crisp on every style thanks to built-in contrast scrims/glow.
- **↺ Reset** restores the defaults (wallpaper design back to ✨ Dreamy Aura).
- **12 curated fandom-inspired palettes** (no trademarked names): Bora Violet, Pink & Noir, Rose & Serenity, Neo Mint, Sapphire Blue, Ruby Red, Coral Sunset, Pastel Lilac, Emerald Glow, Midnight Silver, Warm Peach, Starlight Gold — plus **Primary & Accent** custom color pickers.
- Optional **local background photo** (processed 100% locally) with an adjustable dimming overlay + color tint so your Hangul name stays crisp.
- 5 font styles.

## Privacy

- **100% Private: Your photos stay on your device and are never uploaded.** All photo and Canvas processing happens in your browser.
- The only external resource is the Google Fonts stylesheet for the font style selector; fonts fall back to system fonts when offline.

## Share & Feedback

- **🔗 Share** button in the header (next to ☕ Support on Ko-fi): uses the Web Share API on mobile (`navigator.share` with title, text and `https://seoullocallab.github.io/kpop-fan-studio/`), and falls back to copying the link with a toast ("Studio link copied! Share with your fandom 💜") on desktop or when sharing is unavailable.
- **💬 Send Feedback / Request a Feature** link in the footer opens `mailto:koreansumilim@gmail.com?subject=K-Pop%20Fan%20Studio%20Feedback`, with a 1-click **Copy email** button beside it.

## Customize

Edit [`config.js`](config.js):

```js
window.KPOP_FAN_STUDIO_CONFIG = {
  kofiUrl: "", // e.g. "https://ko-fi.com/yourname" — opens your Ko-fi page
  goalLabel: "Keep K-Pop Fan Studio 100% Free & Ad-Free"
};
```

- The **☕ Support on Ko-fi** buttons appear in the header and below every tool result.
- When `kofiUrl` is empty, clicking opens a friendly "coming soon" modal with the contact email `koreansumilim@gmail.com`.

## Run locally

No build step — just serve the folder:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works, though serving over `http://localhost` is recommended for clipboard features.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, all 3 tool panels, Ko-fi modal, LED fullscreen overlay |
| `styles.css` | Full responsive dark/pastel design system |
| `app.js` | All logic: Canvas rendering, transliteration, fan letter templates, LED animations, fonts |
| `config.js` | Ko-fi URL + goal label |
| `.nojekyll` | GitHub Pages: skip Jekyll processing |

## Deploy (GitHub Pages)

This folder is already deployed at https://seoullocallab.github.io/kpop-fan-studio/ (branch `main`, root). To publish a copy, push the folder to a GitHub repository and set **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

## Promo & branding assets

| File | Purpose |
| --- | --- |
| `PROMO_COPY.md` | Ready-to-copy English promo templates for X (Twitter) and TikTok + hashtag sets + alt text |
| `branding/seoul_local_lab_avatar.png` | Seoul Local Lab avatar (800×800) — old dark version, replaced 2026-12-24 |
| `branding/seoul_local_lab_cover.png` | Seoul Local Lab Ko-fi cover banner (1200×400) — old dark version, replaced 2026-12-24 |
| `branding/seoul_local_lab_avatar_pastel.png` | **Current** Seoul Local Lab avatar (800×800, pastel) — Ko-fi / social profile |
| `branding/seoul_local_lab_cover_pastel.png` | **Current** Seoul Local Lab Ko-fi cover (1200×400, pastel) |
| `branding/favicon_pastel.svg` | Site favicon + header/footer brand mark — pastel disc + N Seoul Tower line art |
| `branding/og_kpop_fan_studio_pastel_1200x630.png` | Open Graph / Twitter card image (1200×630, pastel) — file kept; not linked in the page head while the dark theme is active |
| `branding/apple_touch_icon_180.png` | Apple touch icon (180×180, pastel) |
| `branding/make_pastel_branding.py` | Pillow script that builds the pastel favicon / OG image / icons |
| `promo/idol_character.png` | Fictional illustrated idol character (original, no real celebrity) |
| `promo/pin_01_photocard_deco.png` | Pinterest pin 1000×1500 — Photocard Deco showcase |
| `promo/pin_02_led_lockscreen.png` | Pinterest pin 1000×1500 — Concert LED + Hangul Lockscreen showcase |
| `branding/make_branding.py` · `promo/make_promo_pins.py` | Pillow scripts that build the old branding and pins |

### Site theme & brand icons (2026-12-24)

The site theme stays on the original concert dark / navy palette (`#0B0718` base, neon pink → violet → sky gradient) — restored on 2026-12-24 after the pastel restyle, per the owner's request that the dark style fits K-Pop Fan Studio better. Only the brand icons keep the pastel **Seoul Local Lab** identity: header/footer N Seoul Tower mark (`favicon_pastel.svg` line art), `<link rel="icon">` `branding/favicon_pastel.svg`, and `<link rel="apple-touch-icon">` `branding/apple_touch_icon_180.png`. The pastel avatar / cover / OG image files remain in `branding/` for Ko-fi and social profiles (see the table above), matching the pastel Ko-fi page. The page `<head>` keeps only the favicon and apple-touch-icon from the pastel set; the canonical/OG/Twitter meta added during the restyle were rolled back with the theme (a dark-theme OG card can be re-added later if wanted).

Live Ko-fi support page: https://ko-fi.com/seoullocallab · Pinterest pins: https://www.pinterest.com/pin/249386898112841185/ and https://www.pinterest.com/pin/249386898112841220/ (`Seoul Travel & K-Pop Guide` board).

## Credits & disclaimer

- Fonts: Noto Sans KR, Jua, Nanum Pen Script, Black Han Sans, Gowun Batang via Google Fonts (SIL Open Font License).
- Made with love for every fandom. Not affiliated with any artist or entertainment company. No real idol names, logos or photos are included.
