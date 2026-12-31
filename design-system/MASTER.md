# PunarMulya design rules

These are the design rules for the PunarMulya frontend (`frontend/`). If two
sources disagree, follow this order:

1. The project owner's design (the screenshots in `frontend/design/` and the tokens in `frontend/src/index.css`)
2. This file
3. Any design skill or outside guideline

When accessibility conflicts with a style preference, accessibility wins.

Shared components live in `frontend/src/components/ui.jsx`. Use them rather than
rebuilding buttons, cards, fields or states by hand.

---

## 1. Fixed foundations (do not change)

### Colour

| Token    | Hex       | Use |
|----------|-----------|-----|
| ivory    | `#F4F1EA` | Page background (top) |
| sand     | `#E8DED1` | Page background (bottom), neutral tags, sample badge |
| white    | `#FFFFFF` | Cards, header, dialogs, inputs |
| ink      | `#1C1E1A` | Main text, active nav pill |
| muted    | `#6B6A63` | Secondary text **on white only** |
| forest   | `#1F5C43` | Actions: primary buttons, links, focus ring, detection boxes |
| sage     | `#E3EDE4` | Success: completed/collected tags, confirmation notices |
| mustard  | `#F2CC5C` | The one highlight card on a screen |
| clay     | `#A8432A` | Errors and destructive actions |

- Page background: `linear-gradient(160deg, ivory 40%, sand)`.
- Use colour only where it means something: forest means "act", sage means "done", clay means "problem", mustard means "the main number".
- **One mustard card per screen.** Status tags never use mustard (processing uses sand).
- Do not add colours, gradients or a new palette.

### Type

- Font: **Alegreya** (400, 500, 700) from Google Fonts.
- Body: 17px (`1.0625rem`), line height 1.6, lining + proportional figures.
- Numbers in tables, stats and money: the `num` utility (lining + tabular figures).
- Scale:
  - Page title (h1): 36px phones / 40px larger, line height 1.1, letter spacing -0.02em
  - Section heading (h2): 24px
  - Card title: 20px, weight 500
  - Details and captions: 14px, muted (on white)
- No all-caps labels. Sentence case everywhere.

### Shape and layout

- Layout follows the screenshots in `frontend/design/`.
- Pill-shaped nav items (`rounded-full`). Buttons have their own shape: see section 2b.
- Rounded cards (`rounded-3xl`); header, auth card and dialogs `rounded-[2rem]`.
- Lucide icons only, `aria-hidden` when next to a text label.
- Max content width `max-w-6xl`, responsive down to 360px.

---

## 2. Minimal surfaces

- **Flat surfaces.** Cards, header, dialogs, white lists and the map frame have a 1px `border-ink/8` and no shadow.
- The only shadows allowed: the account menu (`0 8px 24px rgba(28,30,26,0.05)`), map pins (so they stand out on the map), and the dark-green bottom edge on submit buttons (section 2b).
- **Spacing:**
  - Page header to content: 40px (`mt-10`)
  - Between sections: 32px or more
  - Main grids: `gap-8`
  - Lists of cards: 16px (`gap-4` / `space-y-4`)
  - Card padding: `p-6 sm:p-8`; dense list cards (inventory, recyclers, handovers, recent scans) use `p-6`
- **Wording:** plain and specific. No marketing phrases, no emojis, no filler text. Values are always called approximate estimates, never a selling price or offer.

---

## 2b. Buttons, segmented control and footer

One component, `Button` in `ui.jsx`, is used for every button and button-styled link (`to` for an app link,
`href` for an outside link). Each category of action has its own clearly different look, set with `variant`.
Styles are `.pm-btn` in `src/index.css`. This replaces the earlier pill-button and single bordered-shadow rules.

| Variant | Use it for | Look | Hover |
|---------|-----------|------|-------|
| `main` | Scan / main action: Scan a device, Analyse photo, Take photo, Start a new scan, Add a photo, Go to sign in | Large forest pill; the icon (or arrow) sits in its own ivory circle | A light shine sweeps across; the icon circle slides 3px |
| `submit` | Save / submit: Save changes, Add device, Register shop, Record handover, Sign in, Create account, Search, OK | Forest, 10px corners, thick dark-green (`#143D2C`) bottom edge | Lifts 1px; pressing pushes it down onto the edge |
| `secondary` | Cancel, Clear, Try again, Refresh, Show more, Sign out, Record a handover (opens the form), icon-only Close / menu / Edit | White, thin 1px ink outline | Forest fill slides in from the left; text turns ivory |
| `link` | Navigation: View all, Find a recycler, Review in History, Back to dashboard | No box: forest text and an arrow | A hand-drawn underline draws in; the arrow moves 4px |
| `location` | Use my location, Pin at map centre, Show on map, Directions | Sage pill with a pin-style icon (map pin by default) | The icon hops once and a soft ring pulses once |
| `upload` | Upload photo, Use camera, Replace, Retake | Dashed forest border, 14px corners | The dashes move; the icon lifts 2px |
| `danger` | Delete, Remove pin, Reset sample data (and their confirmations) | Clay outline and clay text on white | Fills clay with ivory text; the icon shakes once |

- **Segmented tabs** (History's Scans / Handovers, the Scan page's New / Saved device): white group with a thin ink
  outline; a dark ink slider glides to the chosen option (`useSegmentSlider`, `SegmentSlider`, `segmentClass`).
- **Disabled:** flat and grey. **Loading** (`loading`, `loadingText`): spinner plus "Saving…", "Analysing…",
  "Signing in…"; keeps its colours and blocks clicks. Neither has any hover effect.
- **Hover effects** only apply on devices that can hover, and change only transform, opacity, colour and shadow,
  so nothing around a button moves. Moving effects (shine, slides, dashes, hop, ring, shake, underline arrow)
  are off with `prefers-reduced-motion: reduce`; colour changes still happen.
- **Icon-only:** pass `label` and no text: a 44px square with that label as its accessible name and tooltip.
- **Sizes:** at least 44px tall; `size="lg"` (52px) for a page's main call to action and full-width form submits.
- **Focus:** 2px forest outline, 3px offset (ivory on the footer). A focused `link` also shows its underline.
- **Contrast:** forest on white 7.9:1, forest on sage 6.6:1, clay on white 6.0:1, ivory on forest 7.0:1, ivory on clay 5.3:1, disabled text 5.0:1.
- **Footer:** a rounded panel (24px radius, 8–12px margin). Gradient from `#10241B` at the top through forest to a soft sage glow with a little mustard warmth at the bottom. Pages listed vertically on the left; tagline, estimate disclaimer and current year on the right; a full-width "PunarMulya" wordmark at the bottom (SVG text stretched to the panel width, so it is never clipped sideways), ivory fading into the gradient, rising in once when scrolled to. No email, phone, address or social icons.

---

## 3. Motion

The project owner approved a set of signature animations (this replaces the earlier "feedback only, no glow" rule for the items below). Hooks live in `src/lib/motion.js`, styles at the end of `src/index.css`.

**Ground rules**

- Animate `transform`, `translate`, `scale` and `opacity` only (the breakdown bar uses `clip-path`). No layout properties. One exception: the liquid nav pill animates its own `left` and `right` edges; it is an absolutely positioned layer behind the tabs, so nothing else moves.
- `prefers-reduced-motion: reduce` turns everything off: entrance, drift, sweep, bounce and every cursor effect. The ₹ value then shows its final figure at once.
- **Cursor effects need a laptop and a mouse:** `(min-width: 1024px) and (hover: hover) and (pointer: fine)`. Phones and touch screens behave exactly as before.
- Never delay a real result to finish an animation. Results render immediately; the animation plays over them. Screen readers get final values straight away.
- No motion on form cards or inputs.

| Where | Motion |
|-------|--------|
| First page load | Top-level blocks rise 14px and fade in, 460ms, staggered 50ms (max 200ms). Card lists (`fx-stagger`) stagger 60ms per card, max 300ms. Both play on the first page only; after a page change the page slide is the only entrance, so the two never run together. |
| Main nav (tablet and desktop) | One ink pill behind the tabs flows to the new tab: the leading edge moves first (300ms, small overshoot), the trailing edge follows (440ms, 60ms later) and settles with a soft bounce. A 16px droplet trails behind and melts back in (560ms). An SVG gooey filter is applied to the pill layer only, so tab text stays sharp. The tab text turns ivory 140ms in, as the liquid reaches it. Pages outside the nav (Profile, Shop) hide the pill. |
| Page change | Browser View Transition API (`src/lib/pageTransition.js`), on every screen size. Only the content area (`#main`) moves; the header, nav and footer stay still. Direction follows the menu order (Dashboard, Scan, Inventory, Recyclers, History): a tab further right, or a deeper page, slides in from the right; going back, from the left. Browser back and forward use the same rule. Old page fades and drifts 40px (320ms); new page fades in and slides 56px (400ms); easing `cubic-bezier(0.22, 1, 0.36, 1)`; transform and opacity only. Pages are downloaded on hover or focus of a link, so no spinner appears mid-transition. A new click skips the running transition, so nothing queues. Browsers without the API navigate normally; reduced motion gets no animation. |
| Shared element | Between Dashboard and Scan, the "Scan a device" button glides into the Scan page heading (and back): the button fades out first, the heading fades in after it, 400ms. No other shared elements. |
| Dashboard leaves | Faint, behind the greeting and summary card only. Five small leaves drift slowly (17–25s loops) around the recycle image; on laptops the image shifts up to 14px with the cursor. |
| Scan, while analysing | A glowing green line (forest mixed with white) sweeps over the photo until the answer arrives. |
| Scan result | Detected parts and their boxes appear one by one (140ms apart). The ₹ value counts up over 0.9s. The material breakdown bar (shades of forest) fills from the left. The sample-data label stays. |
| Recyclers | Clicking a card (or "Show on map") flies the map to its pin (0.8s); the pin bounces once on landing. Hover: card lifts 4px with a soft shadow, and its pin grows 1.3×. |
| The photo upload box | Dashed outline (SVG, follows the rounded corners) moves on hover; the icon floats. |
| "Register your shop" card | Soft mustard/sage light follows the cursor. |
| Inventory and handover cards | Very slight 3D tilt toward the cursor (max 3°). |
| Buttons | Each category has its own hover (section 2b). No magnetic pull. |
| Segmented tabs | Dark slider glides to the chosen option, 320ms. |
| Footer wordmark | Rises 28px and fades in once, 0.9s, when scrolled into view. |
| Whole-link cards (`LinkCard`) | Lift 2px and darken border on hover. |
| Loading | Spinner, shown only after 300ms. |

Recycler cards lift even though they contain buttons: the whole card is clickable with a mouse (it shows the recycler on the map). Keyboard users use the "Show on map" button.

---

## 4. Accessibility rules

- **Touch targets:** every button and standalone link is at least 44×44px (`.pm-btn` is 44px tall; icon-only buttons are 44px squares).
- **Input borders:** `border-ink/50` (3.3:1 on white). This overrides the minimal-style suggestion of a very light border (#EAEAEA), which fails WCAG 1.4.11.
- **Placeholder text:** `placeholder:text-muted` (5.4:1). Placeholders are examples only; every field has a visible label.
- **Text on the page background** (not on a card) uses `text-ink/80`, never `text-muted` (muted drops to 4.1:1 on sand). `text-muted` is for white surfaces.
- **Focus:** visible 2px forest outline with 3px offset on every interactive element. Never remove it.
- **Form errors:** shown under the field in clay, linked with `aria-describedby`, field marked `aria-invalid`. After a failed submit, focus moves to the first invalid field (`focusFirstError`). The photo picker marks its upload button with `data-error-focus`.
- **Page changes:** each page sets its tab title (`"Inventory – PunarMulya"`) through `PageHeader`, `AuthShell` or `useDocumentTitle`. After navigation the page scrolls to the top and focus moves to the page's `h1`.
- **Menus:** the mobile menu and account menu close on Escape and return focus to the button that opened them.
- **Dialogs:** native `<dialog>` with `showModal()` (focus trap, Escape, focus return).
- **Map:** wrapped in `role="region"` with `aria-label="Map of recyclers"`. The list beside it is the complete accessible view.
- **Tables on phones:** under 640px the material table becomes a stacked list so nothing scrolls sideways.
- **Big numbers:** money amounts sit in a `whitespace-nowrap` span and use smaller sizes on narrow columns so they never break mid-number.

---

## 5. Every page has these states

- **Loading:** `LoadingState` (delayed spinner, reserved height).
- **Empty:** `EmptyState` with a next step. A new account sees "Start with your first scan" and quick actions, not a row of zeros.
- **Error:** `ErrorState` with a "Try again" button where a retry makes sense.

---

## 6. Do not add

- Scroll-triggered animations, moving background blobs, decorative illustrations beyond the Dashboard leaves
- Motion other than the approved set in section 3
- Fake macOS window frames, placeholder stock photos, uppercase badges
- Glassmorphism, neon glows (the scan line's soft green glow is the one exception), purple-blue gradients, emojis, filler text
- Features the backend does not support
- Any new library without asking the project owner first
