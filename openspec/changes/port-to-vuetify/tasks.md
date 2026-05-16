# Tasks

## 1. Pre-work — archive the previous change

- [x] 1.1 Move `openspec/changes/add-form-management-module/specs/form-schema/spec.md`
      → `openspec/specs/form-schema/spec.md`
- [x] 1.2 Move `openspec/changes/add-form-management-module/specs/form-builder/spec.md`
      → `openspec/specs/form-builder/spec.md`
- [x] 1.3 Move `openspec/changes/add-form-management-module/specs/form-renderer/spec.md`
      → `openspec/specs/form-renderer/spec.md`
- [x] 1.4 Convert each archived spec from DELTA form
      (`### ADDED Requirement: ...`) to authoritative form
      (`### Requirement: ...`) — strip DELTA verbs.
- [x] 1.5 Delete `openspec/changes/add-form-management-module/`.

## 2. Update package metadata

- [x] 2.1 `package.json` — bump `"version"` to `"0.2.0"`.
- [x] 2.2 Add `peerDependencies`:
      `"vue": "^3.5.0"`,
      `"vuetify": "^3.9.0"`,
      `"@mdi/font": "^7.4.0"`.
      (Floor raised from `vue ^3.4.0` / `vuetify ^3.6.0`: Vuetify
      ≤3.6.x's SSR theme `<style>` uses unhead's legacy `children`
      key, which Nuxt 4 / unhead v2 renders as a dead attribute →
      whole UI white. Vuetify 3.9.x uses `textContent` and renders.)
- [x] 2.3 (No `peerDependenciesMeta` needed — all peers are required.)
- [x] 2.4 Update `"keywords"` — remove `"zero-dependency"`, `"no-vuetify"`;
      add `"vuetify"`, `"mdi"`, `"jalali"`, `"persian-datepicker"`.
- [x] 2.5 Add devDependencies for the rewrite's test/dev environment:
      `vuetify@3.9.7`, `@mdi/font@7.4.47`, `vite-plugin-vuetify@2.1.3`
      (Nuxt 4-compatible line; 3.9 requires `vite-plugin-vuetify
      >=2.1.0`). DataGenCloud's `3.6.9` pin was abandoned because it
      white-screens on Nuxt 4 (unhead v2 SSR head incompatibility).
- [x] 2.6 Update `openspec/project.md`:
      - "Tech Stack → Runtime" — add Vuetify, MDI, optional Persian
        picker, optional Lottie.
      - "Excluded" — remove the Vuetify / MDI / drag-drop-library /
        date-picker exclusions. Keep Tailwind, PrimeVue, Quasar.
      - "Important Constraints" — replace "Zero runtime dependencies"
        with "Vuetify peer dependency required".
      - "External Dependencies" — promote Vuetify family from optional
        to required peers; keep sibling packages as optional peers.

## 3. Playground setup (so dev / tests have Vuetify)

- [x] 3.1 `playground/nuxt.config.ts` — add `vite-plugin-vuetify`,
      add `vuetify` to `build.transpile`.
- [x] 3.2 `playground/plugins/vuetify.client.ts` — `createVuetify`
      with `components`, `directives`, theme matching DataGenCloud's
      dark theme.
- [x] 3.3 `playground/assets/css/playground.css` — import
      `vuetify/styles` and `@mdi/font/css/materialdesignicons.css`.

## 4. Rewrite the module entry

- [x] 4.1 `src/module.ts` — remove `addComponent` calls for the icon
      SFCs (lines that register `IconBase`, `IconClose`, ... — ~22
      lines).
- [x] 4.2 Remove `loadShabnamFont` and `loadInterFont` option handling
      from `setup()`. Leave the option in the options interface
      deprecated-but-no-op so existing configs don't break the build;
      add a JSDoc `@deprecated` note.
- [x] 4.3 Remove the `addPlugin('plugin.client.ts')` call.
- [x] 4.4 Add `addPlugin(resolver.resolve('./runtime/plugins/form-management.client.ts'))`.
- [x] 4.5 Remove `nuxt.options.css.push(...form-theme.css...)`. Leave
      `form-fonts.css` in tree but unmounted — it's now opt-in via
      explicit consumer import.
- [x] 4.6 Update the module options doc-comments to reflect new
      defaults.

## 5. Delete the v0.1.0 visual layer

- [x] 5.1 Delete `src/runtime/components/icons/` (entire dir).
- [x] 5.2 Delete `src/runtime/components/icons/index.ts`.
- [x] 5.3 Delete `src/runtime/assets/styles/form-theme.css`.
- [x] 5.4 Delete `src/runtime/plugin.client.ts`.
- [x] 5.5 Search runtime for stale `<Icon...>` imports and remove them
      (will be replaced by `<v-icon>` in step 6).

## 6. Rewrite components on Vuetify

### 6a. The internal field renderer

- [x] 6.1 `src/runtime/components/FormFieldInputInternal.vue` —
      rewrite using `v-text-field` / `v-select` / `v-checkbox` /
      `v-textarea`. Preserve all current props
      (`field`, `modelValue`, `readonly`, `hasError`,
      `density?`).
- [x] 6.2 Wire the `density` prop forward from `FormRenderer`.
- [x] 6.3 Number fields render `<v-text-field type="number" :suffix="field.unit">`.
- [x] 6.4 Date fields render the built-in `<FormDatePicker>` (see
      section 6h), forwarding `calendar`, `dateType`, `dateMode` from
      the schema field. A `#date-field` slot still wins if the
      consumer provides one.

### 6b. FormBuilder

- [x] 6.5 Rewrite `<template>` using `v-row` + `v-col` for the 3-pane
      layout (palette / canvas / property panel). DataGenCloud uses
      `cols="3" cols="6" cols="3"` — match it.
- [x] 6.6 Palette: `v-card` + `v-list` + `v-list-item` with
      `v-avatar` + `v-icon` (per `fieldType.icon` and `fieldType.color`).
- [x] 6.7 Canvas: `v-card` with the drop-zone scoped CSS ported
      verbatim from DataGenCloud `FormBuilder.vue:560–end` styles.
- [x] 6.8 Field cards: `v-card variant="outlined"` with hover-lift
      transform; `v-chip` for the type badge; `v-btn icon` with
      `mdi-drag` / `mdi-delete` icons.
- [x] 6.9 Property panel: `v-card` + `v-form` + `v-text-field` /
      `v-switch` / `v-btn-toggle` (for date mode / type / column
      layout — matches DataGenCloud `FormBuilder.vue:393–562`).
- [x] 6.10 Native HTML5 DnD logic — keep `onDragStart`, `onFieldDragStart`,
      `onCanvasDragEnter`, etc. **unchanged**. Only the rendered DOM
      changes.
- [x] 6.11 Save / Preview action buttons: `v-btn` with
      `prepend-icon="mdi-content-save"` / `mdi-eye`.

### 6c. FormPreview (dialog overlay)

- [x] 6.12 Rewrite `<template>` as `<v-dialog v-model="open"
      transition="dialog-bottom-transition" max-width="900">` wrapping
      `<v-card>` with `v-card-title` / `v-card-text` / `v-card-actions`.
- [x] 6.13 Inside `v-card-text`, render rows of `v-row` / `v-col`
      with `<FormFieldInputInternal readonly>` per column.
- [x] 6.14 Keep the `date-field` slot (for custom pickers in the
      preview context).
- [x] 6.15 Keep the `empty` slot.

### 6d. FormRenderer (interactive)

- [x] 6.16 Rewrite `<template>` as a `<v-form ref="formEl"
      @submit.prevent="onSubmit">` containing `v-row` / `v-col` /
      `<FormFieldInputInternal>`.
- [x] 6.17 Bundled Submit / Reset: `v-card-actions` with `v-btn`s.
- [x] 6.18 Keep `actions` slot (replaces the bundled buttons).
- [x] 6.19 Keep `date-field`, `empty` slots.
- [x] 6.20 Scroll-to-first-error: target the Vuetify-rendered
      `.v-input.v-input--error` rather than our old `.form-field--error`.

### 6e. FormList (v-data-table)

- [x] 6.21 Rewrite using `<v-data-table :headers :items :loading>`
      with sticky header.
- [x] 6.22 Row actions: `v-btn icon` for edit / load / delete
      (icons: `mdi-pencil`, `mdi-file-document-edit`, `mdi-delete`).
- [x] 6.23 Loading state: render `<v-skeleton-loader type="table-row@5">`
      via the `v-data-table`'s `#loading` slot while the adapter call
      is in flight.
- [x] 6.24 Refresh button with `mdi-refresh` + `spinning` class
      ported from `MyForms.vue` scoped styles.

### 6f. FormLoader (pick-one dialog)

- [x] 6.25 Rewrite as `<v-dialog>` + `<v-card>` with
      `<v-list><v-list-item>` items. Each item shows `v-icon` +
      `v-list-item-title` + `v-list-item-subtitle` matching
      DataGenCloud `FormLoader.vue:73–98`.
- [x] 6.26 `filters` slot above the list — preserve current scope props.
- [x] 6.27 Loading state uses `<FormProgress>` centered in the
      dialog body; empty state uses `v-icon mdi-folder-open-outline`
      + heading + helper text (matches DataGenCloud's empty state).

### 6g. FormProgress (new — custom modern loader)

- [x] 6.28 Create `src/runtime/components/FormProgress.vue`. Wraps
      `v-progress-circular` with an inline SVG `<linearGradient>`
      stroke (Vuetify `primary` → `secondary` or accent), `:width="4"`,
      `:size="56"` by default.
- [x] 6.29 Add a scoped `@keyframes form-progress-spin-glow` that
      animates a CSS `filter: drop-shadow(...)` pulse around the ring
      every 2s, plus a slow ring rotation independent of Vuetify's
      built-in indeterminate spin.
- [x] 6.30 Props: `size?` (number, default 56), `width?` (number,
      default 4), `color?` (Vuetify color name, default `'primary'`),
      `label?` (string shown under the ring).
- [x] 6.31 Register via `addComponent` so consumers can use
      `<FormProgress>` themselves if they want loader styling that
      matches the package.

### 6h. FormDatePicker (new — Jalali + Gregorian, custom-built)

- [x] 6.32 Create `src/runtime/utils/jalali.ts` — pure functions
      `gregorianToJalali`, `jalaliToGregorian`, `jalaliDaysInMonth`,
      `jalaliIsLeapYear`. ~40 LOC using the Birashk algorithm. Add
      attribution header.
- [x] 6.33 Create `test/utils-jalali.test.ts` — assert against a
      fixed table of ~30 known Gregorian↔Jalali date pairs spanning
      1900–2100, including leap-year edge cases.
- [x] 6.34 Create `src/runtime/components/FormDatePicker.vue` —
      trigger `<v-text-field readonly>` + `<v-menu>` + `<v-card>`
      panel with month header, calendar toggle (`v-btn-toggle`),
      weekday row, 6×7 day grid of `<v-btn>` cells, footer with
      Today / Done.
- [x] 6.35 Implement single-date selection. Selected cell uses
      `variant="elevated" color="primary"`.
- [x] 6.36 Implement range-date selection. Cells between start/end
      use `variant="tonal"`.
- [x] 6.37 Implement multi-date selection. Each click toggles the day
      in/out of the array.
- [x] 6.38 Implement calendar switching — toggling Gregorian↔Jalali
      preserves the same wall-clock date(s), just renders in the
      other calendar.
- [x] 6.39 Persist `modelValue` as **Gregorian ISO-8601** regardless
      of active calendar view. Trigger field display uses the active
      calendar.
- [x] 6.40 Props: `modelValue`, `calendar` (default `'gregorian'`),
      `dateType`, `dateMode`, `label`, `placeholder`, `readonly`,
      `required`, `error`, `errorMessages`, `density`. Emits
      `update:modelValue` only.
- [x] 6.41 Register via `addComponent` so consumers can also use
      `<FormDatePicker>` standalone.
- [x] 6.42 Add to `src/runtime/types.ts` — `FormDatePickerProps`,
      `FormDatePickerEmits` exported types.
- [x] 6.43 Add `test/FormDatePicker.test.ts` — smoke tests covering
      single-mode selection, calendar switching preserves underlying
      date, range selection emits `[start, end]`, multi selection
      toggles entries.

## 7. Optional-peer client plugin

- [x] 7.1 Create `src/runtime/plugins/form-management.client.ts`.
- [x] 7.2 Try-import `@alireza-ab/vue3-persian-datepicker` → stash
      the component constructor in a module-scoped ref (or `null` on
      failure).
- [x] 7.3 Export a small helper `useOptionalPeers()` from this plugin
      so components read the resolved ref.
- [x] 7.4 Apply the `defaultTheme` from `runtimeConfig.public.formManagement`
      to Vuetify (`useTheme().global.name.value = ...`) at plugin
      execute time.

## 8. Rewrite tests

- [x] 8.1 Create `test/_setup.ts` with `createVuetify` + global mount
      config.
- [x] 8.2 `test/FormPreview.test.ts` — retarget selectors to
      `.v-text-field`, `.v-select`, etc.
- [x] 8.3 `test/FormRenderer.test.ts` — same; also update the
      submit-button selector to `.v-btn[type=submit]`.
- [x] 8.4 `test/FormBuilder.test.ts` — DnD logic tests unchanged (they
      simulate dataTransfer events); Vuetify-only changes are the
      assertions on the rendered field-card / palette-item.
- [x] 8.5 `test/FormList.test.ts` — retarget to `.v-data-table`,
      `.v-data-table__td`.
- [x] 8.6 `test/useFormManagement.test.ts` — unchanged
      (it's a composable test, no DOM).
- [x] 8.7 `test/integrations.test.ts` — unchanged.
- [x] 8.8 All schema tests (`test/schema-*.test.ts`) — **unchanged**.
- [x] 8.9 Run `npm test` — target ~77 passing tests; document any
      reductions.

## 9. Update docs

- [x] 9.1 Rewrite `README.md`:
      - Remove "zero-dependency, no Vuetify required" framing.
      - Add a "Requirements" section listing Vuetify + MDI as required,
        Persian picker / Lottie as optional.
      - Update Installation: `npm install nuxt-form-management vuetify @mdi/font`.
      - Update the `nuxt.config.ts` snippet to show `vite-plugin-vuetify`
        + `vuetify/styles` import.
      - Update Module Options: remove `loadShabnamFont`,
        `loadInterFont`, repurpose `theme` to control Vuetify's named
        theme.
      - Update Theme Variables section: switch from `--form-*` to
        Vuetify's `useTheme()` + a small table of the
        custom CSS variables we still expose for the drop-zone /
        hover-card styling.
- [x] 9.2 Rewrite `docs/architecture.md`:
      - "Goals → Visual fidelity" — flip from "without depending on
        Vuetify or MDI" to "using Vuetify 3.x to match DataGenCloud".
      - Update the file-tree diagram (no more `icons/`, no more
        `form-theme.css`).
      - Drop the "Why no library for drag-and-drop" section
        (DnD didn't change). Keep the section but update the rationale:
        we still use native HTML5 DnD because DataGenCloud does too.
      - Drop / update the "Why native `<input type="date">`" section.
- [x] 9.3 Add a `0.2.0` entry to `CHANGELOG.md` under "Breaking",
      "Changed", "Removed", with migration notes for v0.1.0 consumers.

## 10. Validate, build, release

- [x] 10.1 `npm run lint` — clean.
- [x] 10.2 `npm run test` — 77 (± documented delta) passing.
- [x] 10.3 Playground smoke-tested across `/`, `/builder`, `/list`,
      `/renderer` over multiple iterations (drag, drop zones, save
      flow, dialogs, loader, theme toggle).
- [x] 10.4 `npm run prepack` — produces `dist/module.mjs` +
      `dist/types.d.mts` without TS errors. Bundle size recorded in
      `CHANGELOG.md`.
- [x] 10.5 Committed as part of the **1.0.0** release (scope grew well
      beyond the original 0.2.0 port — see CHANGELOG 1.0.0).
- [x] 10.6 Tagged `v1.0.0` locally (supersedes the planned `v0.2.0`).
- [ ] 10.7 Push branch + tag to `origin/main`. **(Not done — push not
      requested; left to the maintainer.)**
- [ ] 10.8 `openspec archive port-to-vuetify` — attempted; aborted on a
      spec-delta header mismatch (`### Requirement: Visual style and UI
      primitives` not found in the base spec). Left for a follow-up
      spec-format reconciliation; the change record stays under
      `openspec/changes/port-to-vuetify/`.

## 11. Outstanding cleanup (carry-over from v0.1.0)

- [ ] 11.1 Force-update the remote `v0.1.0` tag to remove the
      `Co-Authored-By: Claude` trailer. **(Not done — destructive
      remote action, not requested.)**
