# PunarMulya – Team Work Log

## Shreeyash – 19 December 2026

- Set up the initial project structure (backend, frontend and ai_model folders).
- Created the backend models, schemas and database migrations (users, devices, scans, scan images, material estimates, recyclers, recycling records).
- Added service-level security checks.

## Shreeyash – 20 December 2026

- Implemented component-to-material mapping.
- Created material quantity estimation service.
- Implemented material recovery and value calculation.  
- Created material processing service.
- Integrated material processing into the image-analysis API.
- Added automated tests for the new services.
- Added API workflow tests (auth, devices, scans) and improved the test database setup.

## Shreeyash – 30 December 2026

- Added a seed script for demo recyclers.

## Shreeyash – 31 December 2026

- Added self-service recycler shop registration for users (owner on recyclers, API endpoints, migration and tests).
- Made shops registered by users verified automatically.
- Updated the shop registration visibility messages in the frontend.


## Other Team Members

Add your completed and pushed work below.

### Dhruv – Frontend

#### 26 December 2026

- Built the first dashboard UI.
- Phase 1: routing, page layout, shared UI components and the API proxy to the backend.
- Phase 2: sign-in, registration, profile setup and protected routes (Supabase auth, Bearer token sent to the API).
- Phase 3: scan flow with photo upload or camera, and the scan result page with detected parts and approximate material value.
- Phase 4: inventory list with search, add, edit and delete.
- Phase 5: recycler search, list and map, and recording handovers.
- Phase 6: real dashboard data, scan and handover history, and the profile page.
- Accessibility fixes, flatter minimal styling, card hover effect and the design rules (design-system/MASTER.md).
- Frontend setup README.
- Decorative leaves background on the dashboard.

#### 31 December 2026

- Shop registration page and My Shop with verification status.
- Recyclers: "Recommended near you" ranking by distance and contact details, full-card highlight for recommended shops, and recommendations in city search.
- Optimisation pass: shared 1440px page container, lazy-loaded pages and auth, request caching, smaller images and 44px touch targets.
- Signature animations and hover effects (respecting reduced-motion settings).
- Dashboard: brush-stroke highlight on the user's name, status cards, "How it works" steps and a site footer.

#### 1 January 2027

- Dashboard reorganised into full-width rows: summary card, three-step progress bar, compact recent scans and a handover column.
- One reusable Button component (bordered style with loading and icon-only states), segmented control for Scans/Handovers, and a new rounded gradient footer with the PunarMulya wordmark.
- Merged the latest main into the frontend branch.

### Team Member 3
