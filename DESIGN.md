# DESIGN.md — Channel92 ("Universe → Planets" Chameleon System)

## Architecture: Universe Shell + Chameleon Planets
Channel92 separates **navigation chrome** from **content worlds**:
- **The Universe Shell** (Left Channel Dial + Top Planet Switcher + Right Live Tuner & Sources) uses a quiet, warm archival **Paper** (`#F5F2EA`) / **Ink** (`#141311`) frame so switching Channels never feels jarring.
- **The Planet Stage** shifts completely into the authentic native color palette, layout geometry, typography, and interaction grammar of the selected format tab (**Pure Planet Tabs** — no diluted mixed feed):
  1. **Reddit (`r/`)**: Classic forum canvas (`#DAE0E6` / `#0B1416`), left vote-gutter posts, Hot/Controversial/New sort, collapsible hairline comment trees, `#FF4500` upvote controls.
  2. **4chan (`/`)**: Authentic Yotsuba (`#FFFFEE` / `#F0E0D6` / `#789922` greentext / `#800000` maroon headers) and Tomorrow Dark (`#1D1F21` / `#282A2E` / `#B5BD68`) board with **Catalog Grid** and **Board Index** views, clickable `>>postNo` quote highlighting, and **Bump Thread**.
  3. **X Stream (`@`)**: Stark `#FFFFFF` / `#000000` `600px` high-velocity timeline, `#1D9BF0` accents, vertical thread connector spines, framed Quote-Tweets, and live universe hashtags.
  4. **Essays (`§`)**: Warm literary magazine front page (`#F7F4EC` / `#141311`), `Newsreader` serif display headlines & italic decks, lead feature essay + archive index, serene `65ch` full-article reader, and flat reader letters.

## Impeccable Craft Floor (Enforced Across Every Planet)
- Zero generic AI dark-blue SaaS card soup, zero 4px colored left accent bars on rounded boxes, zero nested rounded cards inside cards, zero Unicode glyphs standing in for icons (`lucide-react` 1.75px stroke throughout), zero faux-tech eyebrows/kickers.
- Self-hosted typography via `next/font/google`: `Newsreader` (serif display/essays), `DM Sans` (UI/body), `IBM Plex Mono` (`tabular-nums` strictly for channel numbers, post IDs, votes, and timestamps).
- Per-planet generation & background refill: every planet generates its own dedicated batch so every tab feels immediately populated.
