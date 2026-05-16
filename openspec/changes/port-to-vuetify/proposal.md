# Port `nuxt-form-management` to Vuetify

## Why

The v0.1.0 module deliberately avoided Vuetify so it would feel like one
product family with the sibling packages (`nuxt-toast-notification`,
`nuxt-confirm-dialog`, `nuxt-input-dialog`), all of which are
zero-dependency. The native HTML + custom-CSS implementation works and
ships ~50 KB gzipped, but it has two problems for the primary consumer:

1. **Visual fidelity gap.** DataGenCloud (the original feature this
   module is extracted from) uses Vuetify 3.6.9 everywhere. Its Forms
   screens lean hard on Vuetify-specific look-and-feel: `v-data-table`
   sticky headers and row hover, `v-dialog` enter/leave transitions,
   `v-btn-toggle` segmented selectors, `v-chip` field-type badges,
   `v-progress-circular` spinners, mdi-icon hover transforms, plus
   ~70 hand-tuned `transition` / `animation` / `cubic-bezier` declarations
   inside the Forms components. Reproducing all of that with native HTML
   and inline SVGs has been a slow grind with no clear "done" line.

2. **Maintenance cost.** Every animation, hover state, icon, focus ring,
   and dialog transition currently lives in our scoped CSS. Vuetify
   already ships and maintains all of it. Keeping our own version in
   sync with DataGenCloud's evolving design is a tax on every change.

For the primary use case (DataGenCloud and similar Vuetify-based Nuxt
apps), making Vuetify a documented peer dependency is the right
trade-off: consumers who already use Vuetify get pixel-perfect parity
out of the box, and consumers who don't use Vuetify simply use a
different package.

This proposal **replaces** the v0.1.0 native implementation. The
schema, composables, storage adapter, and sibling-package wiring stay;
the component layer is rewritten on Vuetify primitives.

## What Changes

### Public API (additive / preserved)

- `FormSchema`, `FormField`, `FormStorageAdapter`, `FormValues`,
  `FormSubmission` — **unchanged**. The schema is the contract; the
  visual port does not alter it.
- `useFormSchema()`, `useFormManagement()` — **unchanged signatures**.
  Internal implementations are simplified where Vuetify subsumes a
  helper (e.g. theme attribute is now Vuetify's `theme` prop).
- Component public props, events, and slots — **mostly unchanged**.
  Two additions:
  - `<FormBuilder>` gains an `iconSet` prop (default `'mdi'`) so
    consumers using a different Vuetify icon set can opt out.
  - `<FormRenderer>` gains a `density` prop (`'comfortable'` |
    `'default'` | `'compact'`) forwarded to Vuetify inputs.

### Implementation (replaced)

- All ~22 inline SVG icon SFCs in `src/runtime/components/icons/`
  → **removed**. Components use `<v-icon icon="mdi-..." />` directly.
- `src/runtime/assets/styles/form-theme.css` (custom `--form-*` palette,
  dark + light) → **removed**. Vuetify's theme system is the source of
  truth. The `data-form-theme` attribute helper is dropped in favor of
  Vuetify's `useTheme()`.
- `src/runtime/components/FormFieldInputInternal.vue` → **rewritten**
  using `v-text-field`, `v-select`, `v-checkbox`, `v-textarea`,
  `v-text-field type="number"`.
- `src/runtime/components/FormBuilder.vue` → **rewritten** using
  `v-card`, `v-list`, `v-list-item`, `v-row`, `v-col`, `v-form`,
  `v-text-field`, `v-select`, `v-switch`, `v-btn`, `v-btn-toggle`,
  `v-chip`, `v-divider`, `v-spacer`. Native HTML5 DnD logic preserved
  (DataGenCloud uses native DnD too — vuedraggable is in their deps
  but not used by Forms).
- `src/runtime/components/FormPreview.vue` / `FormRenderer.vue` →
  **rewritten** using `v-dialog` (preview overlay) + `v-card` /
  `v-card-text` / `v-card-actions` / `v-form`.
- `src/runtime/components/FormList.vue` → **rewritten** using
  `v-data-table` (sticky headers, row hover, sort, pagination).
- `src/runtime/components/FormLoader.vue` → **rewritten** using
  `v-dialog` + `v-list-item` + `v-progress-circular`.
- Drag-and-drop visual feedback — drop-zone pulse, hover-lift on
  field cards, the active drop-zone gradient — ported from the
  DataGenCloud scoped styles verbatim (the only custom CSS we keep).
- Date picker → custom-built `<FormDatePicker>` component using
  Vuetify primitives (`v-menu`, `v-card`, `v-btn` for day cells,
  `v-btn-toggle` for view switching) plus a tiny inline
  Jalali↔Gregorian conversion utility (~40 LOC, no dependency). Supports
  `calendar: 'gregorian' | 'jalali'` and the three existing schema modes
  (`single` / `range` / `multi`). Custom pickers still pluggable via the
  `#date-field` slot for consumers with exotic needs.
- Loading state in `<FormList>` / `<FormLoader>` → a custom modern
  progress component (`FormProgress.vue`) built on Vuetify primitives:
  `v-progress-circular` with a gradient stroke + scoped keyframe
  animation for the spinner ring, plus `v-skeleton-loader` rows in the
  data table while items load. No Lottie dependency.

### Package metadata (breaking for consumers)

- `package.json`:
  - `peerDependencies`: `vuetify ^3.9.0`, `@mdi/font ^7.4.0`,
    `vue ^3.5.0`. No optional peers. (Floor raised from `3.6.0`:
    Vuetify ≤3.6.x's SSR theme `<style>` is dropped by Nuxt 4's
    unhead v2; `3.9.x` emits it via `textContent` and renders.)
  - (`peerDependenciesMeta` is not needed since all peers are required.)
  - `keywords`: drop `"zero-dependency"`, `"no-vuetify"`; add `"vuetify"`,
    `"mdi"`.
- `README.md`: rewritten front matter. "Vuetify 3.x form module" instead
  of "Zero-dependency...". Add a "Requirements" section listing peer
  deps and a "What if I don't use Vuetify?" pointer (suggest forking
  v0.1.0 or filing an issue).
- `CHANGELOG.md`: new `0.2.0` entry under "Changed" + "Breaking" headings.
- `openspec/project.md`: rewritten "Tech Stack", "Excluded", "Constraints",
  and "External Dependencies" sections to reflect the Vuetify-based
  architecture.

### Tests

- All 4 schema test files (`test/schema-*.test.ts`) — **unchanged**.
  The schema is the contract.
- 6 component test files — **rewritten** with a shared Vuetify test
  plugin (`createVuetify()` + global mount config). Same test names
  and expectations where possible; some assertions necessarily target
  Vuetify-rendered DOM (e.g. `.v-text-field` instead of `input.form-field`).
- `test/integrations.test.ts` — **mostly unchanged** (it tests the
  composable, not the DOM).

### Bundle

The 50 KB target from v0.1.0 no longer applies — Vuetify is the
consumer's responsibility. Our own JS payload should shrink
(no inline icons, no custom theme CSS); we'll re-measure and document
the new number in the CHANGELOG.

## Impact

- **Breaking for v0.1.0 consumers.** Installing `0.2.0` without
  Vuetify in the host app will produce missing-peer warnings and
  components that render nothing useful. Mitigated by a clear
  Requirements section in the README and an `npm` peer-dep warning.
- **Semver:** bump to `0.2.0` (pre-1.0, minor bumps may break per
  npm convention).
- **Repository:** `main` is the published branch. The v0.1.0 work
  remains tagged at `v0.1.0`; v0.2.0 will be tagged after publish.
- **Affected specs:** `form-builder` (MODIFIED), `form-renderer`
  (MODIFIED). `form-schema` is unchanged.
- **Affected code:** ~all runtime components rewritten; schema /
  composables / module entry mostly preserved.

## Alternatives Considered

- **B. Keep v0.1.0 native, iterate on animations to close the gap.**
  Rejected: the gap is wide (Vuetify ships ~hundreds of polished
  micro-interactions; we'd be rebuilding all of them).
- **C. Ship a parallel `nuxt-form-management-vuetify` repo.** Rejected
  for now (twice the maintenance, no clear second audience identified).
  Can be revisited if a Vuetify-free consumer asks.
- **D. One package, two entry points.** Rejected: complicated build,
  peer-dep semantics don't support "required only when this entry is
  imported", documentation gets confusing fast.
