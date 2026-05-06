# Changelog

## 0.1.0 — Initial release

First public scaffold of `nuxt-form-management`.

### Added

- **Form schema (`form-schema` capability).** Versioned plain-JSON
  schema with row × column × field layout, six built-in field types
  (`text`, `number`, `select`, `checkbox`, `textarea`, `date`), strict
  validation, JSON (de)serialization, and an opt-in legacy
  colon-string parser/serializer (`nuxt-form-management/legacy`).
- **`<FormBuilder>` (`form-builder` capability).** Drag-and-drop
  designer with field palette, 12-column canvas, drop zones above /
  below rows + left / right of fields (rows < 3 cols), field cards
  with drag handle / delete / type chip, property panel with
  per-type extras, auto-camelCase name from label, preview overlay
  via Teleport, and a save event that runs `validateSchema` first.
- **`<FormRenderer>` and `<FormPreview>` (`form-renderer` capability).**
  Interactive and read-only renderers sharing one internal field
  component. Required-field validation on submit, scroll-to-first-error,
  type-coerced submissions, `date-field` slot for custom pickers,
  forward-compat handling of unknown field types.
- **`<FormList>` and `<FormLoader>`.** Optional list / pick views over
  a registered `FormStorageAdapter`. Render a no-adapter empty state
  when nothing is wired.
- **`useFormSchema()`.** Pure factories, validators, serializers.
- **`useFormManagement()`.** Theme controls, storage-adapter registry,
  notify / confirm handlers.
- **Theme.** `--form-*` CSS variables, dark + light palettes,
  `data-form-theme` attribute. Default cyan-on-radial-gradient look
  matching the sibling packages.
- **Bundled Shabnam (Persian) font** with `unicode-range` so it only
  downloads on documents that contain Arabic / Persian script.
- **Sibling-package integration.** `runtimeConfig.public.formManagement.integrations`
  exposes `toast` / `confirmDialog` flags so consumers know whether
  `nuxt-toast-notification` / `nuxt-confirm-dialog` are installed;
  `registerNotify` / `registerConfirm` let them wire those siblings in
  one line.
- **Playground.** Builder / Renderer / List demo pages with a
  localStorage-backed adapter.
- **77 unit tests** covering schema round-trips, validation, every
  component's documented behavior, and the integration helpers.
- **Lint clean** (ESLint + flat config from `@nuxt/eslint-config`).

### Not yet

- Published to npm. Install via `github:osameh15/Form-Management` for
  now.
- Conditional field visibility (`showIf` rules).
- Multi-page / step forms.
- Touch / mobile drag-and-drop polish.
- DataGenCloud migration (separate change).
