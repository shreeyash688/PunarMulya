# PunarMulya Frontend

React web app for PunarMulya: sign in, scan a device photo, see detected parts and an approximate material value, manage an inventory of devices, find verified recyclers and keep a history of scans and handovers.

Built with React 18, Vite, Tailwind CSS v4, React Router, axios, Supabase Auth and Leaflet (OpenStreetMap).

## Requirements

- Node.js 20 or newer (Vite 6 supports 18, 20 and 22+; the app was tested on Node 24)
- npm
- For real mode only: the FastAPI backend running locally, and a Supabase project

## Quick start (sample mode)

Sample mode needs no backend or Supabase. Sign-in and all data are simulated in the browser, and every screen that shows simulated data is labelled.

```bash
cd frontend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173 and register with any email and password.

## Environment variables

Settings live in `frontend/.env`, which git ignores. `.env.example` lists every variable.

| Variable | Meaning |
| --- | --- |
| `VITE_USE_MOCK` | `true` for sample mode, `false` to use the real backend and Supabase |
| `VITE_SUPABASE_URL` | Supabase project URL (Project Settings > API) |
| `VITE_SUPABASE_ANON_KEY` | Supabase **anon (public)** key |

Every `VITE_` variable is bundled into the browser code. Never use the `service_role` or secret key here; the app refuses to start sign-in if it detects one. Restart `npm run dev` after editing `.env`.

## Running against the real backend

1. Start the backend from `backend/` so it listens on `http://127.0.0.1:8000`:
   ```bash
   uvicorn app.main:app --reload
   ```
   The backend also needs `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env`.
2. In `frontend/.env`, set `VITE_USE_MOCK=false` and fill in the two Supabase values.
3. In Supabase, add `http://localhost:5173/login` to Authentication > URL Configuration > Redirect URLs (used by the email confirmation link).
4. Run `npm run dev`.

The backend has no CORS setup, so the Vite dev server forwards every request under `/api` to `http://127.0.0.1:8000` (see `vite.config.js`). The app calls `/api/v1/...` and never the backend's address directly. `npm run preview` uses the same proxy. For any other hosting, the server must forward `/api` to the backend in the same way, or the backend must enable CORS.

After first sign-in the app creates the user's profile (`POST /api/v1/users/profile`). Devices and scans can only be added once the profile exists.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload on port 5173 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the `dist/` build locally, with the `/api` proxy |

## Pages

| Route | Page |
| --- | --- |
| `/login`, `/register` | Sign in and create an account |
| `/setup-profile` | One-time profile creation after first sign-in |
| `/` | Dashboard: totals, recent scans, quick actions |
| `/scan` | Choose or add a device, upload or take a photo, run the analysis |
| `/scans/:id` | Scan result: detected parts, material estimates, or failure details |
| `/inventory` | Device list with search, add, edit and delete |
| `/recyclers` | Verified recyclers: city search, list, map, distance, handover records |
| `/history` | All scans and recorded handovers |
| `/profile` | Account details, sign out, reset sample data (sample mode) |

All pages except login and register require sign-in.

## Folder structure

```
frontend/
├── design/            Layout reference screenshots
├── src/
│   ├── auth/          Session, profile check and route guards
│   ├── components/    Layout, dialogs, forms, photo picker, camera, map, shared UI
│   ├── lib/           API client, endpoint wrappers, config, formatting, validation
│   ├── mock/          Sample-mode sign-in and in-browser API (same data shapes as the backend)
│   ├── pages/         One file per route
│   ├── App.jsx        Routes
│   ├── main.jsx       Entry point
│   └── index.css      Tailwind theme (colours, font) and global styles
├── .env.example
└── vite.config.js     Tailwind plugin and /api proxy
```

## Things to know

- **Estimates are approximate.** Values come from reference weights, recovery rates and prices. They are never shown as a selling price.
- **AI model status.** Until the YOLOv8 model is connected, `POST /scans/{id}/analyze` returns 501 in real mode. The result page then shows the scan as failed and offers a new scan. Use sample mode to demonstrate the full flow.
- **A failed scan can't be retried.** The app starts a new scan for the same device instead.
- **Photos are not stored on the server.** The photo appears on the result page only right after the scan, in the same tab.
- **Camera** works only on `https` or `localhost`. On a phone using your computer's network address, use "Upload photo".
- **Map tiles and fonts** load from OpenStreetMap and Google Fonts, so an internet connection is needed.
- **Sample data** is kept in the browser's local storage. Reset it from the Profile page, or clear the site data.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Sign-in is not configured" | Set `VITE_USE_MOCK=true`, or add the Supabase URL and anon key to `.env`, then restart `npm run dev` |
| "Could not reach the server" or a 500 on every page in real mode | The backend isn't running on port 8000. Start it and reload |
| "Supabase authentication is not configured" | `backend/.env` is missing `SUPABASE_URL` or `SUPABASE_ANON_KEY` |
| Signed out straight after signing in | The backend rejected the token. Check that the frontend and backend use the same Supabase project |
| Recyclers page is empty in real mode | The database has no verified recyclers yet |
