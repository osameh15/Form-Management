# Spec Delta — form-renderer

## MODIFIED Requirements

### Requirement: Inputs render as Vuetify form components

`<FormRenderer>` and `<FormPreview>` SHALL render each field through
Vuetify's form primitives.

#### Scenario: Text field

- WHEN a `text` field is rendered
- THEN it SHALL be a `<v-text-field>` with `:label`,
  `:placeholder`, `:required`, and (in preview / readonly mode)
  `:readonly`.

#### Scenario: Number field

- WHEN a `number` field is rendered
- THEN it SHALL be a `<v-text-field type="number">` with the
  field's `unit` displayed via `:suffix`.

#### Scenario: Select field

- WHEN a `select` field is rendered
- THEN it SHALL be a `<v-select :items="field.options" :label="field.label">`.

#### Scenario: Checkbox field

- WHEN a `checkbox` field is rendered
- THEN it SHALL be a `<v-checkbox :label="field.label">` with the
  v-model coerced to boolean.

#### Scenario: Textarea field

- WHEN a `textarea` field is rendered
- THEN it SHALL be a `<v-textarea :label="field.label">`.

#### Scenario: Date field — default picker

- WHEN a `date` field is rendered AND the consumer has not provided a
  `#date-field` slot
- THEN it SHALL be the built-in `<FormDatePicker>` component, with
  its `calendar`, `dateType`, and `dateMode` props forwarded from the
  schema field's properties of the same names.

#### Scenario: Date field — custom slot wins

- WHEN a `date` field is rendered AND the consumer provided a
  `#date-field` slot
- THEN that slot's content SHALL be rendered with scope props
  `{ field, modelValue, onUpdate, readonly, hasError }` and the
  built-in `<FormDatePicker>` SHALL NOT be rendered for that field.

#### Scenario: Date field — third-party picker is not introduced

- WHEN the module is installed
- THEN no third-party date-picker package SHALL be listed as a peer
  dependency.

### Requirement: Validation feedback uses Vuetify error state

Required-field validation failures SHALL be expressed through Vuetify's
built-in `:error` / `:error-messages` rather than a custom error class.

#### Scenario: Required field is empty on submit

- WHEN the user clicks Submit and a required field has no value
- THEN that field's underlying Vuetify input SHALL have `:error="true"`
  AND `:error-messages` SHALL include a localized "Required" message.

#### Scenario: Scroll-to-first-error

- WHEN validation fails on submit
- THEN the renderer SHALL scroll the first
  `.v-input.v-input--error` element into view (block: 'center').

### Requirement: Form layout uses Vuetify grid

The row × column layout SHALL be rendered as `<v-row>` containing
`<v-col cols="12" :md="colSpan">` per column.

#### Scenario: Two-column row

- WHEN a row has two columns each with `colSpan: 6`
- THEN the renderer SHALL emit `<v-row><v-col cols="12" md="6">`
  twice.

#### Scenario: Stacking on small screens

- WHEN the viewport is below the md breakpoint
- THEN all columns SHALL stack to full width (Vuetify's default
  responsive grid behavior).

### Requirement: Preview overlay is a Vuetify dialog

`<FormPreview>`, when used as a popup, SHALL be backed by a
`<v-dialog>` with the `dialog-bottom-transition` enter/leave.

#### Scenario: Open

- WHEN the consumer or the builder opens the preview
- THEN it SHALL animate in via `dialog-bottom-transition` and render
  inside a `<v-card>` with `<v-card-title>`, `<v-card-text>`, and
  `<v-card-actions>` panels.

#### Scenario: Close button

- WHEN the user closes the preview
- THEN the dialog SHALL close via the
  Vuetify-native `@click:outside` AND a `<v-btn icon="mdi-close">`
  in the title bar.

## ADDED Requirements

### Requirement: Density prop is forwarded to Vuetify inputs

`<FormRenderer>` and `<FormPreview>` SHALL accept an optional
`density` prop and forward it to all rendered Vuetify form primitives.

#### Scenario: Compact density

- WHEN `density="compact"` is set on `<FormRenderer>`
- THEN every rendered `<v-text-field>`, `<v-select>`,
  `<v-checkbox>`, `<v-textarea>` SHALL receive `density="compact"`.

#### Scenario: Default density

- WHEN no density is specified
- THEN Vuetify's default (`comfortable`) SHALL apply.

### Requirement: A built-in `<FormDatePicker>` component SHALL support Jalali and Gregorian calendars without third-party dependencies

The package SHALL ship a `<FormDatePicker>` Vue component built on
Vuetify primitives (`v-menu`, `v-card`, `v-btn`, `v-btn-toggle`,
`v-text-field`) plus an inline Jalali↔Gregorian conversion utility
(`src/runtime/utils/jalali.ts`). No third-party date-picker package
SHALL be required.

#### Scenario: Gregorian single-date selection

- WHEN `calendar="gregorian"`, `dateMode="single"`, the user opens the
  menu and clicks a day
- THEN `update:modelValue` SHALL emit a Gregorian ISO-8601 string
  (`YYYY-MM-DD`).

#### Scenario: Jalali single-date selection

- WHEN `calendar="jalali"`, `dateMode="single"`, the user opens the
  menu and clicks a day in the Jalali grid
- THEN the trigger `v-text-field` SHALL display the Jalali date in
  `YYYY/MM/DD` format
- AND `update:modelValue` SHALL emit the equivalent **Gregorian**
  ISO-8601 string (the canonical value remains Gregorian regardless
  of view).

#### Scenario: Calendar switching preserves the underlying date

- WHEN a date is selected AND the user toggles the calendar
  (`v-btn-toggle`) from Jalali to Gregorian (or back)
- THEN the same wall-clock date SHALL remain selected
- AND the `modelValue` emit count SHALL NOT increase (no spurious
  re-emission on view-only changes).

#### Scenario: Range mode

- WHEN `dateMode="range"`, the user clicks a start day and then an
  end day
- THEN `update:modelValue` SHALL emit `[startGregorianIso, endGregorianIso]`
- AND cells strictly between start and end SHALL render with
  `variant="tonal"`.

#### Scenario: Multi mode

- WHEN `dateMode="multi"`, the user clicks several days
- THEN `update:modelValue` SHALL emit a `string[]` of Gregorian ISO-8601
  dates in selection order
- AND clicking an already-selected day SHALL remove it from the array.

#### Scenario: Disabled / readonly trigger

- WHEN `readonly="true"` OR the parent form sets the field as
  read-only
- THEN clicking the trigger field SHALL NOT open the menu.

#### Scenario: Standalone usability

- WHEN the consumer imports `<FormDatePicker>` directly (outside the
  renderer)
- THEN it SHALL accept its full prop surface and emit `update:modelValue`
  as documented, working as a self-contained date input.

### Requirement: Loading state in list views uses a custom modern progress component

`<FormList>` and `<FormLoader>`, when displaying a loading state, SHALL
render a custom `<FormProgress>` component (a `v-progress-circular`
wrapped in an SVG gradient stroke with a scoped pulse animation), and
inside `<v-data-table>` SHALL render `v-skeleton-loader` table rows.
No Lottie dependency is permitted.

#### Scenario: Loader dialog while adapter is in flight

- WHEN `<FormLoader>` is open AND `adapter.listForms()` is pending
- THEN the dialog body SHALL render `<FormProgress />` centered.

#### Scenario: Data table while adapter is in flight

- WHEN `<FormList>` is mounted AND `adapter.listForms()` is pending
- THEN the `<v-data-table>` SHALL render its `#loading` slot with
  `<v-skeleton-loader type="table-row@5">` so the layout doesn't jump
  once data arrives.

#### Scenario: FormProgress is independently usable

- WHEN the consumer imports `<FormProgress>` directly
- THEN it SHALL accept `size?`, `width?`, `color?`, `label?` props
  and render with the same gradient-stroke + glow-pulse style used
  internally.
