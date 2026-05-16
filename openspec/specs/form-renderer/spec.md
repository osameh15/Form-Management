# form-renderer Specification

## Purpose
TBD - created by archiving change add-form-management-module. Update Purpose after archive.
## Requirements
### Requirement: FormRenderer Component

The package SHALL provide an interactive `<FormRenderer>` Vue component
(prefix-configurable) that renders a `FormSchema` as a fillable form
and emits the resulting submission as a plain JSON object. The component
MUST NOT make any network call on its own.

#### Scenario: Renders all field types

- **GIVEN** a schema containing one field of each type (`text`,
  `number`, `select`, `checkbox`, `textarea`, `date`)
- **WHEN** `<FormRenderer :schema="schema">` is mounted
- **THEN** the DOM MUST contain one input/control per field with the
  correct label and required marker
- **AND** the layout MUST follow the schema's row × column structure

#### Scenario: Submit emits a typed submission object

- **GIVEN** a schema with a `number` field `qty` and a `checkbox` field
  `urgent`
- **WHEN** the user enters `"42"` into `qty`, checks `urgent`, and
  clicks Submit
- **THEN** a single `@submit` event MUST fire with payload
  `{ qty: 42, urgent: true }` (number coerced from the input string,
  checkbox as boolean)

### Requirement: Required-Field Validation Before Submit

The renderer SHALL run `validateSubmission(schema, currentValues)` when
the user clicks Submit. If any required field is missing or empty, the
component MUST NOT emit `@submit`. Instead, it MUST mark the offending
fields with an error state, scroll the first error into view, and call
the configured `notify` integration with a warning summarizing the
missing fields (up to 3 names, plus an "and N more" suffix).

#### Scenario: Submit blocked on missing required field

- **GIVEN** a schema with a required text field `operator` and an
  optional text field `notes`
- **WHEN** the user submits without entering `operator`
- **THEN** no `@submit` event MUST fire
- **AND** the `operator` field MUST be marked with an error state in
  the DOM
- **AND** `notify('warning', 'Validation Error', "Please fill all
  required fields: operator")` MUST be called

#### Scenario: Submit succeeds when all required fields present

- **GIVEN** the same schema as above and `operator: "Alice"`
- **WHEN** the user clicks Submit
- **THEN** a single `@submit` event MUST fire with payload containing
  `operator: "Alice"`

### Requirement: Initial Submission and Update Events

The renderer SHALL accept an `:initialSubmission` prop. On mount, the
component MUST populate inputs from the initial submission, applying
type coercion per field type (e.g., `1`/`"1"`/`true` all become `true`
for a `checkbox` field). The component SHALL emit
`@update:submission` whenever the user edits any input, with the
current full submission as payload.

#### Scenario: Initial submission populates inputs

- **GIVEN** a schema with a `checkbox` field `urgent` and the prop
  `:initialSubmission="{ urgent: 1 }"`
- **WHEN** the component mounts
- **THEN** the `urgent` checkbox MUST be checked (boolean `true`)

#### Scenario: Live update event on every edit

- **GIVEN** a schema with a `text` field `operator`
- **WHEN** the user types `"A"` then `"l"` then `"ice"`
- **THEN** at least three `@update:submission` events MUST fire, the
  last with `{ operator: "Alice" }` as payload

### Requirement: FormPreview Component (Read-Only Renderer)

The package SHALL provide a `<FormPreview>` Vue component that renders
a `FormSchema` and a `submission` in **read-only** mode for review or
printing. All form controls MUST be `disabled` or `readonly`. The
component MUST NOT emit `@submit` or `@update:submission`. It SHALL be
the same component used by `<FormBuilder>`'s preview button.

#### Scenario: All inputs disabled

- **GIVEN** any schema and submission
- **WHEN** `<FormPreview :schema :submission>` is mounted
- **THEN** every input/select/textarea/checkbox in the rendered output
  MUST have `disabled` or `readonly` set
- **AND** no Submit button MUST be present

### Requirement: Date Field Slot for Custom Pickers

Both `<FormRenderer>` and `<FormPreview>` SHALL expose a named slot
`#date-field` for the `date` field type. The slot SHALL receive the
field, the current value, and an `update` callback as scoped props.
When the slot is **not** provided, the components SHALL render a
native `<input type="date">` (or `datetime-local` / `time` based on
`dateType`). When the slot **is** provided, the consumer's content
SHALL replace the native input.

#### Scenario: Default native date input

- **GIVEN** a schema containing a `date` field and no `#date-field`
  slot supplied
- **WHEN** the renderer mounts
- **THEN** the DOM MUST contain `<input type="date">` for that field

#### Scenario: Custom date picker via slot

- **GIVEN** a parent that provides
  `<template #date-field="{ field, modelValue, onUpdate:modelValue }">
   <MyJalaliPicker ... /></template>`
- **WHEN** the renderer mounts
- **THEN** the DOM MUST contain the consumer's `MyJalaliPicker`
  instead of `<input type="date">`

### Requirement: Unknown Field Types Are Skipped Safely

The renderer MUST tolerate schemas containing field `type` values that
the running version of the module does not understand (forward
compatibility). For each unknown type, the renderer SHALL emit one
`console.warn` with the field's `name` and the unknown `type`, and
SHALL NOT render any input for that field. The submission emitted on
`@submit` MUST omit unknown-type fields.

#### Scenario: Unknown type warned and skipped

- **GIVEN** a schema with a field `{ type: 'color', name: 'shade' }`
  rendered by a module that does not support `color`
- **WHEN** the renderer mounts
- **THEN** `console.warn` MUST be called once mentioning `'shade'` and
  `'color'`
- **AND** no input for `shade` MUST appear in the DOM
- **AND** the `@submit` payload MUST NOT contain a `shade` key

### Requirement: Storage-Agnostic — No Built-in Persistence

`<FormRenderer>` and `<FormPreview>` MUST NOT make any HTTP request,
read or write `localStorage` / `sessionStorage` / `IndexedDB`, or
otherwise persist state outside the component's reactive props. All
persistence is the consumer's responsibility, performed by listening
to `@submit` and `@update:submission`.

#### Scenario: No network calls during normal operation

- **GIVEN** a `<FormRenderer>` rendered with a schema and a user who
  fills it in and clicks Submit
- **WHEN** the test environment intercepts all `fetch` and
  `XMLHttpRequest` calls
- **THEN** the test MUST observe zero network requests originating from
  the component

### Requirement: FormStorageAdapter Interface (Optional Convenience)

The package SHALL export a `FormStorageAdapter` TypeScript interface
covering form CRUD and submission CRUD operations. A consumer MAY
implement this interface and register it via
`useFormManagement().registerAdapter(adapter)` to enable the optional
helper components `<FormList>` and `<FormLoader>`. Components that do
not require an adapter MUST work without one being registered.

#### Scenario: Helper component without adapter

- **GIVEN** a Nuxt app that has not registered any
  `FormStorageAdapter`
- **WHEN** `<FormList>` is mounted
- **THEN** it MUST render its empty-state slot (or a default empty
  message) without throwing

#### Scenario: Helper component with adapter

- **GIVEN** a registered in-memory adapter populated with two saved
  forms
- **WHEN** `<FormList>` is mounted
- **THEN** the component MUST display both forms' names in a list
- **AND** clicking the delete action MUST call the adapter's
  `deleteForm(formId)` exactly once

