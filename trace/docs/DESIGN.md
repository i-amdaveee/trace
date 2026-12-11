# Design notes

**Feel:** serene, mature, "in flux". Calm drifting colour and wave lines, big editorial type, generous rounded shapes. Reference: the Kinetic-style layout (giant wordmark, soft backdrop, rounded white cards, pill controls) but in a green and amber palette, not orange.

## Palette (`web/app/globals.css`)
Deep green `#0f3d2e` / `#1f7a5c` / mist `#e6f2ec`; amber accent `#f2a900` / `#fff4d6`; ink `#1b2a24` / `#5e6b66`; danger `#b3261e`; warning `#7a4f00`. Backgrounds are pale green-greys. shadcn variables are mapped onto these.

## Type
- Display: **Instrument Serif** (headlines, big numbers, italic emphasis on one word, e.g. *real*, *check*).
- Body/UI: **Manrope**.
- Wordmark "trace" is serif italic, huge, cropped by the section edge.

## Components
- Floating glass pill header with wave logo mark (`components/app-header.tsx`).
- `FlowBackground`: drifting blurred colour fields, motion-blur streaks, 16 slowly moving wave lines. Pure CSS/SVG; honours `prefers-reduced-motion`.
- `PageShell` + `GlassCard`: full-bleed calm backdrop with a rounded white card.
- Pill buttons (`buttonClass`), 1rem+ radii, soft shadows.
- Motion: `motion` library for scroll reveals and result fades; Animate UI `Tabs` (sliding indicator) on the scan page. Keep animation slow and eased.

## Rules of thumb
- One clear message per screen; serif headline, one italic accent word.
- Green = trust, amber = action/attention, red only for danger.
- Never rely on colour alone: every result has an icon and words.
- Respect reduced motion; keep tap targets >= 44px.

## Dev-only previews (disabled in production)
`/scan?demo=claimed|already_claimed|invalid_code|recalled|verified|reported|expired|not_found`, `/batch/demo`, `/my-batches?preview=1`, `/register?preview=1`.

## Ideas not done yet
Dark mode, photo upload for batches, more Animate UI components (carousel on landing), PWA install, a scanning "success" animation.
