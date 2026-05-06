# Architecture

## Goals

1. **Visual fidelity** with the DataGenCloud Forms feature
   (cyan-on-radial-gradient look) without depending on Vuetify or MDI.
2. **Architectural fidelity** with the sibling packages
   (`nuxt-toast-notification`, `nuxt-confirm-dialog`,
   `nuxt-input-dialog`) so all four feel like one product family.
3. **Storage agnostic.** No fetch / XHR / localStorage / IndexedDB
   anywhere in the runtime. Persistence is the consumer's concern.
4. **Forward-compatible schema.** Adding a new field type or property
   in `v2` does not break consumers running `v1`.

## Layout

```
src/
├── module.ts                                   # Nuxt module entry
└── runtime/
    ├── types.ts                                # Public TypeScript contract
    ├── plugin.client.ts                        # Theme attribute on <html>
    ├── assets/
    │   ├── fonts/Shabnam/                      # Bundled Persian font
    │   └── styles/
    │       ├── form-theme.css                  # CSS variables, dark + light
    │       └── form-fonts.css                  # Shabnam @font-face
    ├── builder/
    │   ├── palette.ts                          # PALETTE_ITEMS
    │   └── layout.ts                           # rebalanceRow, insertColumn,
    │                                           # camelCaseFromLabel, ...
    ├── schema/
    │   ├── defaults.ts                         # createField/Column/Row/Schema
    │   ├── validate.ts                         # validateSchema, validateSubmission
    │   ├── serialize.ts                        # JSON serialize / parse
    │   └── legacy.ts                           # parseLegacy / serializeLegacy
    ├── composables/
    │   ├── useFormSchema.ts                    # schema helpers (pure)
    │   └── useFormManagement.ts                # theme + adapter + notify/confirm
    └── components/
        ├── icons/                              # ~22 inline SVG icon SFCs
        ├── FormFieldInputInternal.vue          # private — renders one field
        ├── FormBuilder.vue                     # design-time UI
        ├── FormRenderer.vue                    # run-time UI
        ├── FormPreview.vue                     # read-only run-time UI
        ├── FormList.vue                        # adapter-driven list
        └── FormLoader.vue                      # adapter-driven picker
```

## Schema

The schema is the single public contract. Everything else (components,
composables, theme) is built on top.

### Versioning

`SCHEMA_VERSION` is bumped only on **breaking** changes. Adding a new
optional property or a new field type is **non-breaking** — old
renderers ignore unknown types and warn once.

### Layout

Row × column × field. A row contains 1-3 columns; column `colSpan`
values within a row sum to exactly 12. The renderer maps directly to
CSS Grid (`grid-template-columns: repeat(12, minmax(0, 1fr))`).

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

### Legacy format

For backends like DataGenCloud's that already serialize field metadata
to a colon-separated string, `parseLegacy` / `serializeLegacy` are
exported from `nuxt-form-management/legacy`. The package never reads or
writes that format internally — JSON is canonical.

## Components

### `FormBuilder`

A single SFC, ~600 LOC. Holds an internal `schemaModel` ref (cloned
from props on mount, written back via `update:schema`) plus a
`selectedFieldId`, a `manuallyNamedFieldIds` Set (so auto-camelCase from
label stops once the user touches `name`), and a `dragState` ref that
tracks what's being dragged.

Drag-and-drop uses native HTML5 events (`dragstart`, `dragover`,
`dragenter`, `dragleave`, `drop`). Drop zones render conditionally
based on `dragState !== null` plus rules like "row already has 3
columns ⇒ no left/right drop zone".

The preview overlay uses `<Teleport to="body">` so it escapes the
builder's stacking context.

### `FormRenderer` and `FormPreview`

Both share `FormFieldInputInternal.vue`, which renders a single field
using native HTML inputs styled with `--form-*` CSS variables.
`FormPreview` is `<FormRenderer :readonly>` minus the actions and the
form element wrapper.

The `date-field` slot for custom pickers lives in the public
components (not `FormFieldInputInternal`), because Vue's template
compiler chokes on `<template v-else-if>` containing a `<slot>` with
defaults.

### `FormList` and `FormLoader`

Thin views over the registered `FormStorageAdapter`. Both render a
no-adapter empty state when nothing is registered, so dropping them
into a fresh project doesn't throw.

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

## Why no library for drag-and-drop?

Native HTML5 DnD is enough for desktop. Libraries like SortableJS or
vue-draggable would add 10-40 KB and tie us to their abstraction.
Mobile / touch DnD is poor in v0.1.0; if there's demand we'll expose
slot-based hooks for the canvas later.

## Why native `<input type="date">`?

The DataGenCloud original uses `vue3-persian-datetime-picker` plus a
Lottie loading animation — heavy and Persian-specific. We default to
the browser-native control which costs zero bytes and works for 95% of
cases. Consumers who need a Jalali / range / multi picker plug their
own component into the `#date-field` slot.

## Bundle budget

The proposal targets **< 50 KB minified+gzipped** for the module's
JS payload (excluding the optional Shabnam font). Measured before
release in section 10 of `tasks.md`.
