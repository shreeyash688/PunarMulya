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
- Pill-shaped nav items and buttons (`rounded-full`).
- Rounded cards (`rounded-3xl`); header, auth card and dialogs `rounded-[2rem]`.
- Lucide icons only, `aria-hidden` when next to a text label.
- Max content width `max-w-6xl`, responsive down to 360px.

---

## 2. Minimal surfaces

- **Flat surfaces.** Cards, header, dialogs, white lists and the map frame have a 1px `border-ink/8` and no shadow.
- The only shadows allowed: the account menu (`0 8px 24px rgba(28,30,26,0.05)`) and map pins (so they stand out on the map).
- **Spacing:**
  - Page header to content: 40px (`mt-10`)
  - Between sections: 32px or more
  - Main grids: `gap-8`
  - Lists of cards: 16px (`gap-4` / `space-y-4`)
  - Card padding: `p-6 sm:p-8`; dense list cards (inventory, recyclers, handovers, recent scans) use `p-6`
- **Wording:** plain and specific. No marketing phrases, no emojis, no filler text. Values are always called approximate estimates, never a selling price or offer.

---

## 3. Motion

The project owner approved a set of signature animations (this replaces the earlier "feedback only, no glow" rule for the items below). Hooks live in `src/lib/motion.js`, styles at the end of `src/index.css`.

**Ground rules**

- Animate `transform`, `translate`, `scale` and `opacity` only (the breakdown bar uses `clip-path`). No layout properties.
- `prefers-reduced-motion: reduce` turns everything off: entrance, drift, sweep, bounce and every cursor effect. The ₹ value then shows its final figure at once.
- **Cursor effects need a laptop and a mouse:** `(min-width: 1024px) and (hover: hover) and (pointer: fine)`. Phones and touch screens behave exactly as before.
- Never delay a real result to finish an animation. Results render immediately; the animation plays over them. Screen readers get final values straight away.
- No motion on form cards or inputs.

| Where | Motion |
|-------|--------|
| Every page | Top-level blocks rise 14px and fade in, 460ms, staggered 50ms (max 200ms). Card lists (`fx-stagger`) stagger 60ms per card, max 300ms. |
| Dashboard leaves | Five small leaves drift slowly (17–25s loops) around the recycle image; on laptops the image shifts up to 14px with the cursor. |
| Scan, while analysing | A glowing green line (forest mixed with white) sweeps over the photo until the answer arrives. |
| Scan result | Detected parts and their boxes appear one by one (140ms apart). The ₹ value counts up over 0.9s. The material breakdown bar (shades of forest) fills from the left. The sample-data label stays. |
| Recyclers | Clicking a card (or "Show on map") flies the map to its pin (0.8s); the pin bounces once on landing. Hover: card lifts 4px with a soft shadow, and its pin grows 1.3×. |
| "Start with your first scan" and the photo upload box | Dashed outline (SVG, follows the rounded corners) moves on hover; the icon floats. |
| "Register your shop" card | Soft mustard/sage light follows the cursor. |
| Quick actions | Pale green (sage) fill slides in from the left; arrow moves 4px right. |
| Inventory and handover cards | Very slight 3D tilt toward the cursor (max 3°). |
| Main green buttons | Slight magnetic pull toward the cursor (max 5px). |
| Buttons (all) | Colour change on hover, 150ms; scale to 0.98 while pressed. |
| Whole-link cards (`LinkCard`) | Lift 2px and darken border on hover. |
| Loading | Spinner, shown only after 300ms. |

Recycler cards lift even though they contain buttons: the whole card is clickable with a mouse (it shows the recycler on the map). Keyboard users use the "Show on map" button.

---

## 4. Accessibility rules

- **Touch targets:** every button and standalone link is at least 44×44px (`min-h-11`, icon buttons `size-11`).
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
