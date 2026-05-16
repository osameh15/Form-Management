# Spec Delta — form-builder

## MODIFIED Requirements

### Requirement: Visual style and UI primitives

The form builder SHALL be rendered using Vuetify 3.x components instead
of native HTML elements.

#### Scenario: Vuetify is required at runtime

- WHEN the module is loaded by a host Nuxt app
- THEN it SHALL list `vuetify` (`^3.6.0`) as a required peer dependency
- AND a missing-Vuetify install SHALL surface as an npm peer warning
  rather than a silent failure.

#### Scenario: MDI icon set is the default

- WHEN a field is rendered in the palette or as a field-card chip
- THEN its icon SHALL be a Vuetify `<v-icon>` referencing an
  `mdi-...` name (e.g. `mdi-form-textbox`, `mdi-numeric`,
  `mdi-form-dropdown`, `mdi-checkbox-marked`, `mdi-form-textarea`,
  `mdi-calendar`).
- AND `@mdi/font` SHALL be listed as a required peer dependency.

#### Scenario: Custom icon set can be opted into

- WHEN the consumer passes `iconSet="mdi-svg"` (or another Vuetify-
  supported set) to `<FormBuilder>`
- THEN the component SHALL forward that to the underlying
  `<v-icon>` components so the consumer can avoid loading the
  webfont.

### Requirement: Three-pane layout uses Vuetify grid

The builder layout SHALL use Vuetify's `<v-row>` / `<v-col>` system
rather than custom CSS grid.

#### Scenario: Default proportions match DataGenCloud

- WHEN the builder renders on a screen ≥ md breakpoint
- THEN the palette pane SHALL occupy `cols="3"`, the canvas
  `cols="6"`, and the property panel `cols="3"`.

### Requirement: Field cards and palette SHALL use scoped CSS for hover / drag animations

The component SHALL include scoped CSS animations (drop-zone pulse,
palette-item slide, field-card hover-lift) ported verbatim from the
DataGenCloud implementation, because Vuetify does not ship equivalent
micro-interactions.

#### Scenario: Drop zone pulses while empty and a drag is in progress

- WHEN `dragState !== null` AND a drop zone has no active hover
- THEN it SHALL render the `pulse` keyframe animation defined in the
  ported scoped CSS.

#### Scenario: Drop zone gradient activates on drag-enter

- WHEN a drag enters a drop zone
- THEN the zone SHALL apply the active-drop-zone gradient background
  defined in the ported scoped CSS.

#### Scenario: Field card lifts on hover

- WHEN the cursor hovers a field card on the canvas
- THEN the card SHALL apply `transform: translateY(-2px)` and a
  scoped `box-shadow`, matching DataGenCloud.

#### Scenario: Palette item shifts on hover

- WHEN the cursor hovers a palette item
- THEN it SHALL apply `transform: translateX(4px)`.

### Requirement: Drag-and-drop SHALL continue to use native HTML5 events

The component SHALL preserve the native HTML5 `dragstart` / `dragover`
/ `dragenter` / `dragleave` / `drop` event flow defined in v0.1.0,
unchanged.

#### Scenario: vuedraggable / SortableJS is NOT introduced

- WHEN the component handles drag start
- THEN it SHALL use `event.dataTransfer.setData(...)` directly
- AND no third-party DnD library SHALL be listed as a peer dependency.

### Requirement: Save and Preview actions use Vuetify buttons

The Save / Preview action buttons SHALL render as `<v-btn>` with
icon prefixes.

#### Scenario: Save button

- WHEN the user opens the builder
- THEN the Save action SHALL be a `<v-btn color="primary"
  variant="elevated" prepend-icon="mdi-content-save">`.

#### Scenario: Preview button

- WHEN the user opens the builder
- THEN the Preview action SHALL be a `<v-btn variant="text"
  prepend-icon="mdi-eye">`.

## ADDED Requirements

### Requirement: Property panel uses Vuetify form primitives

The per-field property editor SHALL use `<v-form>` containing
`<v-text-field>`, `<v-switch>` (for `required`), and
`<v-btn-toggle>` (for date-field mode / type / columns).

#### Scenario: Required toggle

- WHEN the user toggles the "Required" control in the property panel
- THEN a `<v-switch v-model="field.required" color="primary">` SHALL
  reflect the change.

#### Scenario: Date-field segmented controls

- WHEN the selected field is of type `date`
- THEN the panel SHALL render three `<v-btn-toggle mandatory>` groups
  for `dateMode` (single / range / multi), `dateType`
  (date / datetime / time), and `dateColumns` (1 / 2).
