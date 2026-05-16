# Changelog

## 1.0.0 — First stable release

Stabilises the Vuetify rewrite and brings the builder/renderer to full
behavioural parity with the DataGenCloud Forms feature it was extracted
from. The persisted JSON schema is unchanged from 0.x.

### Breaking

- **Peer dependency floors raised:** `vuetify ^3.9.0` (was `^3.6.0`)
  and `vue ^3.5.0` (was `^3.4.0`). Vuetify ≤3.6 emits its SSR theme
  `<style>` via unhead's legacy `children` key, which Nuxt 4 (unhead
  v2) renders as a dead attribute — the whole UI renders white.
  Vuetify 3.9 emits it via `textContent` and renders correctly.

### Added

- **Optional peer integrations:** `nuxt-toast-notification` and
  `nuxt-confirm-dialog` (`^1.1.0`) are declared as optional peer
  dependencies. When installed and bridged via
  `registerNotify` / `registerConfirm`, save validation, form deletes
  and submission deletes surface as toasts and confirm dialogs.
- **Auto-generated field names** — dropping a palette field assigns a
  unique `<type>_<counter>` name (e.g. `text_1`), matching the original
  builder; the label stays blank for the designer (and is required to
  save). Unblocks the previously-failing save flow.
- **Interactive Preview** — the builder's Preview is now a live test
  harness (renders `<FormRenderer>`); you can type/select/pick dates.
- **DataGenCloud-style drop zones** — three staggered pulsing dots with
  an ellipsised 11px label (dots-only for the narrow column zones, so
  text never crops).
- **Submission delete + confirm** in the renderer; **form delete** in
  `<FormList>` now routes through the confirm hook with a success toast.

### Fixed

- **Drag-to-reorder** — only the first field could be moved. Drop
  zones are now revealed on a 50ms delay (matching the original)
  instead of synchronously in `dragstart`, which had reflowed the
  canvas mid-drag and aborted the native drag for every other card.
- **Field drag handle** — replaced the Vuetify `<v-btn>` handle (whose
  ripple/overlay swallowed `dragstart`) with a plain draggable `<div>`.
- **Preview dialog height** — the auto-grow `<v-textarea>` had no
  `max-rows`, so it (and the dialog) grew unbounded. Capped the
  textarea at 8 rows and made the preview dialog `scrollable` with a
  `88vh` max-height, so long forms scroll inside the dialog body.
- **Light theme** — all hard-coded near-black / cyan values replaced
  with Vuetify theme variables (`--v-theme-surface` /
  `--v-theme-primary`), so panels adapt to light, dark and any
  consumer theme instead of looking broken on light.
- **Reload flash (FOUC)** — `features.inlineStyles`, disabled
  page/layout transitions, and a critical inline shell-background
  style (using `textContent`, unhead-v2 safe).
- **CSP `unsafe-eval`** — confirmed library is eval-free; the warning
  came from Nuxt/Vue Devtools (disabled in the playground).

### Changed

- Repo is now fully independent of sibling directories — the optional
  integrations resolve from the npm registry, not local `file:` paths.
- Removed dead code (`camelCaseFromLabel`, an unused keyframe) and the
  obsolete native icon components / `form-theme.css`.
- Playground: modern landing page, layout-level Back button,
  full-width shell, toast-based save feedback (snackbar removed).
- Test suite: **120 passing** (added Jalali, FormDatePicker, and
  builder-layout name-generation tests).

## 0.2.0 — Vuetify port

This release replaces the v0.1.0 native implementation with a Vuetify-
based one for pixel-perfect parity with the DataGenCloud Forms feature.
The schema is unchanged; consumer code is mostly source-compatible
modulo the new peer-dependency requirements.

### Breaking

- **`vuetify ^3.6.0` is now a required peer dependency.** Your host
  app must install and register Vuetify before mounting any component
  from this module. See the new "Requirements" section of the README
  for the exact `nuxt.config.ts` + plugin snippets.
- **`@mdi/font ^7.4.0` is now a required peer dependency.** The
  built-in icons use the MDI icon classes directly.
- **Module options `loadShabnamFont`, `loadInterFont`, `autoMount`
  are deprecated no-ops.** Shabnam is now opt-in via
  `css: ['nuxt-form-management/fonts/shabnam.css']`. The Inter web
  font is no longer auto-loaded — your Vuetify setup chooses the UI
  typeface (Roboto by default). The Vuetify theme plugin always
  mounts.
- **The `--form-*` CSS variable palette is removed.** Theming now goes
  through Vuetify's `useTheme()`. The `theme` module option now sets
  a Vuetify theme name (default `'formDark'`) rather than `'dark'` /
  `'light'`.
- **`FormBuilder` and `FormPreview` / `FormRenderer` markup classes
  changed.** Class names are now `form-builder__*`, `form-renderer__*`,
  `form-preview__*` (BEM-style with `__`) and most of the bespoke
  inputs are replaced by Vuetify components (`v-text-field`,
  `v-select`, `v-checkbox`, `v-textarea`, `v-data-table`,
  `v-dialog`, ...). If you targeted internals via CSS, you'll need to
  retarget.

### Added

- **`<FormDatePicker>`** — built-in Jalali + Gregorian date picker
  component using only Vuetify primitives plus a 40-LOC inline
  calendar-math utility (`src/runtime/utils/jalali.ts`). Supports
  `single`, `range`, and `multi` selection modes. Calendar can be
  switched on the fly. Canonical `modelValue` is always Gregorian
  ISO-8601 regardless of the active view.
- **`<FormProgress>`** — custom modern progress indicator
  (`v-progress-circular` + scoped gradient + glow pulse animation).
  Exposed for direct consumer use.
- **Module option `iconSet`** — defaults to `'mdi'`. Set to
  `'mdi-svg'`, `'fa'`, etc. if your Vuetify config uses a different
  icon set.
- **`density` prop** on `<FormRenderer>` and `<FormPreview>` —
  forwarded to every rendered Vuetify input.
- **`CalendarSystem` type and `calendar` property on `DateField`** —
  optional; defaults to `'gregorian'`. Older schemas without it are
  still valid.
- **34 new tests** for the Jalali ↔ Gregorian conversion, including
  fixed-table cross-checks against well-known dates (Nowruz 1369,
  1403, 1404; Iranian Revolution date; leap-year boundaries).
- **6 new tests** for `<FormDatePicker>`.

### Changed

- All components rewritten on Vuetify (see "Breaking" above for the
  list of replacements).
- `FormList` now uses `v-data-table` with sticky headers, sortable
  columns, hover rows, and `v-skeleton-loader` loading rows.
- `FormLoader` now uses `v-select` + `v-list-item` inside a card,
  with `<FormProgress>` for the loading state.
- `FormBuilder` palette items now show MDI icons inside `v-avatar`s
  with the same color-coded category scheme as DataGenCloud.
- Drop-zone animations (pulse, active-gradient, hover-lift) ported
  verbatim from DataGenCloud's `FormBuilder.vue` scoped styles.
- Preview overlay is now a `v-dialog` with the
  `dialog-bottom-transition`.
- Property panel uses `v-text-field`, `v-textarea`, `v-switch`, and
  `v-btn-toggle` for the date-mode / date-type / calendar segmented
  controls.

### Removed

- All 22 inline SVG icon SFCs in `src/runtime/components/icons/` —
  replaced by `<v-icon icon="mdi-..." />`.
- `src/runtime/assets/styles/form-theme.css` — Vuetify's theme is now
  the source of truth.
- The custom `data-form-theme` attribute on `<html>` — replaced by
  `useTheme().global.name.value`.
- The old `src/runtime/plugin.client.ts` — replaced by
  `src/runtime/plugins/form-management.client.ts` (Vuetify theme
  application only).
- The `loadInterFont` Google Fonts `<link>` injection.

### Not yet

- Published to npm. Install via `github:osameh15/Form-Management` for
  now.
- Conditional field visibility (`showIf` rules).
- Multi-page / step forms.
- Touch / mobile drag-and-drop polish.
- DataGenCloud migration (separate change).
- Custom hour/minute UI for `dateType="datetime"` /
  `dateType="time"` — currently the time portion is omitted from the
  trigger display.

## 0.1.0 — Initial release

First public scaffold of `nuxt-form-management`. Zero-dependency
(no Vuetify) drag-and-drop form builder + renderer with custom CSS
theming. See git history for full v0.1.0 details.
