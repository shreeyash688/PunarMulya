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

#### 1 January 2027 – summary so far and page transitions

**Frontend completed so far** (from the code and the git history on the `frontend` branch):

- Pages: sign in, register, profile setup, dashboard, scan (upload or camera), scan result, inventory, recyclers (list, map, recommendations, handovers), history (scans and handovers), profile, my shop and a not-found page.
- Supabase sign-in with the access token sent as a Bearer token; a sample mode (`VITE_USE_MOCK=true`) that simulates sign-in and data in the browser.
- Shared UI: page container, one Button component with a distinct design per category (main, submit, secondary, link, location, upload, danger), sliding segmented tabs, dialogs, and loading, empty and error states.
- Motion and design rules recorded in `design-system/MASTER.md`; reduced-motion settings respected.

**Today: page transitions** (only `frontend/` and `design-system/` changed, no new libraries)

- Liquid nav: on tablet and desktop the dark pill now flows from the old tab to the clicked one. It stretches, leaves a small trailing droplet and settles with a soft bounce. The gooey SVG filter is on the pill layer only, so the tab text stays sharp; the text turns ivory as the pill reaches it.
- Page wave: a forest-to-sage wave with curved edges sweeps over the content area (not the header) in the direction of the clicked tab, then the new heading and cards rise in, slightly staggered. Everything is finished by about 650 ms. It does not block clicks and does not hold back data loading.
- Phones get a simple fade with no gooey filter; reduced motion gets no animation. There is no wave on a direct page load.
- Checked in headless Chrome, sample mode, at 1366px, 1920px and 360px: wave direction for left and right clicks and for browser back and forward; no wave on direct loads; fast repeated clicks never show more than one wave; clicks go through the wave; the pill lines up with the active tab; reduced motion and the phone fade; no console errors. `npm run build` passes.

**Still pending or untested**

- No automated tests: the frontend has no test script yet.
- Today's checks used sample mode only. The pages were not re-checked against the live backend and Supabase after today's changes.
- The transitions were not checked in Firefox or Safari, on real phones or touch tablets, at tablet widths (768–1023px), or with a screen reader.
- The gooey filter's performance on slower devices has not been measured.

#### 1 January 2027 – page slide with the View Transition API

**Done** (only `frontend/` and `design-system/` changed; no new libraries and no React upgrade)

- Page changes now use the browser's View Transition API, with the current `BrowserRouter`. React Router's built-in `viewTransition` option needs a data router, so the app calls `document.startViewTransition` and renders the new page inside `flushSync` (`frontend/src/lib/pageTransition.js`). The router is set to plain updates (`useTransitions={false}`) for this.
- Only the content area moves: the old page fades and drifts 40px, the new page fades in and slides 56px, 320–400ms, easing `cubic-bezier(0.22, 1, 0.36, 1)`, transform and opacity only. The header, nav and footer stay still, and the liquid nav pill keeps flowing to the new tab with sharp text.
- Direction follows the menu order (forward from the right, back from the left). Browser back and forward animate too.
- "Scan a device" on the Dashboard glides into the Scan page heading, and back.
- Pages are downloaded when a link is hovered or focused, and a page that is already downloaded opens without a loading flash, so no spinner appears during the slide.
- Fast repeated clicks: a new click finishes the running transition, so nothing queues. Clicks made during a transition still reach their link or button.
- Browsers without the API navigate normally; reduced motion gets no animation.
- Removed the earlier forest-to-sage wave and the phone fade, and the entrance rise of page blocks and card lists now plays on the first page load only, so it does not clash with the slide.
- Checked in headless Chrome (sample mode) at 1366px and 360px: direction for clicks, back and forward; no loading spinner on the first visit to a page; no horizontal scrollbar during the slide; fast clicks end on the right page with the right heading; real mouse clicks during a transition; the button-to-heading morph both ways; a footer link clicked at the bottom of a long page; normal navigation without the API and with reduced motion; no console errors. `npm run build` passes.

**Still pending or untested**

- Not checked in Firefox or Safari (browsers without the API should navigate normally, but this was only simulated in Chrome), on real phones or touch screens, or with a screen reader.
- Not checked against the live backend and Supabase; sample mode only.
- When the new page is shorter, the footer moves up at once while the old page is still fading out over it. After a click at the bottom of a long page, the header appears at once while the old content fades out.
- Programmatic page changes (for example opening the result after a scan) and sign-in redirects are not animated.
- No automated tests yet.

### Team Member 3
