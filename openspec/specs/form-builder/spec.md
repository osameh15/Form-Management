# form-builder Specification

## Purpose
TBD - created by archiving change add-form-management-module. Update Purpose after archive.
## Requirements
### Requirement: FormBuilder Component

The package SHALL provide a `<FormBuilder>` Vue component (registered
under the configurable prefix, default `<FormBuilder>`). The component
takes a `FormSchema` via `v-model:schema` and emits its primary actions
through Vue events. The component MUST NOT make any network call on
its own.

#### Scenario: Component is registered globally

- **GIVEN** a Nuxt app that has `nuxt-form-management` in `modules`
- **WHEN** the app uses `<FormBuilder>` in a template
- **THEN** the component MUST resolve without an explicit import

#### Scenario: Two-way binding via v-model:schema

- **GIVEN** `<FormBuilder v-model:schema="mySchema">`
- **WHEN** the user makes any edit (add field, reorder, edit
  properties)
- **THEN** the parent's `mySchema` reactive value MUST receive the
  updated schema

### Requirement: Field Palette

The builder SHALL render a left-side palette listing every supported
field type with its icon, human label, and short description. Each
palette item SHALL be draggable via native HTML5 drag-and-drop.

#### Scenario: Drag from palette adds a new field

- **GIVEN** the canvas is empty
- **WHEN** the user drags the "Text" palette item and drops it onto
  the canvas
- **THEN** the schema MUST gain a new row containing one column with
  `colSpan: 12` and a `text` field with default properties
- **AND** the new field MUST become the selected field

### Requirement: Drag-and-Drop Canvas

The canvas SHALL render the schema's rows top-to-bottom and the columns
within each row left-to-right, using a 12-column CSS grid. Drop zones
SHALL appear:

1. Above the first row and between every pair of rows (inserts a new row).
2. To the left and right of each existing field within a row that
   currently contains fewer than 3 columns (inserts a column into that row).

A drop on an existing field SHALL replace it only when the dragged item
is from the palette **and** the user holds Shift; otherwise palette drops
always insert.

Existing field cards SHALL themselves be draggable (via a visible drag
handle) and SHALL allow reordering across rows and within a row.

#### Scenario: Drop between rows inserts a new row

- **GIVEN** a canvas with two rows
- **WHEN** the user drags a palette item to the drop zone between them
- **THEN** the schema MUST gain a third row at index 1 containing the
  new field
- **AND** the row that was previously at index 1 MUST move to index 2

#### Scenario: Drop next to an existing field adds a column

- **GIVEN** a row with one column containing a `text` field at
  `colSpan: 12`
- **WHEN** the user drags a palette `number` item onto that row's
  right drop zone
- **THEN** the row MUST contain two columns at `colSpan: 6` each, with
  the original `text` field on the left and the new `number` field on
  the right

#### Scenario: Drop is rejected when row is full

- **GIVEN** a row with three columns at `colSpan: 4` each
- **WHEN** the user drags a palette item over that row's left/right
  drop zones
- **THEN** the drop zones MUST NOT appear on that row
- **AND** dropping anywhere over the row (other than between rows)
  MUST be a no-op

#### Scenario: Reorder existing field across rows

- **GIVEN** Row 0 has a `text` field and Row 1 has a `number` field
- **WHEN** the user drags Row 0's field by its drag handle and drops
  it next to Row 1's field
- **THEN** the schema MUST end with a single row containing two
  columns: the `text` field followed by the `number` field

### Requirement: Field Property Editor

When a field is selected, the right-side property panel SHALL allow
editing `label`, `name`, `placeholder`, and `required` for every field
type, plus per-type extras: `options` (one per line) for `select`,
`unit` for `number`, `dateMode` and `dateType` for `date`.

The `name` field SHALL be auto-generated from `label` (camelCase) when
the user has not manually edited it; manual edits SHALL stop the
auto-generation for that field.

#### Scenario: Auto-generated name from label

- **GIVEN** a newly added field with `label: ""` and `name: ""`
- **WHEN** the user types `"Operator Name"` into the label input
- **THEN** the field's `name` MUST become `"operatorName"`

#### Scenario: Manual name edit overrides auto-generation

- **GIVEN** a field whose `name` was previously auto-generated
- **WHEN** the user manually edits the `name` input
- **THEN** subsequent label edits MUST NOT overwrite the manually
  edited `name`

#### Scenario: Edit options for a select field

- **GIVEN** a selected `select` field
- **WHEN** the user enters `"Red\nGreen\nBlue"` in the options textarea
- **THEN** the field's `options` array MUST become `["Red", "Green",
  "Blue"]` (trimmed, empty lines dropped)

### Requirement: Preview Action

The builder SHALL expose a "Preview" button that opens a `<FormPreview>`
modal-style overlay, rendering the current schema in read-only mode
without persisting anything. The preview MUST work even on an
unvalidated schema, but the Preview button SHALL be disabled when the
schema has zero fields.

#### Scenario: Preview opens with current schema

- **GIVEN** a schema containing 3 fields
- **WHEN** the user clicks Preview
- **THEN** a modal overlay MUST appear showing all 3 fields rendered
  read-only
- **AND** closing the overlay MUST NOT mutate the schema

#### Scenario: Preview disabled when schema is empty

- **GIVEN** an empty canvas
- **THEN** the Preview button MUST be in a disabled state

### Requirement: Save Event

The builder SHALL expose a "Save" button that emits a `@save` event with
the current schema as payload. The component itself MUST NOT persist
anything; persistence is entirely the consumer's responsibility.

The component SHALL block the `@save` emission and surface a validation
message (via the configured `notify` integration) when `validateSchema`
fails — for example, when `formName` is empty, when the schema has zero
fields, or when any field has empty `label` or `name`.

#### Scenario: Valid save emits the schema

- **GIVEN** a valid schema with `formName: "Inspection"` and one
  text field with `label: "Operator"`, `name: "operator"`
- **WHEN** the user clicks Save
- **THEN** a single `@save` event MUST fire with the schema as payload

#### Scenario: Invalid save is blocked and surfaced

- **GIVEN** a schema with `formName: ""`
- **WHEN** the user clicks Save
- **THEN** no `@save` event MUST fire
- **AND** the configured `notify` integration MUST be called with a
  warning describing the validation failure

### Requirement: Edit Mode Loads an Existing Schema

The builder SHALL accept an existing schema via `v-model:schema` (or
`:schema` one-way) and SHALL render its rows, columns, and fields
faithfully on mount, including selection of no field by default. All
editing operations on a loaded schema MUST behave identically to a
schema built from scratch.

#### Scenario: Schema loaded into the canvas on mount

- **GIVEN** the parent passes a schema with 2 rows × 2 columns of
  fields each
- **WHEN** `<FormBuilder>` mounts
- **THEN** the canvas MUST show 2 rows with the correct columns,
  fields, and `colSpan` values
- **AND** no field MUST be in the "selected" state until the user
  clicks one

