# How AppForge works

AppForge is a no-code builder: you drag components onto a canvas, connect them to your own data, and publish a public website.

## 1. The big picture

```
Browser (Angular 18)  --/api-->  Spring Boot 4 (REST + JWT)  -->  Database (H2 in dev, Postgres in prod)
   |  builder / dashboard            auth, projects, pages,           users, projects, pages (JSON),
   |  public site renderer           collections, records, publish    collections, records
```

- **Frontend** (`frontend/`): login, project dashboard, template gallery, the builder, and the public site renderer.
- **Backend** (`backend/`, port 8081): stores everything and enforces security.
- **The key idea:** a page is **not** stored as HTML. It is stored as a JSON tree of components. The same tree is drawn by the builder (editable) and by the public site (read-only).

## 2. The page tree

```json
{ "id": "root", "type": "root", "props": {}, "children": [
  { "id": "a1", "type": "navbar", "props": { "brand": "My site" } },
  { "id": "b2", "type": "container", "props": { "direction": "row" }, "children": [
      { "id": "c3", "type": "text", "props": { "value": "Hello", "tag": "h1" } } ] }
] }
```

Each node has a `type` (what it is), `props` (its settings) and optional `children` (only containers hold children).
`builder/component-registry.ts` defines every type, its default props and the editor fields shown in the Properties panel.
`builder/node.component.*` renders a node recursively; `builder/tree-utils.ts` holds helper functions (add, move, delete, clone).

## 3. Components

| Group | Component | Purpose |
|---|---|---|
| Layout | Container | Holds other components; column or row, background, padding, rounded corners, shadow |
| Content | Navbar, Text (h1/h2/h3/p), Image, Button | Static website content |
| Data | Form | Visitors add a record to a collection |
| Data | List | Shows records, optional checkbox field and delete |
| Data | Table | Shows chosen columns |
| Data | Chart | Bar/line chart of a value grouped by a label |
| Data | Stat | One number: count, sum, avg, min, max |

## 4. Data collections

A **collection** is a small table you define per project (for example `tasks` with fields `title:text`, `done:boolean`).
Field types: text, number, boolean, date. Limits: 10 collections per project, 15 fields each, 1000 records each.
Data components point at a collection by name and at fields by name (so renaming a field breaks bindings; the Properties panel only offers existing names).
Manage collections and records from the **Data** button in the builder.

## 5. Publishing

1. Click **Publish** in the builder. The backend marks the project `published` and you get a link `/site/<slug>`.
2. Anyone (no login) can open it. The public API (`/api/public/sites/{slug}`) returns only published projects.
3. Visitors can **read** records and **add** records through forms (rate limit: 30 submissions/min per IP per site). They cannot edit or delete.
4. **Unpublish** takes the site offline.

## 6. Site analyzer (step 11)

The **Check** button in the builder runs `analyzer/analyzer.ts` on the current page. It is a pure function: it walks the page tree and your collections and returns a score (0-100) plus tips, each with a severity (error / warning / tip). Rules include: no navbar, missing or multiple main headings, images without alt text or still using placeholder images, buttons with no link, forms/lists/charts bound to a missing collection or field, empty forms, very long pages, and unpublished sites. Nothing is sent to the server.

## 6b. Section blocks, themes and business templates (steps 12-13)

- **Section blocks** (hero, features, pricing, testimonials, FAQ, gallery, video, contact, footer) are ready-made page sections. Multi-item blocks store their content as one line per item, e.g. `Name | Price | feature; feature`, parsed by `builder/blocks.ts`. Video accepts only YouTube/Vimeo links, turned into a safe embed URL.
- **Theme** (🎨 Theme button): accent colour, page background, text colour and font are saved as `themePrimary`, `themeBackground`, `themeText`, `themeFont` props on the page's root node, so no backend change is needed. `builder/theme.ts` turns them into inline styles (including the CSS variable `--af-primary`) on the builder sheet and the published page. Values are checked against a hex regex and a font allowlist. "Apply to all pages" copies the theme to every page.
- **Business templates** (`templates/business-templates.ts`) are built from section blocks and carry a `theme`; `buildPageContent(page, theme)` writes it onto the root when a project is created.

## 6c. UI polish and onboarding (steps 14-15)

- **Toasts and dialogs** (`core/toast.service.ts`, `core/dialog.service.ts`) replace `alert/confirm/prompt`; `confirm()` and `prompt()` return Promises and are rendered by `app-overlays`. Icons are inline SVG via `app-icon`.
- **Guided tour** (`core/tour.service.ts`, `core/tour.component.ts`): 7 steps, each pointing at an element tagged `data-tour="..."`. The component measures that element's rectangle and draws a spotlight (a transparent box with a huge `box-shadow` that dims everything else) plus a tooltip card. It auto-starts once in the first builder visit; completion is saved in localStorage (`appforge.tour.done`). The toolbar "Tour" button replays it. Keys: Esc skips, arrows/Enter navigate.
- **Getting started checklist** on the dashboard is derived from data: has a project, tour done, has a published project.

## 7. Security in short

- Passwords are hashed; login returns a JWT that the frontend sends on every owner request.
- Owner endpoints check that the project belongs to the logged-in user.
- User text is rendered with Angular bindings (never raw HTML), which prevents script injection.
- Public endpoints are limited to published sites, read/add only, with size and rate limits.

## 8. Steps to reproduce (run it yourself)

Requirements: Java 17, Node 18+.

```powershell
# Terminal 1 - backend (http://localhost:8081)
cd backend
.\mvnw.cmd spring-boot:run

# Terminal 2 - frontend (http://localhost:4300)
cd frontend
npm install
npx ng serve --port 4300
```

The default database is in-memory H2, so data resets on every backend restart.

### Feature walkthrough

1. Open http://localhost:4300 and **Register**.
2. On the dashboard pick the **Health tracker** template, name it, and click **Create project**. The builder opens with a ready page, a `logs` collection and sample records.
3. Click a component on the canvas. The **Properties** panel (right) edits its settings; changes appear instantly.
4. Drag **Text** from the left palette onto the canvas, or click it to add it. Use Undo/Redo (Ctrl+Z / Ctrl+Y).
5. Open **Data** to see the `logs` collection and add or edit records. The chart and stats update.
6. Use **Preview** to use the form like a visitor, and the device buttons to check tablet/mobile widths.
7. Use **+ Page** to add a page, and set a Navbar link to `page:<path>` to link to it.
8. Click **Save**, then **Publish** and open the live link (`/site/<slug>`). Submit the form there and see the new record in the builder's Data view.
9. Click **Check** to see your site score and tips; fix a tip (e.g. add an image alt text) and check again.

### Run the tests

```powershell
cd backend;  .\mvnw.cmd -B verify          # backend tests
cd frontend; npm run test:ci               # frontend tests (needs Chrome/Edge via CHROME_BIN)
cd frontend; npx ng build                  # production build
```

## 9. Where things live

| Area | Location |
|---|---|
| Auth / JWT | `backend/.../auth`, `frontend/src/app/auth`, `core/auth.*` |
| Projects & pages API | `backend/.../project`, `core/api.service.ts` |
| Collections & records | `backend/.../data`, `builder/data-*` |
| Publish & public API | `backend/.../publish`, `frontend/src/app/site` |
| Builder | `frontend/src/app/builder` |
| Templates | `frontend/src/app/templates` |
| Site analyzer | `frontend/src/app/analyzer` |
