# My Pantry

A household inventory website. See what is in the kitchen, pantry, freezer, bathroom, and garage, and scan a photo to update quantities.

It uses the same phone-friendly layout as the campus pantry site: Django, React, and Gemini photo identification.

## What is here

| Path | Role |
| --- | --- |
| `backend/` | Django, SQLite, REST API, household Admin |
| `frontend/` | React + Tailwind inventory and photo scan |

## Prerequisites

- Python 3.12 or newer
- [uv](https://docs.astral.sh/uv/) for Python environments and packages
- Node.js 20 or newer (includes npm)

On macOS with Homebrew:

```bash
brew install uv node
```

## Run locally

Use two terminals: one for Django, one for the React site.

### 1. Backend (Django)

```bash
cd backend
cp .env.example .env
uv sync
uv run python manage.py migrate
uv run python manage.py seed_catalog
uv run python manage.py createsuperuser
uv run python manage.py runserver 8001
```

- API and Admin: http://127.0.0.1:8001/admin/
- Inventory API: http://127.0.0.1:8001/api/items/

`seed_catalog` adds household categories, places, and a few sample items. It is safe to run more than once; it will not duplicate existing rows.

The account from `createsuperuser` can see inventory, scan photos, edit items, and open Admin. There is no separate volunteer role.

### 2. Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5174/ and sign in. Inventory is private to that account.

Vite proxies `/api`, `/admin`, and `/media` to Django on port 8001, so keep the backend running. These ports leave 8000 and 5173 free for the campus pantry site.

### 3. Scan a photo

1. Sign in
2. Open **Scan**
3. Choose the place (kitchen, pantry, freezer, bathroom, or garage) and take or upload a photo
4. Edit each product Gemini finds: name, category, place, quantity, and whether that amount is a count or a weight
5. Choose **Update existing** when it matches something already stored, or **Add as a new item**
6. Save, then open **Inventory**

Set `GEMINI_API_KEY` in `backend/.env` first. The key stays on the server. Gemini may suggest a quantity; you confirm it. Updating an item replaces its quantity and place.

## Environment variables

Copy `backend/.env.example` to `backend/.env`. Important keys:

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Django secret. Change this before any shared or production use. |
| `DEBUG` | `True` for local development |
| `DB_ENGINE` | Defaults to SQLite. Set `django.db.backends.postgresql` later if needed |
| `DB_NAME` | SQLite file name, or PostgreSQL database name |
| `GEMINI_API_KEY` | Google AI Studio key for photo identification. Leave blank to disable it. |
| `GEMINI_MODEL` | Defaults to `gemini-3.8-flash` |

Do not commit `backend/.env` or `backend/db.sqlite3`.

## Common commands

```bash
# Backend tests
cd backend
uv run python manage.py test

# Recreate sample categories, places, and items (skips ones that already exist)
uv run python manage.py seed_catalog

# Frontend production build
cd frontend
npm run build
```

## Troubleshooting

**Inventory says it could not load.** Django is not running, or it is not on port 8001. Start `uv run python manage.py runserver 8001` in `backend/`.

**Photos do not show.** Confirm the item has an image and that Vite is proxying `/media` (use `npm run dev`). Django only serves media when `DEBUG=True`.

**Sign-in fails after a fresh clone.** Run `migrate` and `createsuperuser` again. The SQLite file is local and not in git.

**Port already in use.** Change Django with `uv run python manage.py runserver 8002` and update the proxy in `frontend/vite.config.ts`.
