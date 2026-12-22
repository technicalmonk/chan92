# DESIGN.md — Channel92 Visual World ("Warm Editorial Broadsheet")

## Aesthetic Direction
**Archival Print meets Late-Night Cable Guide.**
Channel92 rejects the default cold blue-black AI SaaS aesthetic (`#090B10`, rounded cards inside cards, glowing pills, colored left accent bars). Instead, it uses a calm, tactile **Warm Paper** default theme paired with an optional **Warm Carbon** dark mode—inspired by literary magazines (*The Paris Review*, *n+1*), crisp broadsheet typography, and high-signal readers (*Readwise*, *Are.na*, *Substack*).

## Color System (Tokens Only — No Raw Arbitrary Grays)
### Light Mode (Default — "Newsprint")
- `--bg`: `#F5F2EA` (warm archival paper)
- `--surface`: `#FCFBF7` (clean reading sheet)
- `--surface-subtle`: `#EDE8DC` (quiet control fill / hover)
- `--rule`: `#DDD5C6` (1px hairline structural divider)
- `--rule-strong`: `#C7BDA9` (active border / input edge)
- `--ink`: `#181614` (primary warm charcoal ink, ≥14:1 contrast on ground)
- `--ink-secondary`: `#4E4840` (secondary prose & metadata, ≥6.8:1 contrast)
- `--ink-muted`: `#746C61` (timestamps, subtle counts, ≥4.6:1 contrast)
- `--accent`: `#B83B1D` (editorial vermilion — primary CTA & active channel indicator)
- `--accent-ink`: `#FCFBF7`

### Dark Mode (Optional Toggle — "Late-Night Ink")
- `--bg`: `#141311` (warm carbon — never cold navy/indigo)
- `--surface`: `#1B1916`
- `--surface-subtle`: `#25221D`
- `--rule`: `#2E2A24`
- `--rule-strong`: `#423C33`
- `--ink`: `#EFECE4`
- `--ink-secondary`: `#B6AFA3`
- `--ink-muted`: `#8B8478`
- `--accent`: `#E05A3A`
- `--accent-ink`: `#141311`

### Format Semantic Hues (Used Sparingly on Labels/Icons — Never 4px Card Bars)
- **Reddit**: `#C94A22` (light) / `#F06A42` (dark)
- **4chan**: `#3D7A37` (light) / `#76B86C` (dark) — authentic greentext & board tag
- **X Stream**: `#1D6FA5` (light) / `#5CB3E8` (dark)
- **Blog**: `#9A6312` (light) / `#E3A94B` (dark)

## Typography (Self-Hosted via `next/font/google`)
- **Display & Essay Headlines**: `Newsreader` (optical serif, weights 400–600 + italic for pull-quotes & decks, tight `-0.02em` tracking).
- **UI & Body Prose**: `DM Sans` (clean humanist grotesque, 15px body with `1.65` line-height, `65–72ch` reading measure).
- **Data, Channel Numbers & Post IDs**: `IBM Plex Mono` (`font-variant-numeric: tabular-nums` strictly for channel numbers `01`, `No.92481022`, timestamps, and vote counts—never as decorative costume).

## Structural Rules (Impeccable Craft Floor)
1. **No nested cards.** Feed items live in a continuous vertical column separated by 1px hairline rules (`border-b border-[var(--rule)]`). Nested comments use vertical thread hairlines (`border-l border-[var(--rule)] pl-4`), never boxes inside boxes.
2. **No one-sided accent bars on rounded boxes.** Identify formats by their native typography, compact header grammar (`r/subreddit`, `/lit/`, `@handle`, publication masthead), and crisp hairline structure.
3. **No eyebrows/kickers above headings** and **no rounded-square icon tiles** as logos. Use a pure typographic wordmark (**Channel92**) with a crisp vermilion channel-dot indicator.
4. **Real icons only (`lucide-react`)** at consistent `1.75` stroke weight—zero Unicode/emoji substitutes (`▲`, `♥`, `↻`, `💬`).
5. **Browser surface craft**: custom text selection tint (`--accent` at 18%), styled focus rings (`outline-2 outline-offset-2`), subtle custom scrollbars, and `tabular-nums` on every counter.
6. **Accessible contrast & motion**: WCAG AA ≥4.5:1 on all body and muted text; calm, purposeful transitions (`150ms cubic-bezier(0.16, 1, 0.3, 1)`), honoring `prefers-reduced-motion`.
