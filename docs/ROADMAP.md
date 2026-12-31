# AppForge roadmap (after step 11)

Steps 1-11 are done: auth, projects/pages, builder, data collections, publish, templates, UI redesign and the site analyzer.
Order chosen: **C → D → B → A**, then deployment.

## Step 12 - Phase C: Modern components
- New blocks: hero, feature grid, pricing table, testimonials, FAQ accordion, footer, gallery, contact section, video embed.
- More style props: gradient backgrounds, font family and size, spacing presets.
- Site-wide theme editor (colors and fonts) applied on the builder canvas and the published site.
- Tests: registry/spec updates, rendering of each new block, analyzer rules for the new blocks.

## Step 13 - Phase D: Business templates
- Restaurant, gym, salon, photographer, agency, online store landing, event, real estate, school/course.
- Built from the Phase C blocks; each template has sample content and, where useful, collections with sample records.
- Template spec keeps checking that bindings match collections and fields.

## Step 14 - Phase B: Modern UI polish
- Design system: consistent spacing, SVG icons ✅ (palette, properties, undo/redo; toolbar/dashboard emoji remain), light/dark option, smooth transitions.
- Toasts and proper dialogs ✅ instead of `prompt()` / `confirm()` / banners.
- Builder: cleaner toolbar ✅ (single row, Pages menu, segmented device switch), collapsible sectioned properties panel ✅, Canva-like hover and selection outlines ✅.

## Step 15 - Phase A: Onboarding tutorial
- ✅ Animated guided tour (spotlight + tooltip) over palette, canvas, properties, Data, Preview, Check and Publish; custom Angular component (`core/tour.component.ts`, `tour.service.ts`), no library. Keyboard: Esc, arrows, Enter.
- ✅ Runs on first project; skippable; "Tour" button in the toolbar; completion stored in localStorage (`appforge.tour.done`).
- ✅ Dashboard "Getting started" checklist with progress bar, animated drag hint on the empty canvas.

## Builder-pro batch (done)
Image upload/paste, drag-resize, footer and preview-link fixes, dark toolbar, palette search, duplicate/delete pill, Course and Real-estate templates. Screenshots live in `docs/screenshots/`.

## Step 16 - Deployment (Postgres + Docker) - built
- `postgres` Spring profile: Flyway owns the schema (`V1__initial_schema.sql`), Hibernate `validate`; secrets (JWT key, DB password) come from environment variables.
- Dockerfile for the backend and for the frontend (nginx serves Angular and proxies `/api`).
- `docker-compose.yml` starting Postgres + backend + frontend with one command: `docker compose up --build`.
- CI boots the app against a real Postgres service (proves migrations match the entities) and builds both images.

## Working rules
- One feature branch and PR per step, branched from the latest `origin/main`; CI must pass before merge.
- After each step: explain what was built, how to try it, and the push/PR commands.
