# Implementation Tasks

## 1. Package scaffolding

- [ ] 1.1 Copy the `nuxt-confirm-dialog` repo layout as the starting point
      (`package.json`, `tsconfig.json`, `vitest.config.ts`,
      `eslint.config.mjs`, `playground/`, `test/`, `src/`, `dist/` ignore,
      `LICENSE`, `README.md` skeleton, `docs/` skeleton, GitHub Actions
      `ci.yml` if present)
- [ ] 1.2 Update `package.json`: `name = "nuxt-form-management"`,
      `version = "0.1.0"`, repository URL =
      `git+https://github.com/osameh15/Form-Management.git`, homepage,
      bugs URL, keywords (`nuxt`, `nuxt-module`, `vue`, `form`,
      `form-builder`, `form-renderer`, `drag-and-drop`)
- [ ] 1.3 Set up `src/module.ts` skeleton mirroring
      `nuxt-confirm-dialog/src/module.ts` (same options shape: `prefix`,
      `theme`, `autoMount`, `loadShabnamFont`, `loadInterFont`)
- [ ] 1.4 Add `runtime/assets/styles/form-theme.css` (base CSS variables)
      and copy `confirm-dialog-fonts.css` → `form-fonts.css` from sibling
      package
- [ ] 1.5 Copy bundled Shabnam font woff2 files from
      `nuxt-confirm-dialog/src/runtime/assets/fonts/`
- [ ] 1.6 Verify `npm run dev:prepare && npm run lint` passes on the
      empty scaffold
- [ ] 1.7 Initialize the local repo against
      `https://github.com/osameh15/Form-Management` and push the empty
      scaffold as the first commit on `main`

## 2. Form schema (capability: form-schema)

- [ ] 2.1 Define `runtime/types.ts` with `FormSchema`, `FormRow`,
      `FormColumn`, `FormField`, `FieldType`, `FormSubmission`, plus
      per-type field interfaces (`TextField`, `NumberField`,
      `SelectField`, `CheckboxField`, `TextareaField`, `DateField`)
- [ ] 2.2 Implement `runtime/schema/defaults.ts` with `createField(type)`,
      `createRow()`, `createColumn(field)`, `createSchema(name)` factories
      that produce IDs via a `generateId()` helper
- [ ] 2.3 Implement `runtime/schema/validate.ts`:
      `validateSchema(s): ValidationResult` and
      `validateSubmission(schema, submission): ValidationResult`
- [ ] 2.4 Implement `runtime/schema/serialize.ts`: `serialize(schema)`
      and `parse(json)` (canonical JSON form, lossless)
- [ ] 2.5 Implement `runtime/schema/legacy.ts`: `serializeLegacy()` /
      `parseLegacy()` for the DataGenCloud colon-string format
      (helpers, not the canonical path)
- [ ] 2.6 Implement `runtime/composables/useFormSchema.ts` exposing the
      factories, validators, serializer, and `generateId`
- [ ] 2.7 Round-trip tests: for each field type, build a schema, JSON
      round-trip it, assert deep equality
- [ ] 2.8 Legacy-format tests: parse an example DataGenCloud option
      string and assert the equivalent JSON; serialize back and assert
      round-trip
- [ ] 2.9 Validation tests: required-field violations, missing names,
      duplicate names

## 3. Theme & icons

- [ ] 3.1 Author CSS-variable defaults in `form-theme.css` matching the
      DataGenCloud look: `--form-bg-gradient`, `--form-accent`
      (`#00FFFF`), `--form-success` (`#30e0a1`), `--form-danger`
      (`#DC143C`), `--form-border-rgba`, `--form-text`,
      `--form-text-muted`, etc.
- [ ] 3.2 Implement `data-form-theme="dark"` and `data-form-theme="light"`
      blocks
- [ ] 3.3 Author six inline-SVG icon components in
      `runtime/components/icons/`: `IconDragHandle`, `IconClose`,
      `IconSave`, `IconPlus`, `IconTrash`, `IconEye`, `IconCalendar`,
      `IconRefresh`, `IconChevronLeft`, `IconChevronRight`
- [ ] 3.4 Visual smoke test in `playground/`: render every icon; toggle
      theme via the `data-form-theme` attribute

## 4. Form preview / renderer (capability: form-renderer)

Build the read-only / fillable rendering first — it's smaller and used
by the builder's preview button.

- [ ] 4.1 `runtime/components/FormPreview.vue` — read-only renderer
      (equivalent to `FormPreviewInline.vue`), takes
      `:schema, :submission` props, no events. Native inputs all
      `disabled` / `readonly`. `<slot name="date-field">` for date
      override.
- [ ] 4.2 `runtime/components/FormRenderer.vue` — interactive renderer,
      takes `:schema, :initialSubmission`, emits `@update:submission`,
      `@submit`. Required-field validation on submit. Same date-field
      slot.
- [ ] 4.3 Built-in inputs: `<FormFieldText>`, `<FormFieldNumber>`,
      `<FormFieldSelect>`, `<FormFieldCheckbox>`, `<FormFieldTextarea>`,
      `<FormFieldDate>`. Each is a small wrapper around the native HTML
      input with theme classes. Internal — not registered globally.
- [ ] 4.4 Compose 1–3 column rows using CSS grid (`grid-template-columns:
      repeat(12, 1fr)`); `colSpan` maps to `grid-column: span N`.
- [ ] 4.5 Required-field marker (`*`) and validation error display
      (per-field error from `validateSubmission`)
- [ ] 4.6 Component tests: render every field type, fill in values,
      assert `@submit` payload matches `Record<string, unknown>` with
      correct types (number coerced, checkbox boolean, select string,
      date `YYYY-MM-DD`)
- [ ] 4.7 Empty-state, missing-schema, unknown-field-type behavior
      (renderer must warn-but-not-throw on unknown types)

## 5. Form builder (capability: form-builder)

- [ ] 5.1 `runtime/components/FormBuilder.vue` — the big one. Three-pane
      layout: left palette, center canvas, right property panel.
      Internal state managed locally; emits `@update:schema` (v-model
      compatible) and `@save`.
- [ ] 5.2 Field palette with six draggable items (one per field type),
      using inline icons + theme colors per type
- [ ] 5.3 Canvas:
       - empty state ("Drop Fields Here" with drag-variant icon)
       - row-based rendering with drop zones above each row, between
         rows, and left/right of each field (only when row has < 3 cols)
       - native HTML5 drag-and-drop handlers; refactor the DataGenCloud
         logic but keep its row × column model
- [ ] 5.4 Field card: drag handle, type chip, delete button, field
      preview using the same per-type widgets as the renderer (in
      disabled state). Click-to-select highlights the card and opens
      property panel.
- [ ] 5.5 Property panel: label, name (auto-camelCase from label),
      placeholder, required toggle, plus per-type extras (options
      textarea for select, unit for number, dateMode for date)
- [ ] 5.6 "Preview" button opens `<FormPreview>` in a modal-style
      overlay (use the sibling `nuxt-input-dialog`'s container pattern,
      but local — no global modal manager)
- [ ] 5.7 "Save" button emits `@save` with the full schema (does **not**
      persist — consumer's job)
- [ ] 5.8 Component tests: drag-from-palette adds a field; drag-between-
      rows reorders; delete removes; property edits are reflected;
      `@save` emits the expected schema
- [ ] 5.9 Keyboard accessibility pass: Tab order through palette →
      canvas → property panel; Enter / Space activates; Esc deselects

## 6. Form management composable & list components

- [ ] 6.1 `FormStorageAdapter` interface in `runtime/types.ts`
- [ ] 6.2 `runtime/composables/useFormManagement.ts`:
      `registerAdapter()`, `getAdapter()`, plus thin wrappers
      `listForms()`, `loadForm()`, `saveForm()`, `deleteForm()`,
      `listSubmissions()`, etc., that throw a clear error if no adapter
      is registered
- [ ] 6.3 `runtime/components/FormList.vue` (replaces `MyForms.vue`) —
      data table of `formName / type / fieldsCount / createdAt /
      actions`, emits `@edit @load @delete`. Uses adapter when present;
      shows `<slot name="empty">` otherwise.
- [ ] 6.4 `runtime/components/FormLoader.vue` — modal-style chooser with
      filter slots (replaces hardcoded complex/plant selectors with a
      `<slot name="filters" :filters :update>` slot). Emits `@load-form`.
- [ ] 6.5 Tests for the composable: registered adapter is used,
      unregistered throws, listForms passes filter through

## 7. Optional sibling-package integration

- [ ] 7.1 In `module.ts`, after `setup()` runs, inspect
      `nuxt.options.runtimeConfig.public` for `toast` and `confirmDialog`
      keys; expose detection result as `runtimeConfig.public.formManagement.integrations`
- [ ] 7.2 `runtime/composables/internal/useNotify.ts`: returns either
      `useToast()` from the sibling package, the `notify` callback from
      module options, or a `console.info` no-op
- [ ] 7.3 `runtime/composables/internal/useConfirm.ts`: same pattern for
      `useConfirmDialog()` / module-options callback / always-true fallback
- [ ] 7.4 Document the auto-detection in the README; tests with mocked
      `runtimeConfig`

## 8. Playground

- [ ] 8.1 `playground/pages/index.vue` — three demo cards linking to
      builder, renderer, list (matches `pages/forms/index.vue` look)
- [ ] 8.2 `playground/pages/builder.vue` — full `<FormBuilder>` demo
      with localStorage-backed adapter
- [ ] 8.3 `playground/pages/renderer.vue` — load a saved schema, fill
      it, save submissions to localStorage
- [ ] 8.4 `playground/pages/list.vue` — list saved forms via the
      localStorage adapter
- [ ] 8.5 `playground/utils/memoryAdapter.ts` — in-memory +
      localStorage `FormStorageAdapter` implementation; reusable in
      docs
- [ ] 8.6 `playground/nuxt.config.ts` registers
      `nuxt-toast-notification` and `nuxt-confirm-dialog` (from local
      file paths via npm-link or relative `file:` deps) to demo the
      auto-integration

## 9. Documentation

- [ ] 9.1 `README.md` — installation, quick start (three components,
      one composable), module options table, theme variables table,
      adapter contract, sibling-package integration, slot reference,
      types reference. Match the style of `nuxt-confirm-dialog/README.md`.
- [ ] 9.2 `docs/architecture.md` — schema design, drag-drop strategy,
      decision log (link back to this `design.md`)
- [ ] 9.3 Screenshots / GIFs of builder, renderer, preview into
      `docs/images/`
- [ ] 9.4 CHANGELOG entry for `0.1.0`

## 10. Release prep

- [ ] 10.1 `npm run lint` — zero warnings
- [ ] 10.2 `npm run test` — all green, schema round-trip tests cover
      every field type
- [ ] 10.3 `npm run prepack` — verify `dist/module.mjs` and
      `dist/types.d.mts` build cleanly
- [ ] 10.4 Manual smoke test in `playground/` against Chromium and
      Firefox
- [ ] 10.5 Bundle-size check: `dist/module.mjs` minified+gzipped < 50 KB
      (excluding fonts)
- [ ] 10.6 Tag `v0.1.0`; do **not** publish to npm yet — wait for
      consumer (DataGenCloud) integration test to confirm the public
      API holds up
