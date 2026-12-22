# Channel92

**Tune your own endless internet.** Channel92 is a cross-platform (iOS, Android, and Web) content generation system that transforms your interests—and optionally your uploaded books, articles, PDFs, EPUBs, and notes—into a seemingly unlimited stream of digestible simulated internet formats (**Reddit threads**, **4chan boards**, **X streams**, and **Blog essays**).

## Monorepo Architecture

```text
apps/
  web/         Next.js 16 App Router (Web UI + /api/v1/* backend on Vercel)
  mobile/      Expo React Native + Expo Router (iOS & Android)
packages/
  shared/      Zod domain schemas & types (Channel, FeedItem, Reddit/Chan/Tweet/Blog)
  db/          Drizzle ORM schema & Lakebase Postgres client (Neon)
  ai/          Diversity-first AI engine (Persona Cast, Friction Matrix, multi-model AI Gateway rotation)
  api-client/  Typed fetch client shared by Web & Mobile
  ui-tokens/   Shared design system tokens & format accent palettes
neon.ts        Neon IaC (Lakebase Postgres, Managed Better Auth, Object Storage)
```

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Pull Neon branch environment variables**:
   ```bash
   neon deploy
   ```
   Ensure `.env.local` also includes `NEON_AUTH_COOKIE_SECRET` (32+ char secret) and `AI_GATEWAY_API_KEY` (or run `vercel env pull` for OIDC).
3. **Push Drizzle schema to Lakebase Postgres**:
   ```bash
   npm run db:push
   ```
4. **Run Web & Mobile**:
   ```bash
   npm run dev:web
   npm run dev:mobile
   ```

> Legacy April 2025 Chan92 v1 is archived on the `legacy-v1` branch (`v1-archive` tag).
