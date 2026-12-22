# Channel92 — Product, UX & Technical Architecture Blueprint

> [!NOTE]
> This blueprint supersedes the April 2025 Chan92 v1 docs (`docs/prd.md`, `docs/technical-architecture.md`, `docs/user-flow.md`). Once approved, we will archive v1 to a `legacy-v1` git branch and scaffold the fresh **Channel92** monorepo in `E:\AI\chan92`.

---

## 1. Product Vision: "Tune Your Own Endless Internet"

Original **Chan92** solved a fun problem—turning an uploaded book into simulated Reddit, 4chan, Twitter, and Blog discussions—but it was locked to a desktop browser, manual PDF uploads, and local LLM servers.

**Channel92** expands that spark into a **cross-platform (iOS, Android, Web) endless content generation system** that transforms *any* of a user's interests—and optionally their uploaded books, articles, PDFs, or notes—into a seemingly infinite stream of digestible, entertaining, multi-perspective simulated internet content.

### What Changes from v1 → Channel92

| Dimension | Chan92 v1 (April 2025) | Channel92 (Reboot) |
| --- | --- | --- |
| **Core Unit** | Static uploaded PDF book | Dynamic **Channel** (interests/topics + optional attached sources) |
| **Consumption Loop** | One-shot generate per book | **Seemingly unlimited scrollable feed** with on-demand thread depth & pre-buffering |
| **Inputs** | PDF files only (EPUB/MOBI planned) | Topics/prompts, vibe controls, **plus** PDF, EPUB, Markdown/TXT, and web URLs |
| **Formats** | Reddit, 4chan, Twitter, Blog (static tabs) | Same 4 iconic formats, unified in a scrollable feed *or* filtered/split by format |
| **Platforms** | Local Next.js web app only | Native **iOS & Android (Expo React Native)** + **Web (Next.js)** |
| **AI & Sync** | Local LM Studio / Koboldcpp, local storage | **Cloud-first**: Vercel AI Gateway + Neon (Lakebase Postgres, Auth, Object Storage) |

---

## 2. Core Product Mechanics

### 2.1 Channels (The Broadcast Metaphor)
Users build their own dial of **Channels** (e.g., *CH 01: Late-90s Cyberpunk & Gibson*, *CH 02: Roman Urban Logistics*, *CH 03: Dune Deep Read*, *CH 04: Indie Game Audio*). Each channel has:
- **Interest Profile**: Primary topic, sub-topics/tags, optional custom instructions ("focus on worldbuilding and political allegories"), and an auto-generated channel number/badge.
- **Format Mix**: Toggle which simulated platforms appear on the channel (**Reddit**, **4chan**, **X / Microblog**, **Blog**), with optional weighting.
- **Vibe & Depth Controls**: Simple tuners users can adjust anytime:
  - *Tone*: Serious / Analytical ↔ Casual / Playful ↔ Chaotic / Shitpost
  - *Depth*: Quick Bites ↔ Deep Dives
  - *Perspective*: Fan / Enthusiast ↔ Skeptic / Contrarian ↔ Mixed Debate
- **Attached Sources (Optional)**: Zero, one, or many books/PDFs/EPUBs/articles/URLs attached to the channel. When sources are attached, generated threads naturally cite passages, react to chapters, and argue over quotes; when no sources are attached, the channel generates freely from the interest profile.

### 2.2 The Four Classic Digestible Formats
Each format is rendered with authentic structural cues (while remaining clean, fast, and readable on both 6-inch mobile screens and desktop monitors):

1. **Reddit Thread (`reddit`)**
   - Subreddit name (`r/...`), flair badge, post title, body text, simulated OP username, upvote counter, and collapsible nested comment trees (with controversial/humorous/insightful replies).
   - Actions: expand/collapse branches, sort comments (*Best / Controversial / New*), **"Generate more replies"**.
2. **4chan Board Thread (`chan`)**
   - Board tag (`/lit/`, `/g/`, `/his/`, `/x/`, etc.), OP with post ID (`No. 92481022`), anonymous or tripcode poster, `>greentext` lines, `>>quote` clickable reply links, and rapid-fire thread cadence.
   - Safe-by-default prompt guardrails preserve the witty/skeptical/greentext cadence while preventing slurs or harmful content.
   - Actions: tap `>>postID` to highlight/jump, toggle compact/full view, **"Bump thread"** (generate 5–8 new replies).
3. **X / Microblog Stream (`tweet`)**
   - Standalone hot takes, multi-tweet threads (`1/6`), quote-posts, reply chains, handles, display names, hashtags, and simulated engagement counts.
   - Actions: expand thread, tap hashtag to spin a mini-feed or steer the channel, **"Generate quote-tweets"**.
4. **Blog / Essay Post (`blog`)**
   - Publication name, article headline, subtitle, read-time estimate, author bio blurb, structured Markdown sections/pull-quotes, and a simulated reader comment section.
   - Actions: clean reading mode, table of contents on Web, **"Generate counter-essay"**.

### 2.3 The "Seemingly Unlimited" Feed & Steering Loop
- **Pre-Buffered Infinite Scroll**: Each channel maintains a rolling buffer of unread generated items (target: 8–12 ready items ahead of the user's scroll position). Crossing the low-water mark triggers background batch generation so scrolling stays fluid.
- **On-Demand Depth ("Dive Deeper")**: Feed cards show digestible previews; tapping opens the full thread and lets the user expand replies or **Remix Format** (e.g., *"See this Reddit post reacted to as a 4chan thread"*).
- **Lightweight Feedback Steering**:
  - **Like / Bookmark** (saves to personal archive & boosts similar angles)
  - **More like this / Less like this** (records a topic/angle signal that immediately guides the next generation batch)
  - **Channel Nudge**: Quick prompt bar (*"More about Chapter 4"* or *"Focus on the economic angle"*) to steer upcoming posts without recreating the channel.

---

## 3. Cross-Platform UX & Information Architecture

### 3.1 Navigation Model
- **Mobile (`apps/mobile` — iOS & Android)**:
  - **Bottom Tab Bar (4 tabs)**:
    1. **Watch / Feed** — Horizontal channel dial strip at top + format filter pills (`All | Reddit | 4chan | X | Blog`) + infinite vertical `FlashList` feed.
    2. **Channels** — Manage channels, create a new channel in <15 seconds (pick interests or paste a topic, toggle formats, optionally attach a source), tune vibe sliders.
    3. **Library** — Upload PDFs/EPUBs/TXT/Markdown via native document picker, paste web article URLs, monitor extraction/chunking progress, attach sources to channels.
    4. **Saved** — Bookmarked threads, posts, and exports (available offline via local cache).
  - **Thread Detail Screen**: Full format-authentic reader with reply expansion, format remix, and native Share/Export sheet.
- **Web (`apps/web` — Desktop & Responsive)**:
  - **3-Pane Adaptive Layout**:
    - *Left Rail*: Channel dial list, "+ New Channel", Library, Saved, Account.
    - *Center Stage*: Infinite feed *or* optional **Split-Screen Multi-Format View** (carrying forward a signature v1 idea—watch Reddit and 4chan streams side-by-side on desktop).
    - *Right Inspector*: Live Channel Tuner (vibe sliders, quick nudge), linked Source Passage viewer (when a post references a book chunk), and Export menu (Markdown, HTML, JSON).

### 3.2 Visual Identity
- **Aesthetic**: Modern editorial broadcast — crisp dark-first UI (with light mode support) inspired by late-night cable channel guides and high-signal readers: clean typography, subtle monospace channel numbers (`CH 01`, `CH 92`), and distinct subtle accent stripes per format (Reddit orange-coral, 4chan sage-green, X sky-blue, Blog warm amber) so scanning a mixed feed feels effortless.

---

## 4. Technical Architecture

### 4.1 High-Level System Diagram

```mermaid
flowchart TD
    subgraph Clients["Cross-Platform Clients"]
        iOS["iOS App (Expo React Native)"]
        Android["Android App (Expo React Native)"]
        Web["Web App (Next.js App Router)"]
    end

    subgraph Vercel["Vercel Platform (Fluid Compute / Node.js 22+)"]
        API["Next.js Route Handlers (/api/v1/*)"]
        AISDK["Vercel AI SDK (generateText / streamText + Output.object)"]
        Gateway["Vercel AI Gateway (Multi-Provider Routing & Fallbacks)"]
        Workflow["Background Ingestion & Feed Pre-Warming"]
    end

    subgraph Neon["Neon Cloud Backend (Branch-First)"]
        DB[("Lakebase Postgres (Drizzle ORM + pgvector)")]
        Auth["Neon Auth (Managed Better Auth + JWKS)"]
        Storage[("Neon Object Storage (S3-Compatible Private Bucket)")]
    end

    iOS -->|"HTTPS + Bearer JWT"| API
    Android -->|"HTTPS + Bearer JWT"| API
    Web -->|"HTTPS + Session Cookie"| API

    iOS -.->|"Direct Presigned Upload"| Storage
    Android -.->|"Direct Presigned Upload"| Storage
    Web -.->|"Direct Presigned Upload"| Storage

    API --> Auth
    API --> DB
    API --> Storage
    API --> AISDK
    API --> Workflow
    Workflow --> DB
    Workflow --> Storage
    Workflow --> AISDK
    AISDK --> Gateway
```

### 4.2 Turborepo Monorepo Structure

```text
E:\AI\chan92\ (Channel92)
├── apps/
│   ├── web/                    # Next.js (App Router, Tailwind CSS, Web UI + /api/v1/* backend)
│   └── mobile/                 # Expo React Native (Expo Router, iOS & Android)
├── packages/
│   ├── shared/                 # Zod schemas, domain types (Channel, FeedItem, Reddit/Chan/Tweet/Blog payloads)
│   ├── api-client/             # Typed fetch/React Query client shared by Web & Mobile
│   ├── db/                     # Drizzle ORM schema, migrations, Lakebase Postgres connection helpers
│   ├── ai/                     # Novelty planner, prompt builders, structured output schemas, RAG retriever
│   ├── ui-tokens/              # Shared design tokens (colors, format accents, spacing, typography scales)
│   └── config/                 # Shared tsconfig, ESLint, Prettier configs
├── docs/                       # New Channel92 documentation (synced with approved blueprint)
├── neon.ts                     # Neon IaC config (@neon/config/v1: auth, buckets)
├── turbo.json
└── package.json                # pnpm workspace root
```

### 4.3 Key Architectural Decisions & Platform Constraints

1. **Runtime & Compute (Vercel Fluid Compute)**:
   - Use the default **Node.js runtime** (Node.js 22+ / 26 LTS) on Fluid Compute—no deprecated Edge runtime. Streaming/SSE and long generations (up to 300s default) work natively.
   - Emit low-cardinality observability metrics with `metric()` from `@vercel/functions` (generation latency, token usage, ingestion duration, feed cache hit rate).
2. **Direct-to-Storage Uploads (Avoiding the 4.5 MB Request Limit)**:
   - Vercel Functions cap request bodies at 4.5 MB, while PDFs and EPUBs can easily reach 20–100 MB.
   - Upload flow: Client requests `POST /api/v1/sources/presign` → API returns a **Neon Object Storage** presigned upload URL (`files-sdk/neon`) → Client uploads directly to the private `sources` bucket → Client calls `POST /api/v1/sources/:id/ingest` to trigger text extraction, chunking, and embedding.
3. **Unified Authentication (Web + Mobile via Neon Auth)**:
   - **Neon Auth (Managed Better Auth)** stores users/sessions in Lakebase Postgres (`neon_auth` schema) and branches alongside app data.
   - **Web** authenticates through `@neon/auth` with Next.js session cookies/handler.
   - **iOS & Android** authenticate via Better Auth / Neon Auth endpoints (Email/Password, Email OTP, Google/Apple OAuth via deep link callback), acquire short-lived EdDSA JWTs (`.token()`), and send `Authorization: Bearer <token>` to `/api/v1/*`. Server middleware validates both Web sessions and Mobile JWTs via `NEON_AUTH_JWKS_URL`.
4. **AI Model Strategy (Vercel AI SDK + AI Gateway)**:
   - All LLM calls route through **Vercel AI Gateway** using plain `provider/model` IDs configured via environment variables (verified against `https://ai-gateway.vercel.sh/v1/models` during implementation—never hardcoded stale slugs).
   - Use **tiered model routing**:
     - *Fast/economical model*: Novelty planning, feed batch generation, tweet/4chan bursts, embeddings.
     - *Higher-reasoning model*: Long-form Blog essays, deep Reddit analysis threads, and complex book synthesis.
   - Use AI SDK `generateText` / `streamText` with `output: Output.object({ schema })` (Zod schemas from `packages/shared`) so every Reddit, 4chan, X, and Blog card is guaranteed valid, renderable JSON.
5. **Neon Region & Branch-First Dev**:
   - Provision Neon in a supported AWS region (`aws-us-east-2` or `aws-us-east-1`) so Lakebase Postgres, Managed Auth, and Object Storage all live and branch together via `neon.ts`.

---

## 5. Data Model (Lakebase Postgres + Drizzle ORM)

```mermaid
erDiagram
    USERS ||--o{ CHANNELS : owns
    USERS ||--o{ SOURCES : uploads
    USERS ||--o{ BOOKMARKS : saves
    CHANNELS ||--o{ CHANNEL_SOURCES : attaches
    SOURCES ||--o{ CHANNEL_SOURCES : linked_to
    SOURCES ||--o{ SOURCE_CHUNKS : splits_into
    CHANNELS ||--o{ FEED_ITEMS : generates
    FEED_ITEMS ||--o{ FEED_FEEDBACK : receives
    FEED_ITEMS ||--o{ BOOKMARKS : bookmarked_as
    CHANNELS ||--o{ GENERATION_JOBS : tracks

    CHANNELS {
        uuid id PK
        text user_id FK
        int channel_number
        text name
        text description
        jsonb interests
        jsonb enabled_formats
        jsonb vibe_config
        text active_nudge
        timestamp created_at
    }

    SOURCES {
        uuid id PK
        text user_id FK
        text title
        text author
        text source_type
        text storage_key
        text source_url
        text status
        jsonb metadata
        int chunk_count
        timestamp created_at
    }

    SOURCE_CHUNKS {
        uuid id PK
        uuid source_id FK
        int chunk_index
        text chapter_title
        text content
        int token_count
        vector embedding
    }

    FEED_ITEMS {
        uuid id PK
        uuid channel_id FK
        text format
        text angle_tag
        text archetype
        jsonb payload
        jsonb source_chunk_ids
        text model_used
        boolean is_seen
        timestamp created_at
    }

    FEED_FEEDBACK {
        uuid id PK
        uuid feed_item_id FK
        text user_id FK
        text signal
        timestamp created_at
    }

    BOOKMARKS {
        uuid id PK
        text user_id FK
        uuid feed_item_id FK
        timestamp created_at
    }
```

### Structured `FEED_ITEMS.payload` Schemas (Shared Zod)
- `reddit`: `{ subreddit, flair, title, author, body, upvotes, awards[], comments: CommentNode[] }`
- `chan`: `{ board, subject, op: { postNo, author, timestamp, greentextLines[], body }, replies: { postNo, author, timestamp, quotes[], body }[] }`
- `tweet`: `{ thread: { id, displayName, handle, avatarSeed, body, hashtags[], likes, reposts, repliesCount }[], replies: [...] }`
- `blog`: `{ publication, title, subtitle, authorName, authorBio, readTimeMin, sections: { heading, markdown }[], comments: [...] }`

---

## 6. The "Unlimited Content" AI Pipeline

To prevent AI feeds from feeling repetitive after 10 posts, Channel92 separates **planning** from **writing**:

```mermaid
sequenceDiagram
    participant Client as Web / Mobile App
    participant API as Next.js API
    participant DB as Lakebase Postgres
    participant Planner as Stage 1: Diversity Planner
    participant Writer as Stage 2: Format Writers (Parallel)

    Client->>API: GET /api/v1/channels/:id/feed?cursor=...
    API->>DB: Fetch next 10 unseen FeedItems
    DB-->>API: Return items + remaining unseen count
    API-->>Client: Return feed page immediately

    opt Remaining unseen items < 6
        API->>DB: Read channel profile, recent 25 angle_tags, feedback signals & sample source chunks
        API->>Planner: Generate 6 distinct post briefs (format + archetype + sub-angle + persona seed)
        Planner-->>API: Structured brief array (deduplicated against recent history)
        par Parallel Format Generation
            API->>Writer: Brief 1 (Reddit) + retrieved source chunks
            API->>Writer: Brief 2 (4chan) + retrieved source chunks
            API->>Writer: Brief 3 (X thread) + retrieved source chunks
            API->>Writer: Brief 4 (Blog) + retrieved source chunks
        end
        Writer-->>API: Validated Zod JSON payloads
        API->>DB: Persist new FeedItems into channel buffer
    end
```

### Anti-Repetition & Quality Levers
1. **Archetype Rotation**: Rotates across archetypes (*Hot Take*, *Deep Dive / TIL*, *Unpopular Opinion*, *Niche Trivia*, *Live Reaction*, *Comparison / Vs.*, *Retrospective*, *Myth-Busting*, *Quote Dissection*).
2. **Recent-Angle Window**: Passes the last 25 `angle_tag` summaries + negative `FEED_FEEDBACK` signals into Stage 1 so the planner actively avoids repeating topics or clichés.
3. **Smart Source Sampling**: When books/articles are attached, combines *sequential chapter progression* (so reading along works) with *vector similarity / random passage spotlights* (for surprising connections across chapters).
4. **Budget & Safety Guardrails**: Per-user/per-channel generation caps, deduplicated in-flight generation locks (`GENERATION_JOBS` table) so rapid scrolling never spawns duplicate LLM storms.

---

## 7. API Surface (Shared by Web & Mobile)

All endpoints live under `/api/v1/*` in `apps/web` and return typed JSON validated with Zod schemas from `packages/shared`:

- **Auth**: Handled via Neon Auth (`/api/auth/*` proxy for Web + Neon Auth JWT verification middleware for Mobile).
- **Channels**:
  - `GET /api/v1/channels` — List user's channels (ordered by channel number)
  - `POST /api/v1/channels` — Create channel (and kick off initial seed batch of 6–8 items)
  - `PATCH /api/v1/channels/:id` — Update interests, formats, vibe sliders, or active nudge
  - `DELETE /api/v1/channels/:id` — Archive/delete channel
- **Feed & Generation**:
  - `GET /api/v1/channels/:id/feed` — Cursor-paginated feed (optional `format` filter); auto-triggers background buffer refill when low
  - `POST /api/v1/channels/:id/generate` — Explicit "Generate Now" / refresh batch (supports SSE streaming for first-run magic)
  - `POST /api/v1/feed-items/:id/expand` — Generate more nested replies / bump thread / counter-essay
  - `POST /api/v1/feed-items/:id/remix` — Re-imagine an existing item in another format (e.g., Reddit → 4chan)
  - `POST /api/v1/feed-items/:id/feedback` — Record `like | more_like_this | less_like_this | seen`
- **Sources (Library)**:
  - `POST /api/v1/sources/presign` — Mint presigned Neon Object Storage upload URL
  - `POST /api/v1/sources/url` — Ingest a web article URL directly
  - `POST /api/v1/sources/:id/ingest` — Extract text (PDF/EPUB/TXT/MD), chunk, embed, and index
  - `GET /api/v1/sources` / `DELETE /api/v1/sources/:id`
  - `POST /api/v1/channels/:id/sources` — Attach/detach sources to a channel
- **Saved & Export**:
  - `GET /api/v1/bookmarks` / `POST /api/v1/bookmarks` / `DELETE /api/v1/bookmarks/:id`
  - `GET /api/v1/feed-items/:id/export?format=md|html|json`

---

## 8. Reset Plan & Phased Implementation Roadmap

### Step 0: Safe Legacy Archive & Clean Reset
1. Configure git safe directory if needed, commit any untracked/modified v1 state onto a dedicated `legacy-v1` branch (plus a `v1-archive` tag) so nothing from April 2025 is ever lost.
2. Reset the working tree on `main` to a clean slate and initialize the **Channel92** `pnpm` + Turborepo monorepo.

### Phase 1: Monorepo & Vertical Slice Foundation
- Scaffold `apps/web` (Next.js App Router + Tailwind), `apps/mobile` (Expo + Expo Router), and `packages/*` (`shared`, `db`, `ai`, `api-client`, `ui-tokens`).
- Set up `neon.ts` (Lakebase Postgres, Neon Auth, `sources` private bucket) and Drizzle schema + initial migrations.
- Wire Vercel AI SDK + AI Gateway (`packages/ai`) with live model discovery and Zod-validated format generators.

### Phase 2: Core Channel & Unlimited Feed MVP (Web + Mobile)
- Sign-up / Sign-in on Web and Expo Mobile via Neon Auth.
- Quick onboarding: pick 1–3 starter interests → auto-create Channel 01 → stream first generated posts immediately.
- Implement all 4 format renderers (**Reddit**, **4chan**, **X**, **Blog**) on both Web and Mobile, plus infinite scroll with background buffer pre-warming, feedback signals, and bookmarks.

### Phase 3: Hybrid Source Uploads (Books, PDFs, EPUBs, URLs)
- Direct presigned uploads to Neon Object Storage from Web and Mobile (`expo-document-picker`).
- Ingestion pipeline for PDF, EPUB, TXT/MD, and article URLs → semantic chunking + embeddings in Lakebase Postgres.
- Source-grounded generation (citing passages/chapters) + "Attach to Channel" UX.

### Phase 4: Depth, Polish & Store Readiness
- On-demand thread expansion ("Generate more replies" / "Bump thread"), Format Remix, Desktop Split-Screen mode, and Markdown/HTML export.
- Offline reading cache on Mobile, rate limiting / usage budgets, automated tests, EAS Build configuration for iOS & Android, and Vercel production deployment.

---

## Open Questions Before We Proceed

1. **Package Manager**: Are you good with **`pnpm`** for the Turborepo monorepo (standard for Next.js + Expo workspaces), or do you prefer `npm` / `bun`?
2. **Account / Provisioning**: Do you already have **Vercel** and **Neon** accounts ready to link during Phase 1, or should we scaffold the code + schema first and link cloud services right after?
3. **Scope Tweaks**: Anything you want to add, remove, or change in the 4 formats, Channel mechanics, or phased roadmap above before we archive v1 and start building?
