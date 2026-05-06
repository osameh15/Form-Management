## Context

The package extracts the UX from the DataGenCloud Forms feature (~7,500
lines across 5 components and 4 pages) and rebuilds it as a clean,
self-contained Nuxt module. It must:

- Match the architecture and look of three already-published sibling
  packages (`nuxt-toast-notification`, `nuxt-confirm-dialog`,
  `nuxt-input-dialog`) so they feel like a family.
- Drop all host-app dependencies — Vuetify, MDI, the
  `useMainApi`/`useAuthStore` composables, hardcoded
  `COMPLEXES`/`COMPLEX_PLANTS` constants, the colon-separated
  option-string serialization format, the Persian DatePicker dependency.
- Be **storage-agnostic** so any backend works.

The DataGenCloud version is the visual reference, **not** the source of
truth. Its drag-and-drop logic, row/column model, and field property
panel are good; its persistence format and Vuetify dependencies are not.

## Goals / Non-Goals

### Goals

- Three usable components: `<FormBuilder>`, `<FormPreview>`,
  `<FormRenderer>` — visually identical (or close) to the DataGenCloud
  screens.
- Plain-JSON, versioned form schema that round-trips losslessly through
  `JSON.stringify` / `JSON.parse`.
- Zero runtime dependencies beyond `@nuxt/kit` (build-time only).
- Optional, automatic integration with sibling packages when present.
- Bundle target: under 50 KB minified + gzipped (excluding optional fonts).
- Forward-compatible schema: an old renderer can render a new schema by
  ignoring unknown field types and properties.

### Non-Goals

- A general-purpose form-builder framework with conditional logic,
  validation rules DSL, computed fields, or multi-page wizards. (Future
  work, separate change.)
- Server-side schema migration tooling.
- Built-in i18n. The component texts (`"Drop Fields Here"`,
  `"My Forms"`, etc.) are exposed as a single `labels` prop / module
  option for translation.
- Backend persistence. Consumers own it.
- Replicating the hardcoded DataGenCloud complex/plant/asset filters.
  These become slots.

## Key Decisions

### Decision 1: One package, three capabilities

`form-schema`, `form-builder`, `form-renderer`.

- `form-schema` is the data contract — types, defaults, JSON
  (de)serialization, validation. Exposed as a `useFormSchema()`
  composable. Has no Vue UI dependencies and is testable in isolation.
- `form-builder` owns the design-time UI (`<FormBuilder>`).
- `form-renderer` owns the run-time UI (`<FormRenderer>`,
  `<FormPreview>`).

**Alternative considered:** publish three separate npm packages
(`nuxt-form-schema`, `nuxt-form-builder`, `nuxt-form-renderer`).
Rejected — overhead of three releases for one product, and the
audience always wants all three together. A single capability split is
enough; package boundaries can come later if needed.

### Decision 2: JSON schema, not a colon-separated string

The DataGenCloud version stores field options as a string like
`"rowIndex:0, colIndex:0, colSpan:12, label:My Label, options:[1,2,3]"`
because of an existing backend column shape. That format is fragile
(no escaping for `:` or `,`), bound to a specific backend, and not
introspectable in TypeScript.

The new module uses a plain JSON object as the canonical form. A
`serializeLegacy` / `parseLegacy` helper is provided as an optional
import for consumers (such as DataGenCloud) that need to read or write
the legacy column format — but the **canonical** schema everywhere in
the module API is JSON.

**Alternative considered:** use the legacy string everywhere. Rejected
— it leaks a host-app concern into a public package.

### Decision 3: Native HTML5 drag-and-drop, no library

`vue-draggable`, `Sortable.js`, `pragmatic-drag-and-drop` etc. all add
~10–40 KB and tie us to their abstraction. The DataGenCloud version
already uses native `dragstart` / `dragover` / `drop` events directly
and works fine. We keep that approach.

**Risk:** native DnD on touch devices is poor. Acceptable for v1; a
later change can add pointer-events fallback or expose a slot for
overriding the DnD layer.

### Decision 4: Native `<input type="date">` by default; slot for override

The DataGenCloud version uses `vue3-persian-datetime-picker` with a
custom Lottie loading animation and complex theming — heavy and
opinionated. We default to the browser-native `<input type="date">`
which costs zero bytes and works everywhere.

For consumers who need a Persian/Jalali picker, we expose a
`#date-field` slot on `<FormRenderer>` / `<FormPreview>` and a
`#date-input` slot on `<FormBuilder>`'s preview pane. The slot
receives `{ field, modelValue, 'onUpdate:modelValue' }`.

### Decision 5: Storage is event-based; adapter is opt-in convenience

Primary API:

- `<FormBuilder @save="..." @preview="...">`
- `<FormRenderer @submit="..." @load-submission="...">`

Convenience layer (optional):

```ts
interface FormStorageAdapter {
  listForms(filter?: Record<string, unknown>): Promise<FormSchema[]>
  getForm(formId: string): Promise<FormSchema>
  saveForm(schema: FormSchema): Promise<void>
  deleteForm(formId: string): Promise<void>

  listSubmissions(formId: string): Promise<FormSubmission[]>
  getSubmission(submissionId: string): Promise<FormSubmission>
  saveSubmission(submission: FormSubmission): Promise<void>
  deleteSubmission(submissionId: string): Promise<void>
}

const fm = useFormManagement()        // composable
fm.registerAdapter(myAdapter)         // optional
```

If an adapter is registered, optional helper components like
`<FormList>` (the equivalent of `MyForms.vue`) and `<FormLoader>`
just work. If no adapter, those components show a slot-based empty
state and the consumer wires lists themselves.

**Alternative considered:** mandate the adapter. Rejected — too
prescriptive; some consumers will want to drop a `<FormBuilder>`
into an existing app and just listen to `@save`.

### Decision 6: Sibling-package integration via runtime config sniffing

`nuxt-toast-notification` and `nuxt-confirm-dialog` register
`runtimeConfig.public.toast` and `runtimeConfig.public.confirmDialog`
respectively. At setup time, the form-management module checks
`nuxt.options.runtimeConfig.public` for those keys and wires its
internal `notify()` / `confirm()` helpers to call `useToast()` /
`useConfirmDialog()` if available.

If neither is registered, a consumer can pass `notify` / `confirm`
callbacks through module options:

```ts
formManagement: {
  notify: (level, title, body) => myToast(level, title, body),
  confirm: opts => myConfirm(opts),
}
```

If neither sibling nor callbacks are configured, `notify` is a no-op
and `confirm` immediately resolves to `true` (with a `console.warn`
once at startup explaining the consumer should wire one of these).

**Alternative considered:** hard peer-dependency on the sibling
packages. Rejected — forces every consumer to install both even if
they only want one component.

### Decision 7: Theme via CSS variables, single `--form-*` namespace

Mirroring `nuxt-confirm-dialog`'s `--confirm-*` and
`nuxt-toast-notification`'s `--toast-*`. Default theme file ships at
`runtime/assets/styles/form-theme.css`. Consumers override variables
in their own CSS:

```css
:root {
  --form-bg-gradient: radial-gradient(...);
  --form-accent: #00ffff;
  --form-success: #30e0a1;
  --form-danger: #dc143c;
  --form-border: rgba(255, 255, 255, 0.5);
  /* ... */
}
```

A `theme: 'dark' | 'light'` module option seeds defaults at the
`<html>` level via `data-form-theme`, like the sibling packages.

### Decision 8: Inline SVG icons, no font

Five or six small inline SVGs (drag-handle, close, save, plus,
trash, eye for preview, calendar). Authored as Vue components in
`runtime/components/icons/` to keep the bundle modular and avoid an
icon-font dependency.

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| Visual drift from DataGenCloud screens during the rewrite | Take side-by-side screenshots of the original screens before starting; check at each milestone (builder, renderer, preview, list). |
| Bundle bloat from icons + drag-drop + property panel | Hard budget: 50 KB minified+gzipped. Measure after each capability is implemented; if exceeded, drop bundled fonts and ship them as separate optional CSS files (already done in sibling packages). |
| Schema design mistakes that force a `schemaVersion: 2` shortly after release | Spend time in the schema spec before any UI is written. Round-trip tests for every field type before merging the builder. Forward-compat rule (renderers ignore unknown types) gives us a safety net. |
| Native drag-drop UX on Safari / mobile | Document as a known limitation in v1. Add a `dragHandlers` slot/prop later if needed. |
| Consumers expect `<FormLoader>` / `<FormList>` to "just work" out of the box | Provide a `<MemoryAdapter>` example in `playground/` and the README so the demo runs without any backend. |

## Migration Plan

This is a brand-new package — there is nothing to migrate **inside** the
package itself.

The downstream migration of DataGenCloud's `datagencloud-ui` from its
current in-tree Forms feature to this published module is a separate
change, not in scope here. When that happens, the path will be:

1. Install `nuxt-form-management` in `datagencloud-ui`.
2. Implement a `FormStorageAdapter` that wraps `useMainApi('Form')` and
   `useMainApi('FormSubmission')`.
3. Implement a small `legacyOptions` adapter that maps the
   colon-separated `option` string ↔ JSON schema (using the module's
   `parseLegacy` / `serializeLegacy` helpers).
4. Replace `pages/forms/form-builder.vue`, `form-renderer.vue`,
   `parameters.vue` with thin wrappers around `<FormBuilder>` /
   `<FormRenderer>` that pass the adapter and complex/plant filter slots.
5. Delete `components/Features/Forms/*`.

## Open Questions

1. **`<FormList>` / `<FormLoader>` — in-scope for v1, or v1.1?**
   Recommendation: ship them in v1 as optional components that require
   an adapter. Without them the package feels incomplete next to the
   DataGenCloud reference.

2. **Multi-page / step forms — v1 or future?**
   Recommendation: future. Adding it later is non-breaking
   (a new `pageBreak` field type or a `pages: []` schema field).

3. **Conditional field visibility (`showIf` rules) — v1 or future?**
   Recommendation: future. Same reason — add a `visibility` prop on
   field type later.

4. **TypeScript-strict for consumers — do we ship branded types
   (e.g. `FormId & { __brand }`) or plain `string`?**
   Recommendation: plain `string`. Keeps the public surface simple;
   matches sibling packages.

5. **Should `useFormSchema()` expose helpers for the
   `crypto.randomUUID()` generation, or does the consumer always
   provide IDs?**
   Recommendation: expose a `generateId()` helper that uses
   `crypto.randomUUID()` with a fallback for older browsers. Components
   call it internally so consumers don't need to.
