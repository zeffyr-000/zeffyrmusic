---
name: css-critical-rules
description: 'BREAKING CSS rules for the Zeffyr Music YouTube player — #player styles must live in global styles.scss, mobile height:1px, aspect-ratio override, and z-index above the fixed header. Read BEFORE any *.scss or *.css change, especially anything touching the player.'
---

# CSS Critical Rules - DO NOT VIOLATE

> **AI Agent Priority:** Read this FIRST before any CSS modifications.
> Violations will break YouTube player functionality.

## Rule 1: YouTube Player MUST Use Global CSS

**WHY:** YouTube iframe lacks Angular encapsulation attributes (`_ngcontent-xxx`)

**CORRECT:**

```scss
// ✅ src/styling/styles.scss (GLOBAL)
#player {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: 0;
  }
}
```

**WRONG:**

```scss
// ❌ src/app/player/player.component.scss (ENCAPSULATED)
#player {
  width: 100%;
  height: 100%; // Will NOT apply to external iframe
}
```

**VALIDATION:**

```typescript
// Test: Player iframe must have 100% dimensions
cy.get('#player iframe').should('have.css', 'width', '100%');
```

**FILES:**

- `styles.scss` → #player styles (REQUIRED)
- `player.component.scss` → #container-player, #queue-list only

---

## Rule 2: Mobile Player = 1px Height in Global CSS

**WHY:** YouTube API requires DOM attachment. Hidden via height, not display:none.

**CORRECT:**

```scss
// ✅ styles.scss (GLOBAL)
@media screen and (max-width: 767.98px) {
  #player {
    height: 1px;
  } // MUST be global
}

// ✅ player.component.scss (COMPONENT)
@media screen and (max-width: 767.98px) {
  #container-player {
    padding-bottom: 0; // Remove 16:9 aspect ratio
    height: 1px;
  }
  #player-sidebar {
    height: 1px;
  }
}
```

**WRONG:**

```scss
// ❌ player.component.scss - Will cause "not attached to DOM" error
@media screen and (max-width: 767.98px) {
  #player {
    height: 1px;
  } // Encapsulation blocks this
}
```

**ERROR IF VIOLATED:**

```
www-widgetapi.js:194 The YouTube player is not attached to the DOM.
API calls should be made after the onReady event.
```

**VALIDATION:**

```typescript
// Test: Mobile player must be 1px high
cy.viewport(375, 667);
cy.get('#player').should('have.css', 'height', '1px');
```

---

## Rule 3: Aspect Ratio Must Be Removed on Mobile

**WHY:** Desktop uses padding-bottom: 56.25% for 16:9. Mobile must override.

**CORRECT:**

```scss
// Desktop
#container-player {
  position: relative;
  padding-bottom: 56.25%; // 16:9 = 9/16 = 56.25%
  height: 0;
}

// Mobile override
@media screen and (max-width: 767.98px) {
  #container-player {
    padding-bottom: 0; // ⚠️ CRITICAL
  }
}
```

**WRONG:**

```scss
// ❌ Forgetting to override padding-bottom
@media screen and (max-width: 767.98px) {
  #container-player {
    height: 1px; // Not enough - padding-bottom still creates height
  }
}
```

---

## Rule 4: Expanded Mobile Player Shows the Video (Anchored, Never Moved)

**WHY:** Moving an iframe in the DOM reloads it and stops playback, so the iframe can never
be re-parented into the control bar. Instead, while the expanded mobile player renders
`.cb-video-slot`, global CSS pins `#player` over that slot with **CSS anchor positioning**.
This is the only exception to Rule 2.

```scss
// ✅ styles.scss (GLOBAL), mobile only, scoped by body:has(.cb-video-slot)
#container-player {
  z-index: auto;
} // drop the z-index:-1 stacking context
#player {
  position: fixed;
  position-anchor: --cb-video; // anchor-name set on .cb-video-slot (control bar)
  top: anchor(top);
  left: anchor(left);
  width: anchor-size(width);
  height: anchor-size(height);
  z-index: calc(var(--z-fixed) + 1); // above .cb-container (1030)
}
```

- The video is opt-in: the Song / Video switcher (`ControlBarComponent.isVideoMode`, reset to
  Song on every collapse) renders the slot only in Video mode; otherwise the artwork shows
  and `#player` stays 1px. Without anchor positioning (e.g. iOS < 26), a single
  `@supports not (anchor-name: --a)` rule in `control-bar.component.scss` hides the switcher, so
  Video mode never starts — no `@supports` needed in `styles.scss`.
- Fullscreen = `.cb-video-fullscreen-btn` (header row, Video mode; mobile counterpart of the desktop `.btn-fullscreen`), calling `requestFullscreen()` on the iframe (real
  Fullscreen API, no orientation lock: the user controls rotation). The UA `:fullscreen` styles are
  `!important` and override the anchored rule. No CSS pseudo-fullscreen.
- The anchor works across the tree because `<app-control-bar>` precedes `#main` in
  `app.component.html`. **Keep that order** or the anchor stops resolving.
- Don't add `transform`/`filter`/`contain`/`will-change` on any `#player` ancestor: it would
  become the fixed iframe's containing block and break the placement.
- `playsinline: 1` (playerVars) keeps iOS from jumping to native fullscreen.

---

## Quick Decision Tree

```
Need to style an element?
│
├─ Created by Angular component?
│  └─ YES → Use component.scss
│
├─ Created by external library (YouTube, Google)?
│  └─ YES → Use styles.scss (global)
│
└─ Bootstrap/framework override?
   └─ YES → Use _custom.scss or styles.scss
```

---

## File Structure Reference

```
src/styling/
├── styles.scss          # Global only: #player, Bootstrap overrides
├── _custom.scss         # Bootstrap variable overrides
└── _utilities.scss      # Reusable utilities (cards, loading, etc.)

src/app/
├── app.component.scss        # Main layout (#main, #container, #player-sidebar)
├── player/player.component.scss   # Queue list, container (NOT #player)
├── header/header.component.scss   # Header, controls bar
└── [feature]/[feature].component.scss
```

---

## Validation Commands

```bash
# Build must succeed
npm run build

# Lint must pass
npm run lint

# Desktop player test
# Open http://localhost:4200, play track, verify 16:9 aspect ratio

# Mobile player test
# Resize to <768px, verify player hidden but controls work
```

---

## Common Mistakes (Learn from History)

### Mistake 1: Moving #player to Component CSS

**Symptom:** Player content appears zoomed/incorrect dimensions  
**Fix:** Move #player styles back to styles.scss

### Mistake 2: Mobile #player in Component CSS

**Symptom:** "The YouTube player is not attached to the DOM"  
**Fix:** Move mobile #player { height: 1px; } to styles.scss

### Mistake 3: Forgetting padding-bottom Override

**Symptom:** Mobile player still visible (>1px height)  
**Fix:** Add #container-player { padding-bottom: 0; } on mobile

### Mistake 4: Fixed Overlay Behind the Header (z-index < 1030)

**Context:** Bootstrap `.fixed-top` (the app `<header>`) uses `z-index: 1030`.
Any `position: fixed` element that overlaps the header area and has a lower z-index
will be partially or fully hidden behind it — its top border/edge will be invisible.

**Symptom:** Top border of a fixed pill/banner appears cut off or invisible.

**Fix:** Set `z-index: 1031` (or higher) on the overlay, and position it **below** the header
(`top: calc(60px + ...) `) or use a negative offset **only if** z-index > 1030.

```scss
// ✅ Correct — visible above the header
.back-to-playlist-banner {
  position: fixed;
  top: calc(60px + env(safe-area-inset-top, 0px) - 12px); // slight overlap with header bottom
  z-index: 1031; // MUST be > Bootstrap .fixed-top (1030)
}

// ❌ Wrong — pill hides behind the header
.back-to-playlist-banner {
  position: fixed;
  top: calc(60px - 12px);
  z-index: var(--z-dropdown, 1000); // 1000 < 1030 → behind the navbar
}
```

**Zero layout shift rule:** Fixed overlays that appear/disappear MUST NOT shift page content.
Do NOT add `padding-top` to a sibling container to compensate — use `position: fixed` and
accept that the overlay floats above the content.

---

## Safe-area insets (`viewport-fit=cover` / iOS standalone PWA)

**Context:** `src/index.html` declares `viewport-fit=cover`, so in a pinned/standalone
PWA on a notched device the viewport extends **under the top notch / status bar and the
bottom home indicator**. Any UI anchored to the top or bottom edge of the screen must
compensate, or it renders under the notch.

**Rule:** Every top- or bottom-anchored surface MUST pad the matching safe-area inset:

```scss
padding-top: env(safe-area-inset-top, 0px); // or add it inside a calc()
padding-bottom: env(safe-area-inset-bottom, 0px);
```

`env()` with a `0px` fallback is a no-op on desktop and in a normal browser (the inset is
only non-zero in a full-screen PWA on a notched device), so it is always safe to add.

**Status bar style:** NEVER set `apple-mobile-web-app-status-bar-style` to `black-translucent`.
It runs the page under the status bar, and iOS 27 paints its scroll-edge blur (a frosted
"fog") over the header there — no CSS can remove it. With the default style the bar is
opaque and tinted by `theme-color` (synced with the header background in `AppComponent`),
and `safe-area-inset-top` resolves to `0` in portrait. Keep the top-inset paddings anyway:
iOS reads the status bar style only when the app is added to the Home Screen, so installs
made before the change still run under the bar until re-added.

**Already handled:** `app.component`, `header`, `control-bar`, `lyrics-panel`,
`toast-container`, and the ng-bootstrap `.modal` container (see `_utilities.scss`).

**Easy to miss:** ng-bootstrap modals — the default (non-centered) dialog only has a
`0.5rem` top margin, so its header opens under the notch. Fixed via `padding-top`/`bottom`
on `.modal` in `_utilities.scss`. When adding any new modal, overlay, sticky bar, or
bottom sheet, check this rule first.

---

## Emergency Recovery

If you broke the player:

1. **Check `styles.scss`** - Must contain #player styles
2. **Check mobile media query** - #player { height: 1px; } in global CSS?
3. **Check padding-bottom** - Set to 0 on mobile in player.component.scss?
4. **Git diff** - Compare with last working version

**Working reference commit:** January 20, 2026 refactoring

---

## Quality Standards

- Keep global CSS minimal (external elements and Bootstrap overrides only)
- Component styles must be scoped to their components
- Use English kebab-case for all IDs
- Maintain fast build times

---

## Related Documentation

- Full architecture: `/docs/CSS_ARCHITECTURE.md`
- Agent guidelines: `/AGENTS.md` (and `/CLAUDE.md`)
- Component patterns: the `angular-components` skill
