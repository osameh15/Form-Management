# Design — Vuetify port

## Versions

| Peer | Version range | Required? | Why |
|---|---|---|---|
| `vue` | `^3.5.0` | required | Floor raised to match Vuetify 3.9's `vue ^3.5.0` peer (Nuxt 4 ships Vue 3.5). |
| `vuetify` | `^3.9.0` | required | DataGenCloud uses `3.6.9`, but Vuetify ≤3.6.x pushes its SSR theme `<style>` via unhead's legacy `children` key, which Nuxt 4 (unhead v2) renders as a dead attribute — the whole UI renders unstyled/white. Vuetify 3.9.x emits the theme via `textContent`, which unhead v2 renders correctly. We require `^3.9.0` so the package works out-of-the-box on Nuxt 4 without an `unhead: { legacy: true }` workaround. |
| `@mdi/font` | `^7.4.0` | required | Vuetify's default icon set; we render `mdi-*` icons directly. Consumers using `mdi-svg` or a custom set must opt out via the new `iconSet` prop. |
No optional peer dependencies. The Jalali / Gregorian date picker is
built in-house using Vuetify primitives plus a small inline calendar-
math utility, so consumers never need to install a third-party picker.

## Component map (native → Vuetify)

| v0.1.0 element | v0.2.0 replacement |
|---|---|
| `<input class="form-field">` | `<v-text-field>` |
| `<input type="number" class="form-field">` | `<v-text-field type="number">` |
| `<select class="form-field">` | `<v-select>` |
| `<input type="checkbox">` + custom label | `<v-checkbox>` |
| `<textarea class="form-field">` | `<v-textarea>` |
| `<button class="form-btn form-btn--primary">` | `<v-btn color="primary" variant="elevated">` |
| `<button class="form-btn form-btn--danger">` | `<v-btn color="error" variant="text">` |
| `<button class="form-btn form-btn--ghost">` | `<v-btn variant="text">` |
| `<div class="form-card">` | `<v-card>` |
| Custom dialog backdrop | `<v-dialog>` |
| Custom data list | `<v-data-table>` |
| Custom segmented control | `<v-btn-toggle>` |
| Custom chip | `<v-chip>` |
| Inline SVG icons | `<v-icon icon="mdi-..." />` |
| Custom divider | `<v-divider>` |
| Custom toggle | `<v-switch>` |

## Module entry changes (`src/module.ts`)

What gets **removed**:

- Inline-icon component registrations (the ~22 `addComponent` calls for
  `IconBase`, `IconDragHandle`, etc.).
- The `loadShabnamFont`, `loadInterFont` options — Vuetify expects
  Roboto by default and the consumer's app handles webfonts. We KEEP
  the Shabnam font assets (still useful for Persian apps) and document
  them as an opt-in import: `import 'nuxt-form-management/fonts/shabnam.css'`.
- The custom theme CSS injection (`form-theme.css`). Vuetify's theme is
  authoritative.
- `plugin.client.ts` (set `data-form-theme`). Replaced by reading
  `useTheme().global.current.value.dark` inside components.

What gets **kept**:

- Module option `prefix` (component name prefix).
- Module option `theme` — repurposed: instead of writing the
  `data-form-theme` attribute, it sets the *default* Vuetify theme name
  via `runtimeConfig.public.formManagement.defaultTheme` so consumers
  can keep using `formManagement: { theme: 'dark' }` and have the
  components honor it on mount.
- The sibling-package detection (`runtimeConfig.public.toast`,
  `.confirmDialog`) and the `integrations` flags — unchanged.
- Component registration via `addComponent` for `FormBuilder`,
  `FormRenderer`, `FormPreview`, `FormList`, `FormLoader`.
- Composable registration via `addImports` for `useFormSchema`,
  `useFormManagement`.

What gets **added**:

- A small client plugin (`src/runtime/plugins/form-management.client.ts`)
  that applies the `defaultTheme` from
  `runtimeConfig.public.formManagement` to Vuetify
  (`useTheme().global.name.value = ...`) at execute time. We do **not**
  auto-`use(...)` Vuetify itself — the consumer has already done that
  for their app, and double-`use` would explode.
- A new `FormProgress.vue` component used by `FormList` / `FormLoader`
  for loading states. It wraps `v-progress-circular` with a gradient
  `<linearGradient>` defined inline (Vuetify primary → accent) and a
  scoped `spin-glow` keyframe animation. Public props: `size`,
  `width`, `color?`. Auto-registered with the configured `prefix`
  (`<FormProgress>` by default) but mainly used internally.
- A new `FormDatePicker.vue` component — see "Custom date picker" below.
- A tiny `src/runtime/utils/jalali.ts` (~40 LOC) implementing the
  standard Jalali↔Gregorian conversion algorithm (no dependency, MIT-
  licensed reference code). Pure functions, fully unit-tested.

## Animations & look-and-feel

DataGenCloud's Forms components carry ~72 occurrences of
`transition` / `animation` / `cubic-bezier` / `hover` / `translate*` in
scoped CSS. These are NOT covered by Vuetify defaults and must be
ported as-is into our component `<style scoped>` blocks. Inventory of
the load-bearing ones:

| Behavior | Source | Port target |
|---|---|---|
| Field-card hover lift | `FormBuilder.vue` `.field-card:hover { transform: translateY(-2px); box-shadow: ...; }` | Same scoped style, applied to `v-card.field-card`. |
| Drop-zone idle pulse | `FormBuilder.vue` `.drop-zone { animation: pulse 1.6s ease-in-out infinite; }` | Verbatim. |
| Drop-zone active gradient | `FormBuilder.vue` `.drop-zone-active { background: linear-gradient(...); }` | Verbatim. |
| Palette item drag hint | `FormBuilder.vue` `.palette-item:hover { transform: translateX(4px); }` | Verbatim, applied to `v-list-item`. |
| Action-card hover (form list) | `MyForms.vue` `.form-action-card:hover { transform: translateY(-4px); ... }` | Applied to `v-card.form-action-card`. |
| Refresh button spin-on-loading | `MyForms.vue` `@keyframes spin` + `:class="{ spinning: isLoading }"` on the `v-icon` | Verbatim. |
| Dialog enter/leave | Vuetify default | Use `<v-dialog transition="dialog-bottom-transition">` for the preview overlay (matches DataGenCloud). |
| Loading indicator | DataGenCloud Lottie | Custom `FormProgress.vue` — `v-progress-circular` with a gradient stroke (`stroke="url(#form-progress-gradient)"`) and a scoped `@keyframes spin-glow` animation that pulses the glow color. No Lottie peer. |
| Data-table skeleton | none in DataGenCloud | `v-skeleton-loader type="table-row@5"` rows shown while `loading="true"`, replaced by data when it resolves. |

The 12-column grid math (`colSpan` 1–12, sum to 12) **does not change**
— we just emit `<v-row><v-col cols="12" :md="colSpan">` instead of
custom CSS grid.

## Test strategy

- **Schema tests** (`test/schema-*.test.ts`, 4 files, ~30 cases) — keep
  as-is. Pure logic, no DOM.
- **Component tests** (`test/{FormPreview,FormRenderer,FormBuilder,FormList,useFormManagement,integrations}.test.ts`,
  ~47 cases) — rewrite with a shared `test/_setup.ts`:

  ```ts
  // test/_setup.ts
  import { createVuetify } from 'vuetify'
  import * as components from 'vuetify/components'
  import * as directives from 'vuetify/directives'
  import { config } from '@vue/test-utils'

  const vuetify = createVuetify({ components, directives })
  config.global.plugins = [vuetify]
  ```

  Tests target Vuetify's rendered DOM (`.v-text-field`, `.v-btn`, etc.)
  where they previously targeted our custom classes. Test *behavior*
  (props in, events out) stays the same.
- Coverage target: the same surface as v0.1.0 (~77 tests). A few
  tests that asserted on specific class names from our custom CSS will
  be dropped or rewritten; we should not gain or lose meaningful
  coverage.

## Module behavior changes (documented in README)

| Aspect | v0.1.0 | v0.2.0 |
|---|---|---|
| Theme | `--form-*` CSS vars + `data-form-theme` attribute | Vuetify `useTheme()` |
| Icons | Inline SVG SFCs | `<v-icon icon="mdi-..." />` (`@mdi/font` peer) |
| Drag-and-drop | Native HTML5 | Native HTML5 (no change) |
| Date picker (default) | `<input type="date">` | Built-in `<FormDatePicker>` — Vuetify-styled, supports Jalali + Gregorian, no third-party dep |
| Loading indicator | Spinning SVG | Custom `<FormProgress>` (gradient ring + glow pulse) + `v-skeleton-loader` rows in the data table |
| Persian font (Shabnam) | Bundled, opt-out | Bundled, **opt-in** (import the CSS file) |
| Custom slots | Same set | Same set + `<v-dialog>`'s `activator` is also exposed on `<FormPreview>` so consumers can put their own trigger button |

## Custom date picker — `<FormDatePicker>`

A single component handles both Jalali (Shamsi/Hijri Shamsi) and
Gregorian calendars. Built entirely on Vuetify primitives — no
`vuetify-labs` `v-date-picker` (which is Gregorian-only and still
behind a labs flag), and no third-party Persian picker.

### Architecture

```
<FormDatePicker>
├── <v-text-field readonly>          ← trigger / display
│   └── @click → toggle v-menu
└── <v-menu :close-on-content-click="false">
    └── <v-card> (the calendar panel)
        ├── header
        │   ├── <v-btn icon="mdi-chevron-left"> prev month
        │   ├── <v-btn variant="text"> month + year (opens year/month grid)
        │   └── <v-btn icon="mdi-chevron-right"> next month
        ├── <v-btn-toggle :model-value="calendar"> Gregorian / Jalali
        ├── weekday header row (Sat..Fri for Jalali, Sun..Sat for Gregorian)
        ├── day grid (6 × 7 of <v-btn variant="text">; selected day uses variant="elevated" color="primary")
        └── footer
            ├── <v-btn variant="text"> Today (jumps to today in active calendar)
            └── <v-btn color="primary"> Done
```

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `modelValue` | `string \| string[]` | `''` | ISO-8601 string(s) — single = `'YYYY-MM-DD'`, range = `[start, end]`, multi = `string[]` |
| `calendar` | `'gregorian' \| 'jalali'` | `'gregorian'` | Active calendar; user can switch via the toggle inside the menu |
| `dateType` | `'date' \| 'datetime' \| 'time'` | `'date'` | Per the schema's `dateType` |
| `dateMode` | `'single' \| 'range' \| 'multi'` | `'single'` | Per the schema's `dateMode` |
| `label` | `string` | `''` | Label for the trigger `v-text-field` |
| `placeholder` | `string` | `''` | Placeholder for the trigger `v-text-field` |
| `readonly` | `boolean` | `false` | Disable the menu |
| `required` | `boolean` | `false` | Forwarded to the trigger field |
| `error` | `boolean` | `false` | Forwarded to the trigger field |
| `errorMessages` | `string \| string[]` | `[]` | Forwarded to the trigger field |
| `density` | `'comfortable' \| 'default' \| 'compact'` | `'comfortable'` | Forwarded to the trigger field |

### Canonical value

The `modelValue` is **always Gregorian ISO-8601**, regardless of which
calendar the user picked dates in. The user-facing display in the
trigger field uses whichever calendar `calendar` prop says. This keeps
the persisted schema deterministic and stops us inventing a "Jalali
string format".

When the user types in the trigger field directly (typed input), we
parse against `calendar`, convert to Gregorian, and emit the Gregorian
string.

### Calendar math (`src/runtime/utils/jalali.ts`)

Implements:

```ts
export function gregorianToJalali(g: { year: number; month: number; day: number }): { year: number; month: number; day: number }
export function jalaliToGregorian(j: { year: number; month: number; day: number }): { year: number; month: number; day: number }
export function jalaliDaysInMonth(year: number, month: number): number
export function jalaliIsLeapYear(year: number): boolean
```

Reference algorithm: the standard "Birashk" / Khayyam algorithm, ~40
lines of integer math. No external library; copy-license-free
(public-domain reference implementation widely reproduced; we'll add
attribution in the file header).

### Range and multi modes

- `range`: user clicks a start day, then an end day. Between them,
  cells render with `v-btn variant="tonal"` to show the selection
  span.
- `multi`: each click toggles a day in/out of the array. Selected
  cells use `variant="elevated" color="primary"`.

### What it deliberately does NOT do (yet)

- Per-locale day / month names in languages other than Persian and
  English. (Other locales accepted via the standard `v-text-field`
  with `dateType='date'` if a consumer needs it.)
- Year-range picking via a typeable input (only via the
  prev/next chevrons or the year grid). Could be added in 0.3.0.
- Time-zone awareness. The component speaks "local civil date" —
  same as `<input type="date">`.

## Risks & mitigations

1. **Vuetify SSR head incompatibility on Nuxt 4.** Vuetify ≤3.6.x
   injects its theme `<style>` via unhead's legacy `children` key.
   Nuxt 4 ships unhead v2, which renders `children` as an HTML
   attribute on an empty `<style>` tag, so every `--v-theme-*`
   variable is undefined and the whole app renders white/unstyled.
   Mitigation: require `vuetify ^3.9.0` (verified `3.9.7`), whose
   `getHead()` uses `textContent` — rendered correctly by unhead v2.
   Verified live against Nuxt 4.4.4 / Vue 3.5.34 / unhead 2.1.13.
2. **MDI font weight.** `@mdi/font` ships ~300 KB of font + CSS.
   That's the consumer's problem if they already use MDI, but it's a
   non-trivial cost for consumers who don't. Documented in the
   Requirements section; the new `iconSet` prop lets advanced users
   opt out.
3. **Vuetify theme mismatch.** If the consumer's Vuetify theme is
   wildly different (e.g. a beige minimalist theme), our scoped
   hover/drop-zone gradients won't look right. Documented; the
   gradients use `var(--v-theme-primary)` etc. so they at least track
   the consumer's accent color.
4. **Vuetify SSR.** All our `v-` components are SSR-friendly. The
   FormProgress / FormDatePicker / loaders all hydrate cleanly because
   they're built on `v-progress-circular`, `v-menu`, `v-btn`, etc. —
   all SSR-safe out of the box.
5. **Jalali algorithm correctness.** We unit-test the conversion
   against a fixed table of ~30 known Gregorian↔Jalali pairs spanning
   1900–2100, including leap-year edge cases (Jalali leap-year cycle
   is irregular). Any future correction is a single-file change.

## What gets deleted from the working tree

- `src/runtime/components/icons/` (entire directory, 22 SFCs + index.ts)
- `src/runtime/assets/styles/form-theme.css`
- `src/runtime/plugin.client.ts` (replaced by the new
  `plugins/form-management.client.ts`)

## What gets archived (not deleted)

- The v0.1.0 OpenSpec change `add-form-management-module` is **archived**
  before this proposal starts — its `specs/*` are moved into
  `openspec/specs/{form-schema,form-builder,form-renderer}/` so this
  proposal's deltas have something to apply against.
