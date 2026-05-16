# Project Context

## Purpose

`nuxt-form-management` is a Nuxt 3/4 module for designing, previewing,
and rendering custom forms, built on **Vuetify 3**.

It is part of a small family of self-contained Nuxt UI modules
maintained by the same author and intended to work together:

- `nuxt-toast-notification` — toast/snackbar notifications
- `nuxt-confirm-dialog` — confirmation dialogs
- `nuxt-input-dialog` — input/prompt dialogs
- **`nuxt-form-management` (this project)** — drag-and-drop form
  builder + form renderer

Unlike the sibling packages (which are zero-dependency), this module
**requires Vuetify 3.x and MDI font** as peer dependencies. The
trade-off is bought us pixel-perfect parity with the DataGenCloud
Forms feature it was extracted from, plus access to all of Vuetify's
hand-tuned micro-interactions, dialog transitions, data-table
behavior, and accessible focus management.

The module is **storage-agnostic**: consumers provide a small "storage
adapter" (or simple callback handlers) to persist form schemas and
submissions wherever they want — REST API, IndexedDB, Pinia store,
local JSON file, etc. The module never makes a network call on its own.

## Tech Stack

### Runtime

- **Nuxt 3 / Nuxt 4** (`^3.13.0 || ^4.0.0`)
- **Vue 3** Composition API with `<script setup>`
- **Vuetify 3** (`^3.6.0`) — required peer dependency
- **MDI Font** (`@mdi/font ^7.4.0`) — required peer dependency, default
  icon set
- **TypeScript** for the module entry, types, and composables
- **Vue SFCs** for runtime components (no JSX)

### Build & Tooling

- `@nuxt/module-builder` — produces `dist/module.mjs` + `dist/types.d.mts`
- `@nuxt/kit` (`defineNuxtModule`, `addComponent`, `addImports`, `addPlugin`,
  `createResolver`)
- `@nuxt/eslint-config` for linting
- `vitest` + `@vue/test-utils` + `happy-dom` + a shared `createVuetify()`
  test setup for unit tests
- A `playground/` Nuxt app for interactive development (`npm run dev`)
  with `vite-plugin-vuetify`

### Runtime Dependencies

- **`@nuxt/kit`** — build-time dependency required by the module entry.

Required peer dependencies (consumer installs):

- **`vue ^3.4.0`**
- **`vuetify ^3.6.0`** — the UI primitive layer
- **`@mdi/font ^7.4.0`** — the default icon set; consumers using
  `mdi-svg` or a custom Vuetify icon set can opt out via the
  `iconSet` prop on `<FormBuilder>`

Optional peer dependencies (sibling packages — module integrates
when installed but does not require them):

- `nuxt-toast-notification` (recommended)
- `nuxt-confirm-dialog` (recommended)
- `nuxt-input-dialog` (optional)

If a sibling is not installed, the module falls back to no-op
handlers that the consumer can override with their own toast /
confirm functions via `useFormManagement()`.

### In-house implementations (no third-party deps)

These are built on Vuetify primitives plus small inline utilities,
rather than pulling in dedicated packages:

- **Drag-and-drop** — native HTML5 DnD API (matches DataGenCloud).
- **Date picker** — `<FormDatePicker>` ships with the module,
  supports both Jalali and Gregorian calendars, no third-party picker
  required. Calendar math lives in
  `src/runtime/utils/jalali.ts` (~40 LOC, MIT-licensed reference
  implementation of the Birashk algorithm).
- **Loading indicator** — `<FormProgress>` ships with the module,
  built on `v-progress-circular` with a custom gradient + glow
  animation. No Lottie / animation library.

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
  - `utils/` — pure utility modules (e.g. `jalali.ts`)
  - `assets/fonts/` — Shabnam fonts (opt-in via
    `import 'nuxt-form-management/fonts/shabnam.css'`)
  - `plugins/form-management.client.ts` — applies default theme to
    Vuetify
- All visible names support a `prefix` module option so consumers can
  avoid collisions (default prefix `Form` → `<FormBuilder>`,
  `<FormRenderer>`, `<FormPreview>`, `<FormDatePicker>`,
  `<FormProgress>`).

**Vuetify integration**:

- The module assumes the host app has already called `app.use(vuetify)`
  exactly once. The module does **not** install Vuetify itself —
  double-installation breaks theming.
- Components read the active theme via Vuetify's `useTheme()` rather
  than from our own state.
- The `theme` module option sets the *default* Vuetify theme name
  applied at plugin execute time (via `useTheme().global.name.value`).

**Storage adapter pattern**:

- The module does not perform I/O. It exposes a `FormStorageAdapter`
  interface; consumers implement it however they like.
- Components emit events (`@save`, `@delete`, `@submit`, etc.) as the
  primary API. The adapter / composable layer is a convenience built
  on top, not a requirement.

**Schema-first design**:

- The form schema is the public contract. It is plain JSON, versioned
  with a `schemaVersion` field, and serializable to/from a single
  string for storage in any backend (REST, ES, SQL TEXT column, file).
- UI components consume and produce schemas — they never reach into
  the consumer's storage.

### Testing Strategy

- `vitest run` for unit tests; tests live in `test/`
- Schema serialization MUST have round-trip tests
  (`parse(serialize(s)) === s`) for every supported field type
- Component tests use a shared `test/_setup.ts` that registers a
  Vuetify plugin globally via `createVuetify()` + `config.global.plugins`
- The `playground/` app is the primary integration harness; manual
  smoke test before publishing

### Git Workflow

- `main` is the published branch
- Feature branches use `feat/<short-description>` or `fix/<short-description>`
- Commit style follows sibling packages — concise present-tense subject,
  optional body
- Releases are cut via `npm run release` (lint → test → prepack → publish);
  tag commit on `main` after publish

## Domain Context

### What the package does

A consumer installs the module (plus `vuetify` and `@mdi/font`) and
can:

1. Render `<FormBuilder>` to let an end user **design** a form by
   dragging field types (text, number, select, checkbox, textarea,
   date) into a canvas, arranging them in rows of 1–3 columns, and
   editing per-field properties.
2. Persist the resulting **form schema** (plain JSON) anywhere they
   like via the `@save` event or the storage adapter.
3. Render `<FormRenderer>` against a saved schema to let end users
   **fill out** the form. The component emits a `@submit` event with
   a plain JSON object of `{ fieldName: value }`.
4. Render `<FormPreview>` for a **read-only** rendering of a schema +
   submission (used for review / printing / displaying past data).
5. Use `<FormDatePicker>` standalone — it's a self-contained Jalali +
   Gregorian date picker built on Vuetify, usable anywhere in their
   app.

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
            "calendar": "gregorian",       // for date — 'gregorian' | 'jalali'
            "dateMode": "single",          // for date — 'single' | 'range' | 'multi'
            "dateType": "date"             // for date — 'date' | 'datetime' | 'time'
          }
        }
      ]
    }
  ]
}
```

The exact schema is owned by `specs/form-schema/spec.md` and is
authoritative.

## Important Constraints

- **Vuetify is required.** Consumers without Vuetify should use a
  different package or fork v0.1.0 (the last zero-dep release).
- **No network calls.** All persistence is the consumer's responsibility.
- **No global state.** Each `<FormBuilder>` / `<FormRenderer>` instance
  is self-contained; multiple instances on the same page must work.
- **Schema is forward-compatible.** Adding a new field type or property
  must not break renderers built against an older `schemaVersion`.
  Renderers ignore unknown field types and emit a warning.
- **Canonical date value is Gregorian ISO-8601.** Regardless of which
  calendar the user picks dates in, the `modelValue` and the
  persisted schema use Gregorian. The Jalali calendar is a view, not
  a storage format.

## External Dependencies

### Required (peer)

- `vue` ^3.4.0
- `vuetify` ^3.6.0
- `@mdi/font` ^7.4.0

### Recommended (peer, optional)

- `nuxt-toast-notification` — for inline feedback after save/load/submit.
  If absent, a `notify` callback can be passed via
  `useFormManagement().registerNotify`.
- `nuxt-confirm-dialog` — for delete confirmation in the form list UI.
  If absent, the consumer wires their own confirm flow.

### Build-time (dev)

- `@nuxt/kit` — Nuxt module helpers
- `@nuxt/module-builder` — package build pipeline
- `@nuxt/schema` — type augmentation for `runtimeConfig`
- `vitest`, `@vue/test-utils`, `happy-dom`, `eslint`, `vue-tsc`,
  `typescript`, `@vitejs/plugin-vue`, `vite-plugin-vuetify`, `sass`
  — dev only
