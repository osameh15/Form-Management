# Project Context

## Purpose

`nuxt-form-management` is a zero-dependency Nuxt 3/4 module for designing,
previewing, and rendering custom forms.

It is the next package in a small family of self-contained Nuxt UI modules
maintained by the same author and intended to work together:

- `nuxt-toast-notification` — toast/snackbar notifications
- `nuxt-confirm-dialog` — confirmation dialogs
- `nuxt-input-dialog` — input/prompt dialogs
- **`nuxt-form-management` (this project)** — drag-and-drop form builder + form renderer

Like its siblings, this module is **framework-agnostic at the UI layer**:
no Vuetify, no Material Icons font, no third-party CSS framework. It ships
its own minimal styling (radial gradient + cyan accents by default) and
inline SVG icons, with the same Shabnam (Persian) + Inter (Latin) typography
the sibling packages use.

The module is **storage-agnostic**: consumers provide a small "storage
adapter" (or simple callback handlers) to persist form schemas and
submissions wherever they want — REST API, IndexedDB, Pinia store,
local JSON file, etc. The module never makes a network call on its own.

## Tech Stack

### Runtime

- **Nuxt 3 / Nuxt 4** (`^3.13.0 || ^4.0.0`)
- **Vue 3** Composition API with `<script setup>`
- **TypeScript** for the module entry, types, and composables
- **Vue SFCs** for runtime components (no JSX)

### Build & Tooling

- `@nuxt/module-builder` — produces `dist/module.mjs` + `dist/types.d.mts`
- `@nuxt/kit` (`defineNuxtModule`, `addComponent`, `addImports`, `addPlugin`,
  `createResolver`)
- `@nuxt/eslint-config` for linting
- `vitest` + `@vue/test-utils` + `happy-dom` for unit tests
- A `playground/` Nuxt app for interactive development (`npm run dev`)

### Runtime Dependencies

- **`@nuxt/kit`** — only build-time dependency required by the module entry.

Sibling packages are **optional peer dependencies** (the module integrates
with them when they are installed but does not require them):

- `nuxt-toast-notification` (recommended)
- `nuxt-confirm-dialog` (recommended)
- `nuxt-input-dialog` (optional)

If a sibling is not installed, the module falls back to no-op handlers that
the consumer can override with their own toast / confirm functions via
module options.

### Excluded

- **Vuetify / Material UI / PrimeVue** — UI is hand-rolled with native
  HTML and scoped CSS using CSS custom properties.
- **MDI / Material Icons font** — icons are inline SVG, bundled with the
  components.
- **Tailwind / UnoCSS** — no utility CSS framework.
- **Heavy date pickers** — date fields use the native `<input type="date">`
  by default; a slot is provided so consumers can plug their own picker.
- **Drag-and-drop libraries** — uses the native HTML5 Drag and Drop API.

## Project Conventions

### Code Style

- Composition API with `<script setup>`; no Options API
- Component files in PascalCase (`FormBuilder.vue`, `FormRenderer.vue`)
- Composables in camelCase, file name matches export (`useFormSchema.ts`
  exports `useFormSchema`)
- TypeScript for all new logic; `.vue` files use `<script setup lang="ts">`
- Two-space indentation, single quotes, no semicolons (matches sibling packages)
- Public APIs (component props, emitted events, composable returns) MUST be
  fully typed and exported from `src/runtime/types.ts`

### Architecture Patterns

**Nuxt module conventions** (mirror `nuxt-toast-notification`,
`nuxt-confirm-dialog`):

- Single `defineNuxtModule` entry in `src/module.ts`
- Runtime code lives under `src/runtime/`
  - `components/` — Vue SFCs, registered with `addComponent` and a
    configurable name prefix
  - `composables/` — registered with `addImports`
  - `assets/styles/` — theme CSS injected into `nuxt.options.css`
  - `assets/fonts/` — Shabnam fonts (optional)
  - `plugin.client.ts` — auto-mounts container components when `autoMount: true`
- All visible names support a `prefix` module option so consumers can avoid
  collisions (default prefix `Form` → `<FormBuilder>`, `<FormRenderer>`,
  `<FormPreview>`).

**Storage adapter pattern**:

- The module does not perform I/O. It exposes a `FormStorageAdapter`
  interface; consumers implement it however they like.
- Components emit events (`@save`, `@delete`, `@submit`, etc.) as the
  primary API. The adapter / composable layer is a convenience built on
  top, not a requirement.

**Schema-first design**:

- The form schema is the public contract. It is plain JSON, versioned with
  a `schemaVersion` field, and serializable to/from a single string for
  storage in any backend (REST, ES, SQL TEXT column, file).
- UI components consume and produce schemas — they never reach into the
  consumer's storage.

### Testing Strategy

- `vitest run` for unit tests; tests live in `test/`
- Schema serialization MUST have round-trip tests
  (`parse(serialize(s)) === s`) for every supported field type
- Component smoke tests via `@vue/test-utils` covering each component's
  documented props and primary events
- The `playground/` app is the primary integration harness; manual smoke
  test before publishing

### Git Workflow

- `main` is the published branch
- Feature branches use `feat/<short-description>` or `fix/<short-description>`
- Commit style follows sibling packages — concise present-tense subject,
  optional body, optional `Co-Authored-By` footer
- Releases are cut via `npm run release` (lint → test → prepack → publish);
  tag commit on `main` after publish

## Domain Context

### What the package does

A consumer installs the module and can:

1. Render `<FormBuilder>` to let an end user **design** a form by dragging
   field types (text, number, select, checkbox, textarea, date) into a
   canvas, arranging them in rows of 1–3 columns, and editing per-field
   properties (label, name, placeholder, required, options, units).
2. Persist the resulting **form schema** (plain JSON) anywhere they like
   via the `@save` event or the storage adapter.
3. Render `<FormRenderer>` against a saved schema to let end users
   **fill out** the form. The component emits a `@submit` event with a
   plain JSON object of `{ fieldName: value }`.
4. Render `<FormPreview>` for a **read-only** rendering of a schema +
   submission (used for review / printing / displaying past data).

### Form schema (high level)

The schema is row-based:

```jsonc
{
  "schemaVersion": 1,
  "formId": "uuid",
  "formName": "Daily Inspection",
  "metadata": { /* arbitrary consumer-defined fields */ },
  "rows": [
    {
      "id": "row-...",
      "columns": [
        {
          "id": "col-...",
          "colSpan": 6,                    // 1-12, like a 12-col grid
          "field": {
            "id": "field-...",
            "type": "text",                // text|number|select|checkbox|textarea|date
            "name": "operatorName",
            "label": "Operator",
            "placeholder": "Full name",
            "required": true,
            "unit": "",                    // for number
            "options": [],                 // for select
            "dateMode": "single"           // for date
          }
        }
      ]
    }
  ]
}
```

The exact schema is owned by `specs/form-schema` and authoritative.

## Important Constraints

- **Zero runtime dependencies** beyond `@nuxt/kit` (build-time only). The
  module must not pull a UI framework, icon font, or drag-and-drop
  library into the consumer's bundle.
- **No network calls.** All persistence is the consumer's responsibility.
- **No global state.** Each `<FormBuilder>` / `<FormRenderer>` instance is
  self-contained; multiple instances on the same page must work.
- **Schema is forward-compatible.** Adding a new field type or property
  must not break renderers built against an older `schemaVersion`. Renderers
  ignore unknown field types and emit a warning.
- **Visual fidelity to the sibling packages.** Default theme uses the same
  CSS-variable approach as `nuxt-confirm-dialog` (`--form-*`), so all four
  packages can share a consistent look in a host app.

## External Dependencies

### Recommended (peer, optional)

- `nuxt-toast-notification` — for inline feedback after save/load/submit.
  If absent, a `notify` callback can be passed via module options.
- `nuxt-confirm-dialog` — for delete confirmation in the form list UI.
  If absent, the consumer wires their own confirm flow.

### Build-time

- `@nuxt/kit` — Nuxt module helpers
- `@nuxt/module-builder` — package build pipeline
- `@nuxt/schema` — type augmentation for `runtimeConfig`
- `vitest`, `@vue/test-utils`, `happy-dom`, `eslint`, `vue-tsc`,
  `typescript`, `@vitejs/plugin-vue` — dev only
