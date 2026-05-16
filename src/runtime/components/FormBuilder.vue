<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  PALETTE_ITEMS,
  type PaletteItem,
} from '../builder/palette'
import {
  findFieldPosition,
  generateUniqueFieldName,
  insertColumnAt,
  insertRowAt,
  newColumnFromPalette,
  newRowFromPalette,
  pruneEmptyRows,
  removeColumnAt,
} from '../builder/layout'
import { createSchema } from '../schema/defaults'
import { validateSchema } from '../schema/validate'
import { notify } from '../composables/useFormManagement'
import type {
  CalendarSystem,
  DateMode,
  DateType,
  FieldType,
  FormField,
  FormSchema,
} from '../types'
import FormFieldInputInternal from './FormFieldInputInternal.vue'
import FormRenderer from './FormRenderer.vue'

const props = withDefaults(
  defineProps<{
    schema?: FormSchema | null
    /** Whether the bundled "Save" button is busy. */
    isSaving?: boolean
    /** Override the Save button label. Defaults to "Save Form". */
    saveLabel?: string
    /**
     * Optional callback invoked when validation fails on save. Receives
     * a title + message pair. Falls through to `notify()` if not supplied.
     */
    onValidationFailure?: (title: string, message: string) => void
  }>(),
  {
    schema: null,
    isSaving: false,
    saveLabel: 'Save Form',
    onValidationFailure: undefined,
  },
)

const emit = defineEmits<{
  (event: 'update:schema' | 'save' | 'preview', schema: FormSchema): void
}>()

/* ---------- schema model (local, reactive, two-way bound) ---------- */

const schemaModel = ref<FormSchema>(props.schema ? cloneSchema(props.schema) : createSchema())

watch(
  () => props.schema,
  (next) => {
    if (next && next !== schemaModel.value) {
      schemaModel.value = cloneSchema(next)
      selectedFieldId.value = null
    }
  },
)

watch(
  schemaModel,
  (next) => {
    emit('update:schema', next)
  },
  { deep: true },
)

function cloneSchema(s: FormSchema): FormSchema {
  return JSON.parse(JSON.stringify(s)) as FormSchema
}

const totalFieldCount = computed(() =>
  schemaModel.value.rows.reduce((s, r) => s + r.columns.length, 0),
)

/* ---------- selected field ---------- */

const selectedFieldId = ref<string | null>(null)

const selectedField = computed<FormField | null>(() => {
  if (!selectedFieldId.value) return null
  for (const row of schemaModel.value.rows) {
    for (const col of row.columns) {
      if (col.field.id === selectedFieldId.value) return col.field
    }
  }
  return null
})

function selectField(fieldId: string) {
  selectedFieldId.value = fieldId
}

/* ---------- name auto-generation ----------
 *
 * The field `name` (parameter key) is generated as `<type>_<counter>`
 * the moment the field is dropped onto the canvas (see the palette
 * branches in the drop handlers). It is NOT derived from the label —
 * the label is the designer's free-text concern and `name` stays a
 * stable, code-friendly identifier the designer may still hand-edit.
 */

function assignGeneratedName(field: FormField) {
  if (field.name) return
  field.name = generateUniqueFieldName(field.type, schemaModel.value.rows)
}

/* ---------- select options ---------- */

const optionsText = computed(() => {
  const f = selectedField.value
  if (!f || f.type !== 'select') return ''
  return ((f as { options?: string[] }).options ?? []).join('\n')
})

function onOptionsInput(raw: string) {
  const f = selectedField.value
  if (!f || f.type !== 'select') return
  const parsed = raw
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  ;(f as { options: string[] }).options = parsed
}

/* ---------- palette helpers ---------- */

function findPalette(type: string): PaletteItem | undefined {
  return PALETTE_ITEMS.find(p => p.type === type)
}

function paletteColorFor(type: string): string {
  return findPalette(type)?.color ?? 'grey'
}

function paletteIconFor(type: string): string {
  return findPalette(type)?.icon ?? 'mdi-form-textbox'
}

function paletteLabelFor(type: string): string {
  return findPalette(type)?.label ?? type
}

/* ---------- preview values for the field cards ---------- */

function previewValueFor(field: FormField): unknown {
  if (field.type === 'checkbox') return false
  return ''
}

/* ---------- drag-drop state ---------- */

interface PaletteDrag {
  kind: 'palette'
  type: FieldType
}
interface FieldDrag {
  kind: 'field'
  rowIndex: number
  colIndex: number
}
type DragState = PaletteDrag | FieldDrag | null

const dragState = ref<DragState>(null)

/**
 * Drop zones are revealed on a 50ms delay (not synchronously in
 * `dragstart`). Showing/inserting them in the same tick as `dragstart`
 * reflows the canvas while the browser is still capturing the drag, which
 * aborts the native drag for every card except the one already at the
 * top — the classic "only the first object moves" bug. The original
 * DataGenCloud builder uses the exact same deferred-reveal trick.
 */
const showDropZones = ref(false)
let dropZoneTimer: ReturnType<typeof setTimeout> | null = null

function revealDropZonesSoon() {
  if (dropZoneTimer) clearTimeout(dropZoneTimer)
  dropZoneTimer = setTimeout(() => {
    showDropZones.value = true
  }, 50)
}

function endDrag() {
  if (dropZoneTimer) {
    clearTimeout(dropZoneTimer)
    dropZoneTimer = null
  }
  dragState.value = null
  showDropZones.value = false
}

function onPaletteDragStart(event: DragEvent, type: FieldType) {
  dragState.value = { kind: 'palette', type }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', `palette:${type}`)
  }
  revealDropZonesSoon()
}

function onFieldDragStart(event: DragEvent, rowIndex: number, colIndex: number) {
  dragState.value = { kind: 'field', rowIndex, colIndex }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `field:${rowIndex}:${colIndex}`)
  }
  revealDropZonesSoon()
}

function onDragEnd() {
  endDrag()
}

onBeforeUnmount(() => {
  if (dropZoneTimer) clearTimeout(dropZoneTimer)
})

function isDraggingSoleFieldOfRow(rowIndex: number): boolean {
  if (!dragState.value || dragState.value.kind !== 'field') return false
  const ds = dragState.value
  if (ds.rowIndex !== rowIndex) return false
  const row = schemaModel.value.rows[rowIndex]
  return !!row && row.columns.length === 1
}

/* ---------- drop handlers ---------- */

function onDropAboveRow(rowIndex: number) {
  const ds = dragState.value
  endDrag()
  if (!ds) return

  if (ds.kind === 'palette') {
    const newRow = newRowFromPalette(ds.type)
    assignGeneratedName(newRow.columns[0]!.field)
    schemaModel.value.rows = insertRowAt(schemaModel.value.rows, rowIndex, newRow)
    selectedFieldId.value = newRow.columns[0]!.field.id
    return
  }

  const sourceRow = schemaModel.value.rows[ds.rowIndex]
  if (!sourceRow) return
  const movedColumn = removeColumnAt(sourceRow, ds.colIndex)
  if (!movedColumn) return
  movedColumn.colSpan = 12

  let targetRowIndex = rowIndex
  if (ds.rowIndex < rowIndex && sourceRow.columns.length === 0) {
    targetRowIndex -= 1
  }
  schemaModel.value.rows = pruneEmptyRows(schemaModel.value.rows)
  const newRow = { id: makeRowId(), columns: [movedColumn] }
  schemaModel.value.rows = insertRowAt(schemaModel.value.rows, targetRowIndex, newRow)
}

function onDropLeftOfColumn(rowIndex: number) {
  insertIntoRow(rowIndex, 0)
}

function onDropRightOfColumn(rowIndex: number) {
  const target = schemaModel.value.rows[rowIndex]
  if (!target) return
  insertIntoRow(rowIndex, target.columns.length)
}

function onDropAtEnd() {
  onDropAboveRow(schemaModel.value.rows.length)
}

function insertIntoRow(targetRowIndex: number, targetColIndex: number) {
  const ds = dragState.value
  endDrag()
  if (!ds) return

  const targetRow = schemaModel.value.rows[targetRowIndex]
  if (!targetRow) return
  if (targetRow.columns.length >= 3) return

  if (ds.kind === 'palette') {
    const newCol = newColumnFromPalette(ds.type)
    assignGeneratedName(newCol.field)
    insertColumnAt(targetRow, targetColIndex, newCol)
    selectedFieldId.value = newCol.field.id
    return
  }

  const sourceRow = schemaModel.value.rows[ds.rowIndex]
  if (!sourceRow) return
  if (sourceRow === targetRow && sourceRow.columns.length === 1) return
  const moved = removeColumnAt(sourceRow, ds.colIndex)
  if (!moved) return

  let adjustedTargetColIndex = targetColIndex
  if (sourceRow === targetRow && ds.colIndex < targetColIndex) {
    adjustedTargetColIndex = targetColIndex - 1
  }
  insertColumnAt(targetRow, adjustedTargetColIndex, moved)
  schemaModel.value.rows = pruneEmptyRows(schemaModel.value.rows)
}

function makeRowId(): string {
  return `row-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function onZoneEnter(event: DragEvent) {
  ;(event.currentTarget as HTMLElement)?.classList.add('is-active')
}

function onZoneLeave(event: DragEvent) {
  ;(event.currentTarget as HTMLElement)?.classList.remove('is-active')
}

/* ---------- field removal ---------- */

function removeField(rowIndex: number, colIndex: number) {
  const row = schemaModel.value.rows[rowIndex]
  if (!row) return
  const removed = removeColumnAt(row, colIndex)
  if (removed && selectedFieldId.value === removed.field.id) {
    selectedFieldId.value = null
  }
  schemaModel.value.rows = pruneEmptyRows(schemaModel.value.rows)
}

/* ---------- preview overlay ---------- */

const showPreview = ref(false)

function openPreview() {
  if (totalFieldCount.value === 0) return
  showPreview.value = true
  emit('preview', schemaModel.value)
}

function closePreview() {
  showPreview.value = false
}

/* ---------- save ---------- */

function handleSave() {
  const result = validateSchema(schemaModel.value)
  if (!result.valid) {
    const first = result.errors[0]
    const title = 'Cannot save form'
    const message = first?.message ?? 'The form has validation errors'
    if (props.onValidationFailure) {
      props.onValidationFailure(title, message)
    }
    else {
      notify('warning', title, message)
    }
    return
  }
  schemaModel.value.updatedAt = new Date().toISOString()
  if (!schemaModel.value.createdAt) {
    schemaModel.value.createdAt = schemaModel.value.updatedAt
  }
  emit('save', schemaModel.value)
}

/* ---------- helpers ---------- */

function patchMetadata(patch: Record<string, unknown>) {
  schemaModel.value.metadata = { ...(schemaModel.value.metadata ?? {}), ...patch }
}

function colSpanToCols(span: number | undefined): number {
  const n = Number(span)
  if (!Number.isFinite(n) || n < 1) return 12
  if (n > 12) return 12
  return Math.round(n)
}

defineExpose({
  schema: schemaModel,
  save: handleSave,
  openPreview,
  selectField,
  findPosition: (fieldId: string) => findFieldPosition(schemaModel.value.rows, fieldId),
})
</script>

<template>
  <div class="form-builder">
    <!-- Topbar -->
    <v-card
      class="form-builder__topbar"
      variant="outlined"
      rounded="lg"
    >
      <div class="form-builder__topbar-inner">
        <v-text-field
          v-model="schemaModel.formName"
          label="Form name"
          placeholder="Untitled form"
          variant="outlined"
          density="comfortable"
          hide-details
          class="form-builder__name-input"
        />

        <div class="form-builder__topbar-actions">
          <v-btn
            variant="text"
            prepend-icon="mdi-eye"
            :disabled="totalFieldCount === 0"
            @click="openPreview"
          >
            Preview
          </v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            prepend-icon="mdi-content-save"
            :loading="isSaving"
            @click="handleSave"
          >
            {{ saveLabel }}
          </v-btn>
        </div>
      </div>
    </v-card>

    <slot
      name="filters"
      :schema="schemaModel"
      :update="patchMetadata"
    />

    <!-- 3-pane layout -->
    <v-row
      no-gutters
      class="form-builder__grid"
    >
      <!-- PALETTE -->
      <v-col
        cols="12"
        md="3"
        class="form-builder__pane-wrapper"
      >
        <v-card
          variant="outlined"
          rounded="lg"
          class="form-builder__pane"
        >
          <div class="form-builder__pane-header">
            <v-icon
              color="primary"
              icon="mdi-palette"
            />
            <h3>Field Palette</h3>
          </div>
          <p class="form-builder__pane-hint">
            Drag fields onto the canvas
          </p>
          <v-list
            lines="two"
            density="comfortable"
            class="form-builder__palette-list"
          >
            <v-list-item
              v-for="item in PALETTE_ITEMS"
              :key="item.type"
              class="form-builder__palette-item"
              draggable="true"
              @dragstart="(e: DragEvent) => onPaletteDragStart(e, item.type)"
              @dragend="onDragEnd"
            >
              <template #prepend>
                <v-avatar
                  :color="item.color"
                  size="36"
                >
                  <v-icon
                    :icon="item.icon"
                    color="white"
                  />
                </v-avatar>
              </template>
              <v-list-item-title>{{ item.label }}</v-list-item-title>
              <v-list-item-subtitle>{{ item.description }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>

      <!-- CANVAS -->
      <v-col
        cols="12"
        md="6"
        class="form-builder__pane-wrapper"
      >
        <v-card
          variant="outlined"
          rounded="lg"
          class="form-builder__pane form-builder__canvas"
        >
          <div class="form-builder__pane-header">
            <v-icon
              color="primary"
              icon="mdi-file-document-edit-outline"
            />
            <h3>Form Canvas</h3>
          </div>

          <div
            v-if="!schemaModel.rows.length"
            class="form-builder__canvas-empty"
            @drop.prevent="onDropAtEnd"
            @dragenter.prevent
            @dragover.prevent
          >
            <v-icon
              icon="mdi-plus-circle-outline"
              size="48"
              color="primary"
            />
            <p class="form-builder__canvas-empty-title">
              Drop Fields Here
            </p>
            <p class="form-builder__canvas-empty-hint">
              Drag a field type from the palette to start building
            </p>
          </div>

          <div
            v-else
            class="form-builder__rows"
          >
            <div
              v-show="showDropZones && !isDraggingSoleFieldOfRow(0)"
              class="form-builder__dropzone form-builder__dropzone--row"
              @drop.prevent="onDropAboveRow(0)"
              @dragover.prevent
              @dragenter.prevent="onZoneEnter"
              @dragleave="onZoneLeave"
            >
              <span class="form-builder__drop-indicator">
                <span class="form-builder__drop-text">Drop here</span>
                <span class="form-builder__drop-dot" />
                <span class="form-builder__drop-dot" />
                <span class="form-builder__drop-dot" />
              </span>
            </div>

            <template
              v-for="(row, rowIndex) in schemaModel.rows"
              :key="row.id"
            >
              <v-row
                no-gutters
                class="form-builder__row"
              >
                <v-col
                  v-for="(column, colIndex) in row.columns"
                  :key="column.id"
                  cols="12"
                  :md="colSpanToCols(column.colSpan)"
                  class="form-builder__col"
                >
                  <div
                    v-show="
                      showDropZones
                        && colIndex === 0
                        && row.columns.length < 3
                        && !(dragState?.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                    "
                    class="form-builder__dropzone form-builder__dropzone--col"
                    @drop.prevent="onDropLeftOfColumn(rowIndex)"
                    @dragover.prevent
                    @dragenter.prevent="onZoneEnter"
                    @dragleave="onZoneLeave"
                  >
                    <span class="form-builder__drop-indicator form-builder__drop-indicator--vertical">
                      <span class="form-builder__drop-dot" />
                      <span class="form-builder__drop-dot" />
                      <span class="form-builder__drop-dot" />
                    </span>
                  </div>

                  <v-card
                    class="form-builder__field-card"
                    :class="{
                      'is-selected': selectedFieldId === column.field.id,
                    }"
                    variant="outlined"
                    rounded="lg"
                    @click="selectField(column.field.id)"
                  >
                    <div class="form-builder__field-header">
                      <div
                        class="form-builder__drag-handle"
                        title="Drag to reorder"
                        draggable="true"
                        @click.stop
                        @dragstart="(e: DragEvent) => onFieldDragStart(e, rowIndex, colIndex)"
                        @dragend="onDragEnd"
                      >
                        <v-icon
                          icon="mdi-drag-vertical"
                          size="20"
                        />
                      </div>
                      <v-chip
                        :color="paletteColorFor(column.field.type)"
                        size="small"
                        variant="tonal"
                        class="form-builder__field-chip"
                      >
                        <v-icon
                          :icon="paletteIconFor(column.field.type)"
                          size="14"
                          class="me-1"
                        />
                        {{ paletteLabelFor(column.field.type) }}
                      </v-chip>
                      <v-spacer />
                      <v-btn
                        icon="mdi-delete"
                        variant="text"
                        size="small"
                        color="error"
                        title="Remove field"
                        @click.stop="removeField(rowIndex, colIndex)"
                      />
                    </div>
                    <div class="form-builder__field-preview">
                      <FormFieldInputInternal
                        :field="column.field"
                        :model-value="previewValueFor(column.field)"
                        :readonly="true"
                        :preview="true"
                        density="compact"
                      />
                    </div>
                  </v-card>

                  <div
                    v-show="
                      showDropZones
                        && colIndex === row.columns.length - 1
                        && row.columns.length < 3
                        && !(dragState?.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                    "
                    class="form-builder__dropzone form-builder__dropzone--col"
                    @drop.prevent="onDropRightOfColumn(rowIndex)"
                    @dragover.prevent
                    @dragenter.prevent="onZoneEnter"
                    @dragleave="onZoneLeave"
                  >
                    <span class="form-builder__drop-indicator form-builder__drop-indicator--vertical">
                      <span class="form-builder__drop-dot" />
                      <span class="form-builder__drop-dot" />
                      <span class="form-builder__drop-dot" />
                    </span>
                  </div>
                </v-col>
              </v-row>

              <div
                v-show="
                  showDropZones
                    && !(dragState?.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                    && !(dragState?.kind === 'field' && dragState.rowIndex === rowIndex + 1 && schemaModel.rows[rowIndex + 1]?.columns.length === 1)
                "
                class="form-builder__dropzone form-builder__dropzone--row"
                @drop.prevent="onDropAboveRow(rowIndex + 1)"
                @dragover.prevent
                @dragenter.prevent="onZoneEnter"
                @dragleave="onZoneLeave"
              >
                <span class="form-builder__drop-indicator">
                  <span class="form-builder__drop-text">Drop here</span>
                  <span class="form-builder__drop-dot" />
                  <span class="form-builder__drop-dot" />
                  <span class="form-builder__drop-dot" />
                </span>
              </div>
            </template>
          </div>
        </v-card>
      </v-col>

      <!-- PROPERTIES -->
      <v-col
        cols="12"
        md="3"
        class="form-builder__pane-wrapper"
      >
        <v-card
          variant="outlined"
          rounded="lg"
          class="form-builder__pane"
        >
          <div class="form-builder__pane-header">
            <v-icon
              color="primary"
              icon="mdi-format-list-bulleted"
            />
            <h3>Properties</h3>
          </div>

          <div
            v-if="!selectedField"
            class="form-builder__properties-empty"
          >
            <v-icon
              icon="mdi-cursor-default-click-outline"
              size="32"
              color="grey"
            />
            <p>Select a field on the canvas to edit its properties.</p>
          </div>

          <v-form
            v-else
            class="form-builder__properties-form"
          >
            <v-text-field
              v-model="selectedField.label"
              label="Label"
              placeholder="Operator"
              variant="outlined"
              density="comfortable"
              hide-details="auto"
            />
            <v-text-field
              v-model="selectedField.name"
              label="Name"
              placeholder="operator"
              pattern="^[a-zA-Z_][a-zA-Z0-9_]*$"
              hint="Letters, numbers, underscore. Cannot start with a number."
              persistent-hint
              variant="outlined"
              density="comfortable"
            />
            <v-text-field
              v-if="selectedField.type !== 'checkbox'"
              v-model="selectedField.placeholder"
              label="Placeholder"
              placeholder="Optional placeholder text"
              variant="outlined"
              density="comfortable"
              hide-details="auto"
            />

            <v-text-field
              v-if="selectedField.type === 'number'"
              v-model="(selectedField as { unit: string }).unit"
              label="Unit"
              placeholder="kg, %, m, ..."
              variant="outlined"
              density="comfortable"
              hide-details="auto"
            />

            <v-textarea
              v-if="selectedField.type === 'select'"
              :model-value="optionsText"
              label="Options (one per line)"
              placeholder="Red&#10;Green&#10;Blue"
              variant="outlined"
              density="comfortable"
              rows="4"
              auto-grow
              hide-details="auto"
              @update:model-value="onOptionsInput"
            />

            <template v-if="selectedField.type === 'date'">
              <div class="form-builder__seg">
                <span class="form-builder__seg-label">Type</span>
                <v-btn-toggle
                  :model-value="(selectedField as { dateType: DateType }).dateType"
                  mandatory
                  density="compact"
                  divided
                  variant="outlined"
                  @update:model-value="(v: DateType) => ((selectedField as { dateType: DateType }).dateType = v)"
                >
                  <v-btn
                    value="date"
                    size="small"
                  >
                    Date
                  </v-btn>
                  <v-btn
                    value="datetime"
                    size="small"
                  >
                    Datetime
                  </v-btn>
                  <v-btn
                    value="time"
                    size="small"
                  >
                    Time
                  </v-btn>
                </v-btn-toggle>
              </div>

              <div class="form-builder__seg">
                <span class="form-builder__seg-label">Mode</span>
                <v-btn-toggle
                  :model-value="(selectedField as { dateMode: DateMode }).dateMode"
                  mandatory
                  density="compact"
                  divided
                  variant="outlined"
                  @update:model-value="(v: DateMode) => ((selectedField as { dateMode: DateMode }).dateMode = v)"
                >
                  <v-btn
                    value="single"
                    size="small"
                  >
                    Single
                  </v-btn>
                  <v-btn
                    value="range"
                    size="small"
                  >
                    Range
                  </v-btn>
                  <v-btn
                    value="multi"
                    size="small"
                  >
                    Multi
                  </v-btn>
                </v-btn-toggle>
              </div>

              <div class="form-builder__seg">
                <span class="form-builder__seg-label">Calendar</span>
                <v-btn-toggle
                  :model-value="(selectedField as { calendar?: CalendarSystem }).calendar ?? 'gregorian'"
                  mandatory
                  density="compact"
                  divided
                  variant="outlined"
                  @update:model-value="(v: CalendarSystem) => ((selectedField as { calendar: CalendarSystem }).calendar = v)"
                >
                  <v-btn
                    value="gregorian"
                    size="small"
                  >
                    Gregorian
                  </v-btn>
                  <v-btn
                    value="jalali"
                    size="small"
                  >
                    Jalali
                  </v-btn>
                </v-btn-toggle>
              </div>
            </template>

            <v-switch
              v-model="selectedField.required"
              label="Required"
              color="primary"
              density="compact"
              hide-details
            />
          </v-form>
        </v-card>
      </v-col>
    </v-row>

    <!-- Preview dialog -->
    <v-dialog
      v-model="showPreview"
      max-width="900"
      scrollable
      transition="dialog-bottom-transition"
    >
      <v-card
        rounded="lg"
        class="form-builder__dialog-card"
      >
        <v-card-title class="form-builder__dialog-title">
          <v-icon
            icon="mdi-eye"
            color="primary"
            class="me-2"
          />
          Preview · {{ schemaModel.formName || 'Untitled form' }}
          <v-spacer />
          <v-btn
            icon="mdi-close"
            variant="text"
            size="small"
            aria-label="Close preview"
            @click="closePreview"
          />
        </v-card-title>
        <v-divider />
        <v-card-text class="form-builder__dialog-body">
          <p class="form-builder__dialog-hint">
            This is an interactive preview — type, select and pick dates to
            test the form exactly as a respondent would see it.
          </p>
          <FormRenderer
            :schema="schemaModel"
            hide-title
            hide-actions
          />
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.form-builder {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-builder__topbar-inner {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  padding: 12px 16px;
}

.form-builder__name-input {
  flex: 1 1 240px;
  min-width: 240px;
}

.form-builder__topbar-actions {
  display: flex;
  gap: 8px;
}

.form-builder__pane-wrapper {
  padding: 8px;
}

.form-builder__pane {
  padding: 16px;
  min-height: 480px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  /* DataGenCloud signature panel: a cool-blue wash that fades into the
     ACTIVE Vuetify surface colour. Using `--v-theme-surface` (not a fixed
     near-black) keeps the steel-blue character on the dark theme while
     staying clean on light themes — correct for a published, themeable
     library. */
  background: linear-gradient(
    135.06deg,
    rgba(83, 149, 207, 0.16) -70%,
    rgb(var(--v-theme-surface)) 120%
  ) !important;
  border: 1px solid rgba(127, 157, 187, 0.75) !important;
}

.form-builder__pane::-webkit-scrollbar,
.form-builder__pane *::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.form-builder__pane *::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-primary), 0.35);
  border-radius: 4px;
}

.form-builder__pane-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-builder__pane-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.form-builder__pane-hint {
  margin: 0;
  opacity: 0.65;
  font-size: 12px;
}

.form-builder__palette-list {
  padding: 0;
  background: transparent;
}

.form-builder__palette-item {
  margin-bottom: 6px;
  border-radius: 8px;
  cursor: grab;
  transition: transform 0.16s ease, background-color 0.16s ease;
}

.form-builder__palette-item:hover {
  transform: translateX(2px);
  background-color: rgba(var(--v-theme-primary), 0.1) !important;
  border: 1px solid rgba(var(--v-theme-primary), 0.35);
  box-shadow: 0 2px 4px rgba(var(--v-theme-primary), 0.18);
}

.form-builder__palette-item:active {
  cursor: grabbing;
}

.form-builder__canvas {
  min-height: 480px;
}

.form-builder__canvas-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 48px 24px;
  border: 2px dashed rgba(var(--v-theme-primary), 0.4);
  border-radius: 12px;
  background: rgba(var(--v-theme-primary), 0.05);
  text-align: center;
}

.form-builder__canvas-empty-title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 600;
}

.form-builder__canvas-empty-hint {
  margin: 0;
  opacity: 0.6;
  font-size: 13px;
}

.form-builder__rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-builder__row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
}

.form-builder__col {
  position: relative;
  padding: 6px;
  display: flex;
  align-items: stretch;
}

.form-builder__dropzone {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  opacity: 0.85;
  background: rgba(var(--v-theme-primary), 0.08);
  border: 1px dashed rgba(var(--v-theme-primary), 0.5);
  border-radius: 8px;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
}

.form-builder__dropzone--row {
  height: 30px;
  margin: 2px 0;
}

.form-builder__dropzone--col {
  flex: 0 0 30px;
  align-self: stretch;
  margin: 0 4px;
}

/* DataGenCloud-style drop indicator: a label (rows only) plus three
   staggered pulsing dots. Text is small + ellipsised so it never crops;
   the narrow vertical column zones show dots only. */
.form-builder__drop-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  pointer-events: none;
}

.form-builder__drop-indicator--vertical {
  flex-direction: column;
  gap: 5px;
}

.form-builder__drop-text {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgb(var(--v-theme-primary));
}

.form-builder__drop-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  animation: form-builder-dot-pulse 1.5s ease-in-out infinite;
}

.form-builder__drop-dot + .form-builder__drop-dot {
  animation-delay: 0.2s;
}

.form-builder__drop-dot + .form-builder__drop-dot + .form-builder__drop-dot {
  animation-delay: 0.4s;
}

@keyframes form-builder-dot-pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 0.5;
  }
  50% {
    transform: scale(1.35);
    opacity: 1;
  }
}

.form-builder__dropzone.is-active {
  background: linear-gradient(
    135deg,
    rgba(var(--v-theme-primary), 0.3),
    rgba(83, 149, 207, 0.28)
  );
  border-color: rgb(var(--v-theme-primary));
  transform: scale(1.02);
  box-shadow: 0 0 15px rgba(var(--v-theme-primary), 0.4);
}

.form-builder__field-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  border: 2px solid rgba(127, 157, 187, 0.55);
  background: linear-gradient(
    135.06deg,
    rgba(83, 149, 207, 0.1) -70%,
    rgb(var(--v-theme-surface)) 125%
  ) !important;
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease,
    border-color 0.16s ease;
}

.form-builder__field-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(var(--v-theme-primary), 0.22);
  border-color: rgba(var(--v-theme-primary), 0.55);
}

.form-builder__field-card.is-selected {
  border-color: rgb(var(--v-theme-primary)) !important;
  background: linear-gradient(
    135.06deg,
    rgba(var(--v-theme-primary), 0.16) -70%,
    rgb(var(--v-theme-surface)) 125%
  ) !important;
  box-shadow: 0 0 0 2px rgba(var(--v-theme-primary), 0.35);
}

.form-builder__field-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.06);
}

/* A plain draggable <div> handle. A Vuetify <v-btn> here is a <button>
   whose ripple/overlay spans swallow the native HTML5 dragstart, so
   only the first card would (intermittently) drag. */
.form-builder__drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  padding: 2px;
  border-radius: 6px;
  opacity: 0.7;
  transition: opacity 0.16s ease, background-color 0.16s ease;
  touch-action: none;
}

.form-builder__drag-handle:hover {
  opacity: 1;
  background-color: rgba(var(--v-theme-primary), 0.14);
}

.form-builder__drag-handle:active {
  cursor: grabbing;
}

.form-builder__field-chip {
  text-transform: capitalize;
}

.form-builder__field-preview {
  padding: 10px 12px 14px;
}

.form-builder__properties-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 16px;
  opacity: 0.65;
  text-align: center;
}

.form-builder__properties-empty p {
  margin: 0;
  font-size: 13px;
}

.form-builder__properties-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-builder__seg {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-builder__seg-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.6;
}

.form-builder__dialog-title {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 16px;
  font-weight: 600;
}

/* Cap the preview dialog to the viewport. Combined with the v-dialog
   `scrollable` prop this makes the body (not the whole dialog) scroll,
   so a long form / an auto-growing textarea can never push the dialog
   past the screen. */
.form-builder__dialog-card {
  max-height: 88vh;
}

.form-builder__dialog-body {
  padding: 20px 24px 24px;
  overflow-y: auto;
}

.form-builder__dialog-hint {
  margin: 0 0 16px;
  font-size: 12px;
  opacity: 0.6;
}
</style>
