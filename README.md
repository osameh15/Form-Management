# nuxt-form-management

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

A zero-dependency drag-and-drop **form builder** and **form renderer**
module for **Nuxt 3 and Nuxt 4** — no Vuetify, no MDI, no third-party CSS
framework. Companion package to
[`nuxt-toast-notification`](https://github.com/osameh15/toast-notifications),
[`nuxt-confirm-dialog`](https://github.com/osameh15/confirm-dialogs),
and [`nuxt-input-dialog`](https://github.com/osameh15/input-dialogs).

> **Status: in development (v0.1.0).** This README is a skeleton — full
> documentation lands with section 9 of the implementation plan.

---

## What it gives you

- `<FormBuilder>` — drag-and-drop designer with a 12-column grid,
  field palette, drop zones, and a property panel
- `<FormRenderer>` — interactive renderer that fills a form and emits
  the submission as plain JSON
- `<FormPreview>` — read-only renderer for review / printing
- `<FormList>`, `<FormLoader>` — optional list / load helpers (need a
  storage adapter)
- `useFormSchema()` — schema factories, validation, JSON
  (de)serialization, legacy-format helpers
- `useFormManagement()` — theme + storage-adapter registry
- Auto-integrates with `nuxt-toast-notification` and
  `nuxt-confirm-dialog` when present, falls back to module-options
  callbacks otherwise — no hard peer dependencies

## Storage agnostic

The module never makes a network call. You either:

1. Listen to `@save`, `@submit`, `@delete` events on the components and
   persist the JSON wherever you want, **or**
2. Implement a small `FormStorageAdapter` interface and register it via
   `useFormManagement().registerAdapter(adapter)` to power the optional
   `<FormList>` / `<FormLoader>` helpers.

---

Full installation, options, schema reference, theme variables, and
adapter contract land with the v0.1.0 release.
