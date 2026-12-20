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

- **Stack:** Vite + React + TypeScript + Tailwind CSS + React Router + Lucide icons. Static build output (`npm run build` → `dist/`) ready for Vercel or Netlify.
- **Data Model (`src/types.ts`):** `Item` with `id`, `category` (`'salon' | 'makeup' | 'jewellery'`), `name`, `description`, `price`, `images`, `tags`, optional `durationMins` (salon & makeup only), optional `availability` (`('buy' | 'rent')[]`, jewellery only), `createdAt`, `order`.
- **Storage Layer (`src/lib/catalogue.ts`):** `localStorage`-backed implementation behind a swappable `CatalogueStorage` interface, seeded from `src/data/seed.json`. Exposes `getItems`, `saveItem`, `deleteItem`, `reorderItems`, `getLikes`, `toggleLike`, `exportCatalogue`, and `importCatalogue`.
- **Routes:** `/`, `/salon`, `/makeup`, `/jewellery`, `/admin`.
