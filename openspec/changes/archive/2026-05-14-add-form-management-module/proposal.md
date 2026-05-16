# Change: Add nuxt-form-management module

## Why

The author already maintains a family of zero-dependency Nuxt UI modules
(`nuxt-toast-notification`, `nuxt-confirm-dialog`, `nuxt-input-dialog`).
The DataGenCloud product contains a custom Forms feature
(`datagencloud-ui/components/Features/Forms` + `pages/forms/*`,
~7,500 lines) that proves out the UX for designing forms via drag-and-drop
and rendering them for end-user data entry — but it is tightly coupled to
Vuetify, MDI, the host app's API client, the host app's auth/permissions,
and a hardcoded "complex/plant/asset" domain model. None of that is
reusable outside DataGenCloud.

This proposal extracts the **UX** of those screens into a new published
Nuxt module that:

- Looks the same (radial gradient + cyan accents, identical screens)
- Drops every host-specific dependency (Vuetify, MDI, `useMainApi`,
  `AuthGuard`, `COMPLEXES` constants, the colon-separated option string
  format, the Persian DatePicker dependency)
- Mirrors the architecture of the sibling packages so the four modules
  feel like one product family
- Lets any consumer plug in their own backend by emitting events with
  plain JSON, or implementing a small `FormStorageAdapter` interface

## What Changes

- **NEW package** `nuxt-form-management` published from
  `D:\Projects\MyGitHub\FormManagement`, scaffolded identically to
  `nuxt-confirm-dialog` (`src/module.ts` + `src/runtime/{components,composables,assets}`
  + `playground/` + `test/`).

- **NEW capability `form-schema`** — a versioned JSON form schema with
  rows × columns × fields, six built-in field types (`text`, `number`,
  `select`, `checkbox`, `textarea`, `date`), and a `useFormSchema()`
  composable that exposes a stable, round-trippable `serialize` /
  `parse` pair. Replaces the colon-separated option-string format used
  in the DataGenCloud version with a plain JSON object.

- **NEW capability `form-builder`** — `<FormBuilder>` component
  providing the field palette, drag-and-drop canvas with 1-, 2-, and
  3-column rows, drop zones between/left/right of fields, the field
  property editor, live preview button, and save/preview events.
  Keeps the visual language of the existing screens.

- **NEW capability `form-renderer`** — `<FormRenderer>` (interactive,
  with submission list management) and `<FormPreview>` (read-only).
  Both consume a `FormSchema` and emit submissions as plain
  `Record<string, unknown>`. Required-field validation built in; no
  network calls.

- **Storage adapter (optional convenience layer).** The module exposes
  a `FormStorageAdapter` TypeScript interface and a `useFormManagement()`
  composable. Consumers can either (a) implement the adapter once and
  use the composable for `<FormLoader>` / `<FormList>` UIs, or (b)
  ignore the adapter entirely and wire `@save` / `@submit` / `@delete`
  events to whatever they like.

- **Optional integration with sibling packages.** When
  `nuxt-toast-notification` and `nuxt-confirm-dialog` are installed and
  registered in the consumer's `nuxt.config`, the form-management
  components automatically use them for feedback and delete-confirmation.
  Both are detected at runtime via the consumer's runtime config; if
  absent, a `notify` callback and `confirm` callback can be supplied
  via module options. **No hard dependency.**

- **Theme.** Default `cyan-dark` theme mirrors the look of the
  DataGenCloud screens (radial gradient `#334e68 → #191d23`,
  `#00FFFF` accents, `#30e0a1` success, `#dc143c` danger). All colors
  exposed as `--form-*` CSS variables and overridable. Optional
  bundled Shabnam font (Persian) and Inter font (Latin), matching
  sibling packages.

- **NOT included in this change** (deliberately out of scope):
  - The DataGenCloud-specific complex/plant/asset filter selectors —
    these become **optional `<slot>`s** in `<FormBuilder>` /
    `<FormLoader>` so the consumer injects their own filters.
  - Persian DatePicker — the `date` field type uses native
    `<input type="date">`. A `#date-field` slot is exposed so consumers
    can plug their own picker.
  - Permission gating (`AuthGuard`) — components emit events; the
    consumer wraps them in their own auth guard if needed.
  - Submission persistence backend — the consumer owns it.

## Impact

- **Affected specs:** introduces three new capabilities (`form-schema`,
  `form-builder`, `form-renderer`). No existing specs are modified.
- **Affected code:** brand-new package at `D:\Projects\MyGitHub\FormManagement`.
  No changes to existing packages.
- **Downstream:** once published, `datagencloud-ui` can install the
  module and replace
  `components/Features/Forms/*` + `pages/forms/{form-builder,form-renderer}.vue`
  with thin wrappers that supply its `useMainApi`-backed adapter and its
  complex/plant filter slots. That migration is **not** part of this
  proposal — it is a follow-up that happens after the module is published.
- **Bundle size budget:** the module's JS payload (excluding the optional
  Shabnam font) MUST stay under 50 KB minified + gzipped, comparable to
  `nuxt-confirm-dialog`.
