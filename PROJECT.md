# Dnyana's Studio — Catalogue Project Rules & Overview

## 1. Permanent Rules

- **Scope:** It is a **CATALOGUE** website, not a booking platform. **No booking, buy, cart, checkout, or payment logic.**
- **Categories:** `Salon`, `Makeup`, `Jewellery`.
- **Brand Palette:**
  - Burgundy `#762F40` (primary)
  - Dusty Rose `#A85D70` (hover / secondary accent)
  - Champagne Gold `#D6AD91` (borders / accents)
  - Soft Blush `#F5E9E4` (secondary sections)
  - Warm Ivory `#FFF9F5` (dominant background)
  - Deep Espresso `#302126` (text / dark footer)
- **Typography:** `Cormorant Garamond` (headings), `Poppins` (body).
- **Currency:** Prices in `₹`.
- **Change Discipline:** Build only what each task asks. Make minimal edits.

---

## 2. Tech Stack & Architecture

- **Stack:** Vite + React + TypeScript + Tailwind CSS + React Router + Lucide icons. Two separate static builds from the same codebase via Vite `--mode`, sharing the same Supabase project (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- **Data Model (`src/types.ts`):** `Item` with `id`, `category` (`'salon' | 'makeup' | 'jewellery'`), `name`, `description`, `price`, `images`, `tags`, optional `durationMins` (salon & makeup only), optional `availability` (`('buy' | 'rent')[]`, jewellery only), optional `archived`, `createdAt`, `order`.
- **Storage & Auth Layer (`src/lib/supabase.ts`, `src/lib/catalogue.ts`, `src/lib/catalogueAdmin.ts`):**
  - Public build uses `@supabase/postgrest-js` (`publicDb`) for read-only queries (`archived = false`) and stores client likes (item IDs only) in `localStorage`. No `supabase.auth` or admin code is bundled into the public build.
  - Admin build dynamically loads `@supabase/supabase-js` (`getAdminSupabase`), Supabase Auth, item mutations, storage uploads (`catalogue` bucket with WebP full-size and `-thumb.webp` assets), and tag RPCs (`rename_tag`, `delete_tag`).
- **Build Modes & Commands:**
  - **Public site (default mode):**
    - `npm run dev` — local dev server
    - `npm run build` — outputs static site to `dist/` using `public/` (`public/robots.txt`, Open Graph tags in `index.html`)
    - Routes: `/`, `/salon`, `/makeup`, `/jewellery`, `*` (404 Page not found)
  - **Admin site (`--mode admin`):**
    - `npm run dev:admin` — local dev server on port `5174`
    - `npm run build:admin` — outputs static site to `dist-admin/` using `public-admin/` (`public-admin/robots.txt` with `Disallow: /`, `noindex,nofollow` meta, title `"Dnyana's Admin"`, optional `VITE_PUBLIC_SITE_URL` link)
    - Routes: `/login`, `/` (protected dashboard), `*`
