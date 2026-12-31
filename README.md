# AppForge - No-Code App & Website Builder

Drag-and-drop builder that lets non-programmers create small websites and data-driven apps
(portfolio, to-do, health tracker, stock dashboard, cafe manager) and publish them at a live URL.

## Stack
- **Frontend:** Angular (builder UI: palette, canvas, properties panel)
- **Backend:** Spring Boot (REST API, auth, projects, publishing)
- **Database:** PostgreSQL (`jsonb` for page trees, relational tables for users/projects)

## Core ideas
1. **A page is JSON.** The canvas is a tree: `{ "type": "navbar", "props": {...}, "children": [...] }`.
2. **Data collections.** Users define collections (Tasks, Orders...) and the backend stores their records.
3. **Bindings.** A component (list, chart, table) is bound to a collection.
4. **Publish.** A renderer turns the saved JSON into a live site at `/site/{slug}`.

## Run locally
```powershell
cd backend;  .\mvnw.cmd spring-boot:run    # http://localhost:8081/api/health
cd frontend; npm install; npx ng serve     # http://localhost:4200
```
The backend uses port 8081 (change `server.port` in `application.properties` and `frontend/proxy.conf.json` together).

### Run the whole stack with Docker (Postgres + backend + nginx frontend)
```powershell
copy .env.example .env      # then set DB_PASSWORD and a 32+ char JWT_SECRET
docker compose up --build   # http://localhost:8080
```
Locally the app uses in-memory H2 (data resets on restart). With the `postgres` profile, schema changes are Flyway migrations in `backend/src/main/resources/db/migration`; Hibernate only validates them.

To browse the data in DBeaver/pgAdmin: host `localhost`, port `5432` (bound to 127.0.0.1 only), database `appforge`, user `appforge`, password = `DB_PASSWORD` from `.env`.

After a merge to `main`, CI publishes `ghcr.io/suvan-agrawal/appforge-backend` and `appforge-frontend` (tags `latest` and the commit SHA).

## API (so far)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | public | liveness check |
| POST | `/api/auth/register` | public | create account, returns JWT |
| POST | `/api/auth/login` | public | returns JWT |
| GET | `/api/auth/me` | `Authorization: Bearer <token>` | current user |
| POST / GET | `/api/projects` | Bearer | create / list my projects (new project gets a `home` page) |
| GET / PUT / DELETE | `/api/projects/{id}` | Bearer | read / rename / delete (deletes its pages) |
| GET / POST | `/api/projects/{id}/pages` | Bearer | list pages / add a page |
| GET / PUT / DELETE | `/api/projects/{id}/pages/{pageId}` | Bearer | load / save canvas JSON / delete |

Page `content` is the canvas tree, e.g. `{"type":"root","props":{},"children":[{"type":"navbar","props":{}}]}`.
Limits: 20 projects per user, 20 pages per project, 2000 components and 20 levels of nesting per page.

Set `JWT_SECRET` (32+ chars) in any real environment; the default is for local dev only.

## Roadmap (one commit/PR per step)
1. Project skeleton and docs
2. Spring Boot backend skeleton + health endpoint
3. Angular frontend skeleton
4. Auth (register/login, JWT)
5. Projects and pages API (JSON in Postgres)
6. Builder canvas with drag-and-drop (5 core components: navbar, heading/text, image, button, container) ✅
7. Save/load polish (autosave, page rename/delete, page links) ✅
8. Data collections and bindings, plus the data-driven components that need them ✅
   - **Forms and lists** (to-do app, cafe manager): form, list (with checkbox and delete)
   - **Charts and tables** (health tracker, stock dashboard): table, bar/line chart, stat card
9. Publish and render ✅
10. ? Templates (portfolio, cafe site, to-do, health tracker, stock dashboard, cafe manager) + UI redesign
11. ✅ Site analyzer (tips to keep the site good) - see docs/HOW-IT-WORKS.md
12. ✅ Modern section blocks (hero, features, pricing, testimonials, FAQ, gallery, video, contact, footer), gradients, fonts
13. ✅ Theme editor (site-wide colours + font) and six business templates (restaurant, gym, salon, photographer, agency, event)

## Using the builder
Register, create a project, open it. Drag components from the left palette (or click them) onto the canvas;
drop inside a **Container** to nest. Click a component to edit it on the right. Drag placed components to reorder
or move them. Shortcuts: `Ctrl+S` save, `Ctrl+Z` undo, `Ctrl+Y` / `Ctrl+Shift+Z` redo, `Delete` remove.

Changes **autosave** about 2.5 s after your last edit (the toolbar shows the status). Use **Rename** / **Delete** next to
the page dropdown (the `home` page can't be deleted). Navbar and Button links have a page picker; page links are stored
as `page:<path>` and resolved when the site is published. Projects can be renamed from the projects screen.

### Data
Click **🗄 Data** in the toolbar to create **collections** (your own tables, e.g. `tasks` with `title` text,
`done` yes/no, `hours` number; field types: text, number, boolean, date) and add or delete records.
Then drag a **List**, **Form**, **Table**, **Chart** or **Stat** onto the page and pick its collection (and fields)
in the properties panel. In the editor they show your data read-only; in **Preview** they are live: forms add
records, list checkboxes toggle and the ✕ deletes. Limits: 10 collections per project, 15 fields each, 1000 records each.

### Publish
Click **Publish** in the toolbar (save first; it autosaves for you). Your site goes live at `/site/<slug>` and the
link appears next to the button; **Unpublish** takes it offline (visitors then get "Site not found"). Visitors need no
login. On a published site they can read your data and **add** records through forms (max 30 per minute per visitor),
but cannot tick, edit or delete existing records. Navbar and Button `page:` links become real URLs.
Re-publishing is not needed after edits: the public site always shows your latest saved pages.


Frontend tests: `cd frontend; npm run test:ci` (needs Chrome/Edge; set `CHROME_BIN` if it isn't found).
