# form-schema Specification

## Purpose
TBD - created by archiving change add-form-management-module. Update Purpose after archive.
## Requirements
### Requirement: Versioned JSON Form Schema

The package SHALL define a plain-JSON form schema structure that
consumers can serialize, store, and deserialize without losing any
information. The schema MUST be self-describing and versioned via a
`schemaVersion` field at the root.

#### Scenario: Round-trip preservation

- **GIVEN** a `FormSchema` produced by the schema factories with at
  least one field of every supported type
- **WHEN** it is serialized via `JSON.stringify` and parsed back via
  `JSON.parse`
- **THEN** the parsed object MUST be deeply equal to the original

#### Scenario: Schema version is required and respected

- **GIVEN** a `FormSchema` object missing `schemaVersion`
- **WHEN** `validateSchema(schema)` is called
- **THEN** validation MUST fail with a "schemaVersion missing" error

- **GIVEN** a `FormSchema` with a `schemaVersion` greater than the
  module's known version
- **WHEN** the renderer attempts to render it
- **THEN** the renderer MUST log a warning once, render the fields it
  understands, and skip fields whose `type` it does not recognize

### Requirement: Row × Column Layout Model

A form SHALL be a list of rows, and each row SHALL contain 1 to 3
columns. Each column SHALL hold exactly one field. Each column SHALL
declare a `colSpan` integer between 1 and 12 inclusive, and the sum of
`colSpan` values within a single row SHALL be exactly 12.

#### Scenario: Valid 12-column row

- **GIVEN** a row with two columns of `colSpan: 6` each
- **WHEN** `validateSchema` is called
- **THEN** the row MUST be considered valid

#### Scenario: Invalid colSpan total

- **GIVEN** a row with two columns of `colSpan: 6` and `colSpan: 4`
  (total 10)
- **WHEN** `validateSchema` is called
- **THEN** validation MUST fail with a "row colSpan does not sum to 12"
  error referencing the row's `id`

#### Scenario: Too many columns

- **GIVEN** a row with four columns
- **WHEN** `validateSchema` is called
- **THEN** validation MUST fail with a "row may not contain more than
  3 columns" error

### Requirement: Built-in Field Types

The schema SHALL support exactly these field types in v1: `text`,
`number`, `select`, `checkbox`, `textarea`, `date`. Each type SHALL
have a defined set of properties; the factory `createField(type)` MUST
populate sensible defaults for that type.

#### Scenario: Number field has a unit property

- **GIVEN** the call `createField('number')`
- **THEN** the returned field MUST have `type === 'number'`, a string
  `unit` property (default empty string), and no `options` array

#### Scenario: Select field has options

- **GIVEN** the call `createField('select')`
- **THEN** the returned field MUST have `type === 'select'` and an
  `options: string[]` property (default empty array)

#### Scenario: Date field has a mode

- **GIVEN** the call `createField('date')`
- **THEN** the returned field MUST have `type === 'date'`, `dateMode`
  defaulted to `'single'`, and `dateType` defaulted to `'date'`
  (`'date'` | `'datetime'` | `'time'`)

#### Scenario: Unknown field type rejected at creation

- **GIVEN** a call to `createField('color')` (not in v1)
- **THEN** the call MUST throw a `TypeError` with a message naming the
  unknown type and listing supported types

### Requirement: Field Name Uniqueness and Format

Within a single form schema, all field `name` values SHALL be unique
non-empty strings matching `/^[a-zA-Z_][a-zA-Z0-9_]*$/`. The `label`
property MAY contain any human-readable string.

#### Scenario: Duplicate names rejected

- **GIVEN** a schema where two fields share `name: "operator"`
- **WHEN** `validateSchema` is called
- **THEN** validation MUST fail with a "duplicate field name 'operator'"
  error listing both field IDs

#### Scenario: Invalid name characters rejected

- **GIVEN** a field with `name: "operator name"` (containing a space)
- **WHEN** `validateSchema` is called
- **THEN** validation MUST fail with an "invalid field name" error
  describing the allowed pattern

### Requirement: Submission Validation Against Schema

The package SHALL provide `validateSubmission(schema, submission)` that
returns a list of per-field errors for required fields that are missing
or empty. It MUST NOT enforce type coercion — that is the renderer's
job — but it MUST treat `null`, `undefined`, and empty string as
"missing" for required fields.

#### Scenario: Missing required field reported

- **GIVEN** a schema with a required text field `operator` and a
  submission `{ operator: "" }`
- **WHEN** `validateSubmission` is called
- **THEN** the result MUST contain an error for field `operator` with
  reason `'required-missing'`

#### Scenario: Optional empty fields ignored

- **GIVEN** a schema with an optional text field `notes` and a
  submission `{ notes: "" }`
- **WHEN** `validateSubmission` is called
- **THEN** the result MUST contain no errors for field `notes`

### Requirement: Legacy Colon-String Format Helper

The module SHALL ship `serializeLegacy(field, position)` and
`parseLegacy(optionString, fieldType)` helpers that round-trip the
DataGenCloud-style colon-separated format
(`"rowIndex:0, colIndex:0, colSpan:12, label:..., options:[a,b,c]"`)
to/from the canonical schema. These helpers SHALL be importable from
`'nuxt-form-management/legacy'` and SHALL NOT be used by the package's
own runtime code.

#### Scenario: Parse a legacy option string

- **GIVEN** the string
  `"rowIndex:1, colIndex:0, colSpan:6, label:Operator, options:[A,B,C]"`
  with `fieldType: 'select'`
- **WHEN** `parseLegacy(string, 'select')` is called
- **THEN** the result MUST contain `rowIndex: 1`, `colIndex: 0`,
  `colSpan: 6`, `label: "Operator"`, `options: ["A", "B", "C"]`

#### Scenario: Round-trip a legacy string

- **GIVEN** any field plus its `(rowIndex, colIndex, colSpan)` triple
- **WHEN** the field is serialized via `serializeLegacy`, then parsed
  back via `parseLegacy`
- **THEN** all properties exposed by both formats MUST match the
  original

