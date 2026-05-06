<template>
  <div class="form-builder">
    <!-- Form-level metadata + actions -->
    <header class="form-builder-topbar">
      <div class="form-builder-meta">
        <label class="form-builder-meta-field">
          <span class="form-builder-meta-label">Form name</span>
          <input
            v-model="schemaModel.formName"
            type="text"
            class="form-builder-meta-input"
            placeholder="Untitled form"
          >
        </label>
      </div>
      <div class="form-builder-actions">
        <button
          type="button"
          class="form-builder-btn form-builder-btn-secondary"
          :disabled="totalFieldCount === 0"
          @click="openPreview"
        >
          <IconEye :size="16" />
          Preview
        </button>
        <button
          type="button"
          class="form-builder-btn form-builder-btn-primary"
          :disabled="isSaving"
          @click="handleSave"
        >
          <IconSave :size="16" />
          {{ saveLabel }}
        </button>
      </div>
    </header>

    <slot
      name="filters"
      :schema="schemaModel"
      :update="patchMetadata"
    />

    <!-- 3-pane layout -->
    <div class="form-builder-grid">
      <!-- ░░░░ PALETTE ░░░░ -->
      <aside
        class="form-builder-palette"
        aria-label="Field palette"
      >
        <div class="form-builder-palette-header">
          <IconPalette :size="18" />
          <h3>Field Palette</h3>
        </div>
        <p class="form-builder-palette-hint">
          Drag fields onto the canvas
        </p>
        <ul class="form-builder-palette-list">
          <li
            v-for="item in PALETTE_ITEMS"
            :key="item.type"
            class="form-builder-palette-item"
            draggable="true"
            @dragstart="onPaletteDragStart($event, item.type)"
            @dragend="onDragEnd"
          >
            <span
              class="form-builder-palette-avatar"
              :style="{ backgroundColor: item.color }"
            >
              <component
                :is="iconMap[item.icon]"
                :size="18"
              />
            </span>
            <span class="form-builder-palette-text">
              <span class="form-builder-palette-title">{{ item.label }}</span>
              <span class="form-builder-palette-desc">{{ item.description }}</span>
            </span>
          </li>
        </ul>
      </aside>

      <!-- ░░░░ CANVAS ░░░░ -->
      <section
        class="form-builder-canvas"
        aria-label="Form canvas"
        @dragover.prevent
        @dragleave="onCanvasDragLeave"
      >
        <div class="form-builder-canvas-header">
          <IconDocumentEdit :size="18" />
          <h3>Form Canvas</h3>
        </div>

        <div
          v-if="!schemaModel.rows.length"
          class="form-builder-canvas-empty"
          @drop.prevent="onDropAtEnd"
          @dragenter.prevent="onCanvasDragEnter"
          @dragover.prevent
        >
          <IconPlus :size="32" />
          <p class="form-builder-canvas-empty-title">
            Drop Fields Here
          </p>
          <p class="form-builder-canvas-empty-hint">
            Drag a field type from the palette to start building
          </p>
        </div>

        <div
          v-else
          class="form-builder-rows"
        >
          <!-- Drop zone: above first row -->
          <div
            v-show="dragState && !isDraggingSoleFieldOfRow(0)"
            class="form-builder-dropzone form-builder-dropzone-row"
            @drop.prevent="onDropAboveRow(0)"
            @dragover.prevent
            @dragenter.prevent="onZoneEnter"
            @dragleave="onZoneLeave"
          >
            <span>Drop here</span>
          </div>

          <template
            v-for="(row, rowIndex) in schemaModel.rows"
            :key="row.id"
          >
            <div class="form-builder-row">
              <div
                v-for="(column, colIndex) in row.columns"
                :key="column.id"
                class="form-builder-col"
                :style="{ gridColumn: `span ${clampColSpan(column.colSpan)}` }"
              >
                <!-- Drop zone: left of column 0 (only if row has <3 cols) -->
                <div
                  v-show="
                    dragState
                      && colIndex === 0
                      && row.columns.length < 3
                      && !(dragState.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                  "
                  class="form-builder-dropzone form-builder-dropzone-col"
                  @drop.prevent="onDropLeftOfColumn(rowIndex)"
                  @dragover.prevent
                  @dragenter.prevent="onZoneEnter"
                  @dragleave="onZoneLeave"
                >
                  <span>Drop</span>
                </div>

                <!-- Field card -->
                <article
                  class="form-builder-field-card"
                  :class="{
                    'form-builder-field-card--selected':
                      selectedFieldId === column.field.id,
                  }"
                  @click="selectField(column.field.id)"
                >
                  <header class="form-builder-field-card-header">
                    <button
                      type="button"
                      class="form-builder-field-drag"
                      title="Drag to reorder"
                      draggable="true"
                      @click.stop
                      @dragstart="onFieldDragStart($event, rowIndex, colIndex)"
                      @dragend="onDragEnd"
                    >
                      <IconDragHandle :size="18" />
                    </button>
                    <span
                      class="form-builder-field-chip"
                      :style="{ backgroundColor: paletteColorFor(column.field.type) }"
                    >
                      <component
                        :is="iconMap[paletteIconFor(column.field.type)]"
                        :size="14"
                      />
                      {{ paletteLabelFor(column.field.type) }}
                    </span>
                    <button
                      type="button"
                      class="form-builder-field-delete"
                      title="Remove field"
                      @click.stop="removeField(rowIndex, colIndex)"
                    >
                      <IconTrash :size="16" />
                    </button>
                  </header>
                  <div class="form-builder-field-preview">
                    <FormFieldInputInternal
                      :field="column.field"
                      :model-value="previewValueFor(column.field)"
                      :readonly="true"
                    />
                  </div>
                </article>

                <!-- Drop zone: right of last column (only if row has <3 cols) -->
                <div
                  v-show="
                    dragState
                      && colIndex === row.columns.length - 1
                      && row.columns.length < 3
                      && !(dragState.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                  "
                  class="form-builder-dropzone form-builder-dropzone-col"
                  @drop.prevent="onDropRightOfColumn(rowIndex)"
                  @dragover.prevent
                  @dragenter.prevent="onZoneEnter"
                  @dragleave="onZoneLeave"
                >
                  <span>Drop</span>
                </div>
              </div>
            </div>

            <!-- Drop zone: below this row -->
            <div
              v-show="
                dragState
                  && !(dragState.kind === 'field' && dragState.rowIndex === rowIndex && row.columns.length === 1)
                  && !(dragState.kind === 'field' && dragState.rowIndex === rowIndex + 1 && schemaModel.rows[rowIndex + 1]?.columns.length === 1)
              "
              class="form-builder-dropzone form-builder-dropzone-row"
              @drop.prevent="onDropAboveRow(rowIndex + 1)"
              @dragover.prevent
              @dragenter.prevent="onZoneEnter"
              @dragleave="onZoneLeave"
            >
              <span>Drop here</span>
            </div>
          </template>
        </div>
      </section>

      <!-- ░░░░ PROPERTY PANEL ░░░░ -->
      <aside
        class="form-builder-properties"
        aria-label="Field properties"
      >
        <div class="form-builder-properties-header">
          <IconList :size="18" />
          <h3>Properties</h3>
        </div>

        <div
          v-if="!selectedField"
          class="form-builder-properties-empty"
        >
          <p>Select a field on the canvas to edit its properties.</p>
        </div>

        <div
          v-else
          class="form-builder-properties-form"
        >
          <label class="form-builder-prop">
            <span class="form-builder-prop-label">Label</span>
            <input
              v-model="selectedField.label"
              type="text"
              class="form-builder-prop-input"
              placeholder="Operator"
              @input="onLabelInput"
            >
          </label>

          <label class="form-builder-prop">
            <span class="form-builder-prop-label">Name</span>
            <input
              v-model="selectedField.name"
              type="text"
              class="form-builder-prop-input"
              placeholder="operator"
              :pattern="namePattern"
              @input="onNameInput"
            >
            <span class="form-builder-prop-hint">
              Letters, numbers, underscore. Cannot start with a number.
            </span>
          </label>

          <label
            v-if="selectedField.type !== 'checkbox'"
            class="form-builder-prop"
          >
            <span class="form-builder-prop-label">Placeholder</span>
            <input
              v-model="selectedField.placeholder"
              type="text"
              class="form-builder-prop-input"
              placeholder="Optional placeholder text"
            >
          </label>

          <!-- per-type extras -->
          <label
            v-if="selectedField.type === 'number'"
            class="form-builder-prop"
          >
            <span class="form-builder-prop-label">Unit</span>
            <input
              v-model="(selectedField as { unit: string }).unit"
              type="text"
              class="form-builder-prop-input"
              placeholder="kg, %, m, ..."
            >
          </label>

          <label
            v-if="selectedField.type === 'select'"
            class="form-builder-prop"
          >
            <span class="form-builder-prop-label">Options (one per line)</span>
            <textarea
              :value="optionsText"
              class="form-builder-prop-input form-builder-prop-textarea"
              rows="4"
              placeholder="Red&#10;Green&#10;Blue"
              @input="onOptionsInput($event)"
            />
          </label>

          <div
            v-if="selectedField.type === 'date'"
            class="form-builder-prop-row"
          >
            <label class="form-builder-prop">
              <span class="form-builder-prop-label">Type</span>
              <select
                v-model="(selectedField as { dateType: 'date' | 'datetime' | 'time' }).dateType"
                class="form-builder-prop-input"
              >
                <option value="date">
                  Date
                </option>
                <option value="datetime">
                  Date + time
                </option>
                <option value="time">
                  Time
                </option>
              </select>
            </label>
            <label class="form-builder-prop">
              <span class="form-builder-prop-label">Mode</span>
              <select
                v-model="(selectedField as { dateMode: 'single' | 'range' | 'multi' }).dateMode"
                class="form-builder-prop-input"
              >
                <option value="single">
                  Single
                </option>
                <option value="range">
                  Range
                </option>
                <option value="multi">
                  Multi
                </option>
              </select>
            </label>
          </div>

          <label class="form-builder-prop form-builder-prop-checkbox">
            <input
              v-model="selectedField.required"
              type="checkbox"
              class="form-builder-prop-checkbox-input"
            >
            <span class="form-builder-prop-label">Required</span>
          </label>
        </div>
      </aside>
    </div>

    <!-- Preview overlay -->
    <Teleport to="body">
      <div
        v-if="showPreview"
        class="form-builder-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Form preview"
        @click.self="closePreview"
        @keydown.esc="closePreview"
      >
        <div class="form-builder-overlay-card">
          <header class="form-builder-overlay-header">
            <h3>Preview · {{ schemaModel.formName || 'Untitled form' }}</h3>
            <button
              type="button"
              class="form-builder-icon-btn"
              aria-label="Close preview"
              @click="closePreview"
            >
              <IconClose :size="18" />
            </button>
          </header>
          <div class="form-builder-overlay-body">
            <FormPreview
              :schema="schemaModel"
              hide-title
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  PALETTE_ITEMS,
  type PaletteItem,
} from '../builder/palette'
import {
  camelCaseFromLabel,
  findFieldPosition,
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
  FieldType,
  FormField,
  FormSchema,
} from '../types'
import FormFieldInputInternal from './FormFieldInputInternal.vue'
import FormPreview from './FormPreview.vue'
import IconCalendar from './icons/IconCalendar.vue'
import IconCheckbox from './icons/IconCheckbox.vue'
import IconClose from './icons/IconClose.vue'
import IconDocumentEdit from './icons/IconDocumentEdit.vue'
import IconDragHandle from './icons/IconDragHandle.vue'
import IconEye from './icons/IconEye.vue'
import IconList from './icons/IconList.vue'
import IconNumber from './icons/IconNumber.vue'
import IconPalette from './icons/IconPalette.vue'
import IconPlus from './icons/IconPlus.vue'
import IconSave from './icons/IconSave.vue'
import IconSelect from './icons/IconSelect.vue'
import IconText from './icons/IconText.vue'
import IconTextarea from './icons/IconTextarea.vue'
import IconTrash from './icons/IconTrash.vue'

const props = withDefaults(
  defineProps<{
    schema?: FormSchema | null
    /** Whether the bundled "Save" button is busy. */
    isSaving?: boolean
    /** Override the Save button label. Defaults to "Save Form". */
    saveLabel?: string
    /**
     * Optional callback invoked when validation fails on save. Receives
     * a title + message + errors triple. Falls through to console.warn
     * if not supplied.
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
      manuallyNamedFieldIds.clear()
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

/* ---------- name auto-generation ---------- */

const manuallyNamedFieldIds = new Set<string>()

function onLabelInput() {
  const f = selectedField.value
  if (!f) return
  if (manuallyNamedFieldIds.has(f.id)) return
  f.name = camelCaseFromLabel(f.label)
}

function onNameInput() {
  const f = selectedField.value
  if (!f) return
  manuallyNamedFieldIds.add(f.id)
}

const namePattern = '^[a-zA-Z_][a-zA-Z0-9_]*$'

/* ---------- select options ---------- */

const optionsText = computed(() => {
  const f = selectedField.value
  if (!f || f.type !== 'select') return ''
  return ((f as { options?: string[] }).options ?? []).join('\n')
})

function onOptionsInput(event: Event) {
  const f = selectedField.value
  if (!f || f.type !== 'select') return
  const raw = (event.target as HTMLTextAreaElement).value
  const parsed = raw
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  ;(f as { options: string[] }).options = parsed
}

/* ---------- palette helpers ---------- */

const iconMap = {
  IconText,
  IconNumber,
  IconSelect,
  IconCheckbox,
  IconTextarea,
  IconCalendar,
} as const

function findPalette(type: string): PaletteItem | undefined {
  return PALETTE_ITEMS.find(p => p.type === type)
}

function paletteColorFor(type: string): string {
  return findPalette(type)?.color ?? '#7f9dbb'
}

function paletteIconFor(type: string): PaletteItem['icon'] {
  return findPalette(type)?.icon ?? 'IconText'
}

function paletteLabelFor(type: string): string {
  return findPalette(type)?.label ?? type
}

/* ---------- preview values for the field cards ---------- */

function previewValueFor(field: FormField): unknown {
  if (field.type === 'checkbox') return false
  return ''
}

/* ---------- drag-drop state (module-scoped to survive across handlers) ---------- */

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

function onPaletteDragStart(event: DragEvent, type: FieldType) {
  dragState.value = { kind: 'palette', type }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', `palette:${type}`)
  }
}

function onFieldDragStart(event: DragEvent, rowIndex: number, colIndex: number) {
  dragState.value = { kind: 'field', rowIndex, colIndex }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `field:${rowIndex}:${colIndex}`)
  }
}

function onDragEnd() {
  dragState.value = null
}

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
  dragState.value = null
  if (!ds) return

  if (ds.kind === 'palette') {
    const newRow = newRowFromPalette(ds.type)
    schemaModel.value.rows = insertRowAt(schemaModel.value.rows, rowIndex, newRow)
    selectedFieldId.value = newRow.columns[0].field.id
    return
  }

  // Moving an existing field. Pull from source, insert into a new row.
  const sourceRow = schemaModel.value.rows[ds.rowIndex]
  if (!sourceRow) return
  const movedColumn = removeColumnAt(sourceRow, ds.colIndex)
  if (!movedColumn) return
  movedColumn.colSpan = 12

  // Adjust target index if removing from above shifts the rows.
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
  // Used on the empty-canvas drop zone.
  onDropAboveRow(schemaModel.value.rows.length)
}

function insertIntoRow(targetRowIndex: number, targetColIndex: number) {
  const ds = dragState.value
  dragState.value = null
  if (!ds) return

  const targetRow = schemaModel.value.rows[targetRowIndex]
  if (!targetRow) return
  if (targetRow.columns.length >= 3) return

  if (ds.kind === 'palette') {
    const newCol = newColumnFromPalette(ds.type)
    insertColumnAt(targetRow, targetColIndex, newCol)
    selectedFieldId.value = newCol.field.id
    return
  }

  // Moving an existing field within the schema.
  const sourceRow = schemaModel.value.rows[ds.rowIndex]
  if (!sourceRow) return
  if (sourceRow === targetRow && sourceRow.columns.length === 1) return // no-op
  const moved = removeColumnAt(sourceRow, ds.colIndex)
  if (!moved) return

  // Adjust insertion index when source and target are the same row and
  // we removed a column before the insertion point.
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

function onCanvasDragEnter() {
  // Highlight handled per-zone via @dragenter.prevent on each dropzone.
}
function onCanvasDragLeave() {
  // No-op; per-zone handlers manage state.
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

function clampColSpan(span: number | undefined): number {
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

<style scoped>
.form-builder {
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: var(--form-text);
}

.form-builder-topbar {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--form-canvas-bg);
  border: 1px solid var(--form-border-strong);
  border-radius: var(--form-radius-lg);
}

.form-builder-meta {
  flex: 1 1 auto;
  min-width: 240px;
}

.form-builder-meta-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-builder-meta-label {
  color: var(--form-label);
  font-size: 12px;
}

.form-builder-meta-input {
  width: 100%;
  padding: 8px 12px;
  background: var(--form-input-bg);
  border: 1px solid var(--form-input-border);
  color: var(--form-text);
  border-radius: var(--form-radius);
  font: inherit;
  outline: none;
}

.form-builder-meta-input:focus {
  border-color: var(--form-input-border-focus);
  background: var(--form-input-bg-focus);
  box-shadow: 0 0 0 3px var(--form-focus-outline);
}

.form-builder-actions {
  display: flex;
  gap: 8px;
}

.form-builder-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border: 1px solid var(--form-border);
  border-radius: var(--form-radius);
  background: transparent;
  color: var(--form-text);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.15s ease;
}

.form-builder-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-builder-btn:hover:not(:disabled) {
  background: var(--form-card-bg-hover);
  transform: translateY(-1px);
}

.form-builder-btn-primary {
  background: var(--form-success);
  color: #000;
}

.form-builder-btn-primary:hover:not(:disabled) {
  background: var(--form-success-hover);
  color: #fff;
}

.form-builder-btn-secondary {
  background: var(--form-info);
  color: #000;
}

.form-builder-btn-secondary:hover:not(:disabled) {
  background: var(--form-info-hover);
  color: #fff;
}

.form-builder-grid {
  display: grid;
  grid-template-columns: 260px 1fr 320px;
  gap: 16px;
  align-items: stretch;
}

.form-builder-palette,
.form-builder-canvas,
.form-builder-properties {
  background: var(--form-canvas-bg);
  border: 1px solid var(--form-border-strong);
  border-radius: var(--form-radius-lg);
  padding: 16px;
  min-height: 480px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-builder-palette-header,
.form-builder-canvas-header,
.form-builder-properties-header {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--form-accent);
}

.form-builder-palette-header h3,
.form-builder-canvas-header h3,
.form-builder-properties-header h3 {
  margin: 0;
  font-size: 16px;
  color: var(--form-text);
}

.form-builder-palette-hint {
  margin: 0;
  color: var(--form-text-muted);
  font-size: 12px;
}

.form-builder-palette-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-builder-palette-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: var(--form-card-bg);
  border: 1px solid var(--form-border-soft);
  border-radius: var(--form-radius);
  cursor: grab;
  transition: background 0.15s ease, transform 0.15s ease;
}

.form-builder-palette-item:hover {
  background: var(--form-card-bg-hover);
  transform: translateY(-1px);
}

.form-builder-palette-item:active {
  cursor: grabbing;
}

.form-builder-palette-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--form-radius-pill);
  color: #000;
  flex-shrink: 0;
}

.form-builder-palette-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.form-builder-palette-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--form-text);
}

.form-builder-palette-desc {
  font-size: 12px;
  color: var(--form-text-muted);
}

.form-builder-canvas {
  min-height: 540px;
}

.form-builder-canvas-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--form-text-muted);
  border: 2px dashed var(--form-dropzone-border);
  background: var(--form-dropzone-bg);
  border-radius: var(--form-radius-lg);
  padding: 32px;
  text-align: center;
}

.form-builder-canvas-empty-title {
  margin: 0;
  font-size: 18px;
  color: var(--form-accent);
}

.form-builder-canvas-empty-hint {
  margin: 0;
  font-size: 13px;
}

.form-builder-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.form-builder-row {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 8px;
}

.form-builder-col {
  position: relative;
  min-width: 0;
  display: flex;
  align-items: stretch;
  gap: 4px;
}

.form-builder-field-card {
  flex: 1;
  background: var(--form-card-bg);
  border: 1px solid var(--form-border-soft);
  border-radius: var(--form-radius);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
  min-width: 0;
}

.form-builder-field-card:hover {
  border-color: var(--form-input-border-hover);
}

.form-builder-field-card--selected {
  border-color: var(--form-accent);
  background: var(--form-accent-faint);
  box-shadow: 0 0 0 1px var(--form-accent);
}

.form-builder-field-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-builder-field-drag {
  background: transparent;
  border: none;
  color: var(--form-text-muted);
  padding: 4px;
  cursor: grab;
  border-radius: var(--form-radius);
  display: inline-flex;
}

.form-builder-field-drag:active {
  cursor: grabbing;
}

.form-builder-field-drag:hover {
  color: var(--form-text);
  background: var(--form-card-bg-hover);
}

.form-builder-field-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
  color: #000;
  padding: 3px 10px;
  border-radius: var(--form-radius-pill);
}

.form-builder-field-delete {
  margin-left: auto;
  background: transparent;
  border: none;
  color: var(--form-danger);
  padding: 4px;
  cursor: pointer;
  border-radius: var(--form-radius);
  display: inline-flex;
}

.form-builder-field-delete:hover {
  background: var(--form-danger-soft);
}

.form-builder-field-preview {
  pointer-events: none;
  opacity: 0.95;
}

.form-builder-dropzone {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--form-accent);
  background: var(--form-dropzone-bg);
  border: 2px dashed var(--form-dropzone-border);
  border-radius: var(--form-radius);
  transition: background 0.15s ease, border-color 0.15s ease;
  user-select: none;
}

.form-builder-dropzone-row {
  height: 22px;
  margin: 2px 0;
}

.form-builder-dropzone-col {
  width: 30px;
  align-self: stretch;
  writing-mode: vertical-rl;
}

.form-builder-dropzone.is-active {
  background: var(--form-dropzone-bg-hover);
  border-color: var(--form-dropzone-border-hover);
}

/* property panel */
.form-builder-properties-empty {
  color: var(--form-text-muted);
  font-size: 13px;
}

.form-builder-properties-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-builder-prop {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-builder-prop-label {
  font-size: 12px;
  color: var(--form-label);
}

.form-builder-prop-input {
  padding: 8px 10px;
  background: var(--form-input-bg);
  border: 1px solid var(--form-input-border);
  color: var(--form-text);
  border-radius: var(--form-radius);
  font: inherit;
  outline: none;
}

.form-builder-prop-input:focus {
  border-color: var(--form-input-border-focus);
  background: var(--form-input-bg-focus);
}

.form-builder-prop-textarea {
  resize: vertical;
  min-height: 96px;
}

.form-builder-prop-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.form-builder-prop-checkbox {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.form-builder-prop-checkbox-input {
  width: 16px;
  height: 16px;
  accent-color: var(--form-accent);
}

.form-builder-prop-hint {
  font-size: 11px;
  color: var(--form-text-faint);
}

/* preview overlay */
.form-builder-overlay {
  position: fixed;
  inset: 0;
  background: var(--form-overlay-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.form-builder-overlay-card {
  width: 100%;
  max-width: 720px;
  max-height: 90vh;
  background: var(--form-bg-gradient);
  border: 1px solid var(--form-border);
  border-radius: var(--form-radius-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.form-builder-overlay-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--form-divider);
}

.form-builder-overlay-header h3 {
  margin: 0;
  font-size: 16px;
}

.form-builder-overlay-body {
  padding: 20px;
  overflow-y: auto;
}

.form-builder-icon-btn {
  background: transparent;
  border: none;
  color: var(--form-text);
  cursor: pointer;
  padding: 6px;
  border-radius: var(--form-radius);
  display: inline-flex;
}

.form-builder-icon-btn:hover {
  background: var(--form-card-bg-hover);
}

@media (max-width: 1024px) {
  .form-builder-grid {
    grid-template-columns: 1fr;
  }
}
</style>
