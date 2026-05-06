# nuxt-form-management

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

A zero-dependency drag-and-drop **form builder** and **form renderer**
module for **Nuxt 3 and Nuxt 4** — no Vuetify, no MDI, no third-party CSS
framework, no drag-and-drop library. Companion to
[`nuxt-toast-notification`](https://github.com/osameh15/toast-notifications),
[`nuxt-confirm-dialog`](https://github.com/osameh15/confirm-dialogs),
and [`nuxt-input-dialog`](https://github.com/osameh15/input-dialogs).

- **Three components**: `<FormBuilder>`, `<FormRenderer>`, `<FormPreview>`
  (+ optional `<FormList>` and `<FormLoader>`)
- **Schema-first**: a versioned plain-JSON schema you can store anywhere
- **Storage-agnostic**: events return JSON; an optional
  `FormStorageAdapter` interface powers the list/loader helpers
- **Visually consistent** with the sibling packages — same radial-gradient
  + cyan-accent dark theme, same Shabnam (Persian) + Inter (Latin)
  typography, same `--form-*` CSS variable theming
- **No icon font, no UI framework**: ~20 inline SVG icons, native HTML
  inputs, native HTML5 drag-and-drop
- **TypeScript-first**: every public type is exported

## Status

`v0.1.0` — initial scaffold complete. Schema, builder, renderer, preview,
list, loader, integrations all functional. 77 unit tests passing. Not
yet published to npm — install via the GitHub repo.

---

## Installation

```bash
# pnpm / npm / yarn
npm install github:osameh15/Form-Management
# or with a tag once tagged:
# npm install github:osameh15/Form-Management#v0.1.0
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['nuxt-form-management'],
})
```

That's it — five components are auto-registered (`<FormBuilder>`,
`<FormPreview>`, `<FormRenderer>`, `<FormList>`, `<FormLoader>`) and two
composables are auto-imported (`useFormSchema()`, `useFormManagement()`).

## Quick start — designing a form

```vue
<script setup lang="ts">
import type { FormSchema } from 'nuxt-form-management'

const { createSchema } = useFormSchema()
const schema = ref<FormSchema>(createSchema({ formName: 'Daily inspection' }))

function onSave(s: FormSchema) {
  // s is plain JSON. Send it wherever you want — REST, GraphQL, IndexedDB...
  return $fetch('/api/forms', { method: 'POST', body: s })
}
</script>

<template>
  <FormBuilder v-model:schema="schema" @save="onSave" />
</template>
```

## Quick start — filling out a form

```vue
<script setup lang="ts">
import type { FormSchema, FormValues } from 'nuxt-form-management'

const { data: schema } = await useFetch<FormSchema>('/api/forms/abc')

function onSubmit(values: FormValues) {
  // values is `{ fieldName: typedValue }`. Numbers are numbers, checkboxes
  // are booleans, dates are ISO-style strings — coerced per field type.
  return $fetch('/api/submissions', { method: 'POST', body: { values } })
}
</script>

<template>
  <FormRenderer :schema="schema" @submit="onSubmit" />
</template>
```

## Read-only preview

```vue
<FormPreview :schema="schema" :submission="{ values: { operator: 'Alice' } }" />
```

---

## Module options

```ts
formManagement: {
  prefix: 'Form',          // <FormBuilder>, <FormRenderer>, ... — change to 'My' → <MyBuilder> etc.
  theme: 'dark',           // 'dark' | 'light'
  autoMount: true,         // mount the theme plugin on the client (no global UI is rendered)
  loadShabnamFont: true,   // bundled Persian font, unicode-range gated
  loadInterFont: true,     // Inter from Google Fonts via <link>
}
```

## Storage adapter

The module never makes network calls. Two ways to persist data:

### A — Listen to events

```vue
<FormBuilder
  v-model:schema="schema"
  @save="schema => api.saveForm(schema)"
  @preview="schema => track('preview-opened')"
/>

<FormRenderer
  :schema="schema"
  @submit="values => api.saveSubmission({ formId: schema.formId, values })"
  @validation-failure="errors => track('validation-failed')"
/>
```

### B — Register a `FormStorageAdapter`

This unlocks `<FormList>` and `<FormLoader>` and gives you a single
contract you implement once.

```ts
// plugins/form-management.client.ts
import type { FormStorageAdapter } from 'nuxt-form-management'

const adapter: FormStorageAdapter = {
  async listForms(filter)   { return $fetch('/api/forms',     { query: filter }) },
  async getForm(id)         { return $fetch(`/api/forms/${id}`) },
  async saveForm(schema)    { await $fetch('/api/forms', { method: 'POST', body: schema }) },
  async deleteForm(id)      { await $fetch(`/api/forms/${id}`, { method: 'DELETE' }) },

  async listSubmissions({ formId })  { return $fetch('/api/submissions', { query: { formId } }) },
  async getSubmission(id)            { return $fetch(`/api/submissions/${id}`) },
  async saveSubmission(submission)   { await $fetch('/api/submissions', { method: 'POST', body: submission }) },
  async deleteSubmission(id)         { await $fetch(`/api/submissions/${id}`, { method: 'DELETE' }) },
}

export default defineNuxtPlugin(() => {
  useFormManagement().registerAdapter(adapter)
})
```

After this, `<FormList>` and `<FormLoader>` work out of the box, plus
`useFormManagement()` exposes thin wrappers (`listForms`, `loadForm`,
`saveForm`, `deleteForm`, `listSubmissions`, `loadSubmission`,
`saveSubmission`, `deleteSubmission`) you can call from your own pages.

## Sibling-package integration

If you also use `nuxt-toast-notification` or `nuxt-confirm-dialog`, wire
them into the form components in the same plugin:

```ts
// plugins/form-management.client.ts
export default defineNuxtPlugin(() => {
  const fm = useFormManagement()
  fm.registerAdapter(adapter)

  const toast = useToast()                // from nuxt-toast-notification
  fm.registerNotify((level, title, msg) => toast[level](title, msg))

  const confirm = useConfirmDialog()      // from nuxt-confirm-dialog
  fm.registerConfirm(opts => confirm.show({
    type: opts.type === 'danger' ? 'error' : opts.type ?? 'info',
    title: opts.title,
    message: opts.message,
    buttons: [
      { label: opts.cancelLabel ?? 'Cancel', action: 'cancel', variant: 'outline' },
      { label: opts.confirmLabel ?? 'Confirm', action: 'confirm', variant: opts.type === 'danger' ? 'danger' : 'primary' },
    ],
  }).then(action => action === 'confirm'))
})
```

Without these, the components fall back to `console.warn` for notify and
always-`true` for confirm.

---

## Schema reference

```ts
interface FormSchema {
  schemaVersion: 1
  formId: string
  formName: string
  rows: Array<{
    id: string
    columns: Array<{
      id: string
      colSpan: number      // 1-12; sum of colSpans in a row MUST equal 12
      field: FormField
    }>                     // 1-3 columns per row
  }>
  metadata?: Record<string, unknown>
  createdAt?: string
  updatedAt?: string
}
```

### Field types

| `type` | Required props | Optional props |
|---|---|---|
| `text` | `id, name, label, required` | `placeholder` |
| `number` | same | `unit` (e.g. `"kg"`) |
| `select` | same + `options: string[]` | |
| `checkbox` | same | |
| `textarea` | same | |
| `date` | same + `dateMode, dateType` | `dateColumns`, `placeholder` |

`name` MUST match `/^[a-zA-Z_][a-zA-Z0-9_]*$/` and be unique within a
form. Renderers use `name` as the submission's key.

### Forward compatibility

A renderer running an older `schemaVersion` will:

- log one `console.warn` per unknown field type
- skip rendering the unknown field
- omit it from the `@submit` payload

So a `v2` schema field can be added without breaking `v1` consumers.

### Legacy format helpers

For backends that store field metadata as a single colon-separated
string (the format DataGenCloud uses):

```ts
import { parseLegacy, serializeLegacy } from 'nuxt-form-management/legacy'

const parsed = parseLegacy(
  'rowIndex:0, colIndex:0, colSpan:6, label:Operator, options:[A,B,C]',
  'select',
)
// → { position: { rowIndex: 0, colIndex: 0, colSpan: 6 },
//     label: 'Operator', options: ['A', 'B', 'C'], ... }

const text = serializeLegacy({
  field: mySelectField,
  position: { rowIndex: 0, colIndex: 0, colSpan: 6 },
})
```

The canonical schema is JSON. Use these only when interfacing with a
legacy column.

---

## Component reference

### `<FormBuilder>`

| Prop | Type | Description |
|---|---|---|
| `schema` | `FormSchema \| null` | v-model-able schema. |
| `isSaving` | `boolean` | Disables the Save button while in flight. |
| `saveLabel` | `string` | Override the Save button label. |
| `onValidationFailure` | `(title, message) => void` | Called on validation-fail save. Falls back to the registered `notify` handler. |

| Event | Payload | When |
|---|---|---|
| `update:schema` | `FormSchema` | Any internal change (v-model). |
| `save` | `FormSchema` | Save button clicked + schema is valid. |
| `preview` | `FormSchema` | Preview overlay opened. |

| Slot | Scope props | Description |
|---|---|---|
| `filters` | `{ schema, update }` | Inject custom metadata fields (e.g. complex/plant selectors) above the canvas. |

### `<FormRenderer>`

| Prop | Type | Description |
|---|---|---|
| `schema` | `FormSchema \| null` | The form to render. |
| `initialSubmission` | `FormSubmission \| FormValues \| null` | Pre-fills inputs (1/0 → boolean for checkboxes). |
| `readonly` | `boolean` | Lock all inputs and hide Submit. |
| `hideActions` | `boolean` | Hide bundled Submit; render your own via the `actions` slot. |
| `submitLabel` | `string` | Override the Submit button label. |
| `hideTitle` | `boolean` | Don't render `formName` as a heading. |
| `onValidationFailure` | `(title, message, errors) => void` | Falls back to `notify` if not provided. |

| Event | Payload | When |
|---|---|---|
| `update:submission` | `FormValues` | Any input edit. |
| `submit` | `FormValues` | Submit clicked + validation passed. |
| `validation-failure` | `SubmissionError[]` | Submit clicked + validation failed. |

| Slot | Scope props | Description |
|---|---|---|
| `actions` | `{ submit, reset, isSubmitting }` | Replace the bundled Submit button. |
| `date-field` | `{ field, modelValue, onUpdate, readonly, hasError }` | Replace the native date input with your own component. |
| `empty` | — | Shown when `schema` has no fields. |

### `<FormPreview>`

Read-only sibling of `<FormRenderer>`. Same `schema` + `submission`
props, no events, all inputs disabled / readonly. Same `date-field` and
`empty` slots.

### `<FormList>`

Renders a small data-table of forms returned by the registered adapter.
Emits `@edit @load @delete`. Shows the `no-adapter` slot if no adapter
is registered.

### `<FormLoader>`

A "pick one of my saved forms" widget. `filters` slot lets you inject
custom criteria (e.g. complex/plant) that are forwarded to
`adapter.listForms()`.

---

## Theme variables

All colors and surfaces use CSS variables under the `--form-*`
namespace, so you can override them in your own CSS:

```css
:root {
  --form-bg-gradient: linear-gradient(180deg, #0d0f11, #1a1d22);
  --form-accent: #00ffff;
  --form-success: #30e0a1;
  --form-danger: #dc143c;
  /* ... see src/runtime/assets/styles/form-theme.css for the full list */
}
```

Toggle `data-form-theme="light"` or `data-form-theme="dark"` on `<html>`
to switch the bundled palettes (or call
`useFormManagement().setTheme('light')`).

---

## Development

```bash
npm install
npm run dev:prepare        # build module stubs + prepare playground
npm run dev                # start the playground (Nuxt dev server)
npm run lint
npm run test
npm run test:coverage
npm run prepack            # build dist/
```

## License

MIT — see [LICENSE](./LICENSE).
