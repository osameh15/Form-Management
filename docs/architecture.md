# Architecture

## Goals

1. **Visual fidelity** with the DataGenCloud Forms feature, achieved by
   building on **Vuetify 3** — the same library DataGenCloud uses for
   its entire UI.
2. **Architectural consistency** with the sibling packages
   (`nuxt-toast-notification`, `nuxt-confirm-dialog`,
   `nuxt-input-dialog`) in terms of module-shape conventions: a single
   `defineNuxtModule` entry, `addComponent` + `addImports`, sibling-
   package detection via `runtimeConfig.public.*` keys. (The sibling
   packages remain Vuetify-free; this one is the exception, traded for
   visual parity.)
3. **Storage agnostic.** No fetch / XHR / localStorage / IndexedDB
   anywhere in the runtime. Persistence is the consumer's concern.
4. **Forward-compatible schema.** Adding a new field type or property
   in `v2` does not break consumers running `v1`.
5. **No third-party date picker.** The Jalali + Gregorian picker is
   built in-house on Vuetify primitives plus a small inline
   calendar-math utility.

## Layout

```
src/
├── module.ts                                   # Nuxt module entry
└── runtime/
    ├── types.ts                                # Public TypeScript contract
    ├── assets/
    │   ├── fonts/Shabnam/                      # Bundled Persian font (opt-in)
    │   └── styles/form-fonts.css               # Shabnam @font-face (opt-in import)
    ├── builder/
    │   ├── palette.ts                          # PALETTE_ITEMS (MDI icon names)
    │   └── layout.ts                           # rebalanceRow, insertColumn, ...
    ├── schema/
    │   ├── defaults.ts                         # createField/Column/Row/Schema
    │   ├── validate.ts                         # validateSchema, validateSubmission
    │   ├── serialize.ts                        # JSON serialize / parse
    │   └── legacy.ts                           # parseLegacy / serializeLegacy
    ├── composables/
    │   ├── useFormSchema.ts                    # schema helpers (pure)
    │   └── useFormManagement.ts                # adapter + notify/confirm
    ├── utils/
    │   └── jalali.ts                           # Jalali ↔ Gregorian math
    ├── plugins/
    │   └── form-management.client.ts           # Applies Vuetify theme name
    └── components/
        ├── FormFieldInputInternal.vue          # Private — renders one field
        ├── FormBuilder.vue                     # Design-time UI
        ├── FormRenderer.vue                    # Run-time UI
        ├── FormPreview.vue                     # Read-only run-time UI
        ├── FormList.vue                        # Adapter-driven list (v-data-table)
        ├── FormLoader.vue                      # Adapter-driven picker
        ├── FormDatePicker.vue                  # Jalali + Gregorian picker
        └── FormProgress.vue                    # Modern progress ring
```

## Schema

The schema is the single public contract. Everything else (components,
composables, theme) is built on top of it.

### Versioning

`SCHEMA_VERSION` is bumped only on **breaking** changes. Adding a new
optional property (e.g. `calendar` on `DateField` in 0.2.0) or a new
field type is **non-breaking** — old renderers ignore unknown types
and warn once.

### Layout

Row × column × field. A row contains 1-3 columns; column `colSpan`
values within a row sum to exactly 12. The renderer maps directly to
Vuetify's grid: `<v-row><v-col cols="12" :md="colSpan">`.

### Validation

Two validators, both pure functions returning `{ valid, errors[] }`:

- `validateSchema(schema)` — design-time errors (missing formName,
  zero fields, row colSpan ≠ 12, duplicate or invalid names, missing
  labels, unknown types).
- `validateSubmission(schema, submission)` — runtime errors (only
  required-field-missing for now).

Builder calls `validateSchema` on Save; renderer calls
`validateSubmission` on Submit. Both surface failures via the
`onValidationFailure` callback or the registered `notify` handler.

### Date values

For `date` fields, the canonical `modelValue` and the persisted
schema use **Gregorian ISO-8601** strings, regardless of which
calendar the user picks dates in. The Jalali calendar is a view,
not a storage format.

### Legacy format

For backends like DataGenCloud's that already serialize field metadata
to a colon-separated string, `parseLegacy` / `serializeLegacy` are
exported from `nuxt-form-management/legacy`. The package never reads or
writes that format internally — JSON is canonical.

## Components

### `FormBuilder`

Three-pane Vuetify layout (`v-row` + 3 × `v-col`):

- **Palette** — `v-card` containing a `v-list` of `v-list-item`s, each
  with a colored `v-avatar` showing the field-type's MDI icon. Items
  are draggable via the native HTML5 DnD API.
- **Canvas** — `v-card` with a 12-column `v-row` grid. Drop zones
  render between rows and on the left/right of rows with fewer than 3
  columns. Drop zones use a scoped `pulse` keyframe animation and an
  active-gradient state ported verbatim from DataGenCloud.
- **Property panel** — `v-form` with `v-text-field`, `v-textarea`,
  `v-switch`, and `v-btn-toggle` for the date-mode / date-type /
  calendar segmented controls.

The preview is a `v-dialog` with `dialog-bottom-transition`.

### `FormRenderer` and `FormPreview`

Both share `FormFieldInputInternal.vue`, which renders a single field
using Vuetify form primitives (`v-text-field`, `v-select`,
`v-checkbox`, `v-textarea`) plus our `<FormDatePicker>` for date
fields. `FormPreview` is `<FormRenderer :readonly>` minus the form
actions.

The `date-field` slot for custom pickers lives in the public
components (not `FormFieldInputInternal`), because Vue's template
compiler chokes on `<template v-else-if>` containing a `<slot>` with
defaults.

### `FormList` and `FormLoader`

Thin views over the registered `FormStorageAdapter`. `FormList` is a
`v-data-table` with sticky headers, row hover, and
`v-skeleton-loader` rows during loading. `FormLoader` is a `v-select`
+ `v-list-item` widget with `<FormProgress>` for its loading state.
Both show a no-adapter empty state when nothing is registered.

### `FormDatePicker`

Self-contained Jalali + Gregorian picker. Architecture:

```
<v-text-field readonly>          ← trigger / display
└── @click → toggle v-menu
└── <v-menu>
    └── <v-card> (the calendar panel)
        ├── header (prev / month-label / next)
        ├── <v-btn-toggle>  Gregorian / Jalali
        ├── weekday row (Sun..Sat or Sat..Fri)
        ├── 6×7 day grid of <button> cells
        └── footer (Today / Done)
```

Day-grid cells are plain `<button>` elements with scoped styles, not
`v-btn`s — that keeps the grid lightweight (42 buttons per render)
and gives us tight control over the selected / in-range / today /
out-of-month states.

Calendar math (`src/runtime/utils/jalali.ts`) implements the standard
Birashk / astronomical algorithm in ~40 lines of integer arithmetic.
Unit-tested against ~34 well-known Gregorian↔Jalali date pairs,
including leap-year edge cases.

### `FormProgress`

Wraps `v-progress-circular` with an inline SVG `<linearGradient>`
stroke (Vuetify primary → secondary) and a scoped `@keyframes
form-progress-glow` animation that pulses a `drop-shadow` filter
around the ring. Public props: `size`, `width`, `color`, `label`.

## Storage adapter

```ts
interface FormStorageAdapter {
  listForms(filter?): Promise<FormSchema[]>
  getForm(formId): Promise<FormSchema>
  saveForm(schema): Promise<void>
  deleteForm(formId): Promise<void>

  listSubmissions(filter): Promise<FormSubmission[]>
  getSubmission(submissionId): Promise<FormSubmission>
  saveSubmission(submission): Promise<void>
  deleteSubmission(submissionId): Promise<void>
}
```

Module-scoped singleton. Components access it via the
`useFormManagement()` composable, which also exposes
`registerAdapter`, `hasAdapter`, and thin async wrappers.

## Sibling-package integration

The module looks at `nuxt.options.runtimeConfig.public.toast` and
`.confirmDialog` during `setup()`. If either key is present (because
the sibling module ran first), the corresponding flag in
`runtimeConfig.public.formManagement.integrations` is set to `true`.

The runtime `notify()` and `confirm()` helpers are called by the
components directly. They prefer:

1. A handler registered via
   `useFormManagement().registerNotify` / `.registerConfirm`.
2. Fallback to `console` (notify) or always-`true` with a one-time
   warning (confirm).

The README documents the recommended one-liner that wires the siblings
into the registered handlers. We do not auto-import the siblings —
that would create a hard dependency, and the consumer may want to
route through their own toast/confirm system.

## Why we use Vuetify (and why the sibling packages don't)

`nuxt-toast-notification`, `nuxt-confirm-dialog`, and
`nuxt-input-dialog` are simple, primarily-visual widgets — a toast, a
yes/no dialog, an input prompt. Their UX surface area is small enough
that a hand-rolled native-HTML implementation looks great with little
effort and avoids any Vuetify version conflict.

`nuxt-form-management` is different. It's a small *application* —
data tables, sticky headers, dialog transitions, drag-and-drop
interactions, calendar grids, segmented controls, sortable lists,
focus management, error states, skeleton loaders. Hand-rolling all of
that to match Vuetify's polish is months of work. Building on top of
Vuetify gets us 95% of the way there immediately.

The trade-off is documented in the README's "Requirements" section:
this package only suits consumers who already use Vuetify (or are
willing to). For consumers who don't, v0.1.0 remains tagged and
usable.

## Why no library for drag-and-drop?

Native HTML5 DnD is enough for desktop. Libraries like SortableJS or
vue-draggable would add 10-40 KB and tie us to their abstraction.
DataGenCloud's Forms also uses native DnD despite having vuedraggable
in their deps (vuedraggable is used elsewhere). Mobile / touch DnD is
poor in v0.2.0; if there's demand we'll expose slot-based hooks for
the canvas later.

## Why a custom date picker?

Three reasons:

1. **No mature Jalali picker on Vuetify 3.** The Vuetify-labs
   `v-date-picker` is Gregorian-only. Third-party Persian pickers
   (e.g. `@alireza-ab/vue3-persian-datepicker`) work but add another
   peer dependency and don't match Vuetify's look as cleanly as a
   purpose-built component.
2. **Calendar switching needs a unified codebase.** Switching between
   Jalali and Gregorian views while preserving the same wall-clock
   date is awkward to coordinate between two unrelated pickers.
3. **Canonical Gregorian storage.** Owning the picker lets us
   guarantee the `modelValue` is always Gregorian ISO-8601, regardless
   of view. Third-party pickers often emit Jalali strings directly.

The cost is one ~40-LOC calendar-math file plus one ~250-LOC SFC,
fully unit-tested. We treat that as cheap relative to the
maintenance risk of a third-party dep.

## Bundle

The 50 KB budget from v0.1.0 no longer applies — Vuetify is the
consumer's responsibility. Our own JS payload should shrink versus
v0.1.0 (no inline icons, no custom theme CSS, no Inter font link),
even with the new `<FormDatePicker>` + `<FormProgress>`. Measure with
`npm run prepack` and check `dist/`.
