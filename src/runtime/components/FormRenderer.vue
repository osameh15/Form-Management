<template>
  <form
    class="form-renderer"
    novalidate
    @submit.prevent="onSubmit"
  >
    <h2
      v-if="!hideTitle && schema?.formName"
      class="form-renderer-title"
    >
      {{ schema.formName }}
    </h2>

    <div
      v-if="!visibleRows.length"
      class="form-renderer-empty"
    >
      <slot name="empty">
        <p>This form has no fields yet.</p>
      </slot>
    </div>

    <div
      v-for="row in visibleRows"
      :key="row.id"
      class="form-renderer-row"
    >
      <div
        v-for="column in row.columns"
        :key="column.id"
        class="form-renderer-col"
        :style="{ gridColumn: `span ${clampColSpan(column.colSpan)}` }"
      >
        <slot
          v-if="column.field.type === 'date' && hasDateSlot"
          name="date-field"
          :field="column.field"
          :model-value="values[column.field.name]"
          :on-update="(v: unknown) => onFieldUpdate(column.field, v)"
          :readonly="readonly"
          :has-error="!!fieldErrors[column.field.name]"
        />
        <FormFieldInputInternal
          v-else
          :ref="el => registerFieldRef(column.field.name, el as ComponentPublicInstance | null)"
          :field="column.field"
          :model-value="values[column.field.name]"
          :readonly="readonly"
          :has-error="!!fieldErrors[column.field.name]"
          :error-message="fieldErrors[column.field.name]"
          @update:model-value="onFieldUpdate(column.field, $event)"
        />
      </div>
    </div>

    <div
      v-if="!readonly && !hideActions"
      class="form-renderer-actions"
    >
      <slot
        name="actions"
        :submit="onSubmit"
        :reset="resetValues"
        :is-submitting="isSubmitting"
      >
        <button
          type="submit"
          class="form-renderer-btn form-renderer-btn-primary"
          :disabled="isSubmitting"
        >
          {{ submitLabel }}
        </button>
      </slot>
    </div>
  </form>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  reactive,
  ref,
  useSlots,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import { isSupportedFieldType } from '../schema/defaults'
import { validateSubmission } from '../schema/validate'
import FormFieldInputInternal from './FormFieldInputInternal.vue'
import type {
  FormField,
  FormSchema,
  FormSubmission,
  FormValues,
  SubmissionError,
} from '../types'

const props = withDefaults(
  defineProps<{
    schema: FormSchema | null
    /** Initial values, either as a `FormSubmission` or a bare values object. */
    initialSubmission?: FormSubmission | FormValues | null
    /** When true, the renderer is non-interactive (acts like FormPreview). */
    readonly?: boolean
    /** Hide the bundled Submit button (consumers can render their own). */
    hideActions?: boolean
    /** Label for the bundled Submit button. */
    submitLabel?: string
    /** Hide the formName at the top of the rendered output. */
    hideTitle?: boolean
    /**
     * Optional callback invoked with the warning summary built from the
     * SubmissionError list. Defaults to `console.warn`. The form-management
     * module wires this to the configured `notify()` integration.
     */
    onValidationFailure?: (
      title: string,
      message: string,
      errors: SubmissionError[],
    ) => void
  }>(),
  {
    initialSubmission: null,
    readonly: false,
    hideActions: false,
    submitLabel: 'Submit',
    hideTitle: false,
    onValidationFailure: undefined,
  },
)

const emit = defineEmits<{
  (event: 'update:submission' | 'submit', values: FormValues): void
  (event: 'validation-failure', errors: SubmissionError[]): void
}>()

const slots = useSlots()
const hasDateSlot = computed(() => !!slots['date-field'])

const values = reactive<FormValues>({})
const fieldErrors = reactive<Record<string, string>>({})
const fieldRefs = new Map<string, ComponentPublicInstance | null>()
const isSubmitting = ref(false)

function registerFieldRef(name: string, el: ComponentPublicInstance | null) {
  if (el) fieldRefs.set(name, el)
  else fieldRefs.delete(name)
}

const visibleRows = computed(() => {
  if (!props.schema?.rows?.length) return []
  return props.schema.rows
    .map(row => ({
      ...row,
      columns: (row.columns ?? []).filter((c) => {
        if (!c?.field) return false
        if (typeof c.field.type !== 'string') return false
        if (!isSupportedFieldType(c.field.type)) {
          console.warn(
            `[nuxt-form-management] FormRenderer: skipping unknown field type "${c.field.type}" (name: "${c.field.name}").`,
          )
          return false
        }
        return true
      }),
    }))
    .filter(row => row.columns.length > 0)
})

const allRenderedFields = computed<FormField[]>(() =>
  visibleRows.value.flatMap(r => r.columns.map(c => c.field)),
)

function defaultFor(field: FormField) {
  if (field.type === 'checkbox') return false
  return ''
}

function coerceForField(field: FormField, raw: unknown): unknown {
  if (raw === null || raw === undefined || raw === '') {
    return defaultFor(field)
  }
  if (field.type === 'checkbox') {
    if (raw === 1 || raw === '1' || raw === true) return true
    if (raw === 0 || raw === '0' || raw === false) return false
    return false
  }
  if (field.type === 'number') {
    if (typeof raw === 'number') return raw
    const n = Number(raw)
    return Number.isNaN(n) ? raw : n
  }
  return raw
}

function readInitial(): FormValues {
  if (!props.initialSubmission) return {}
  if (typeof props.initialSubmission === 'object' && 'values' in props.initialSubmission) {
    return (props.initialSubmission as FormSubmission).values ?? {}
  }
  return props.initialSubmission as FormValues
}

function applyInitial() {
  const init = readInitial()
  for (const f of allRenderedFields.value) {
    values[f.name] = coerceForField(f, init[f.name])
  }
}

function clearReactiveRecord(obj: Record<string, unknown>) {
  for (const k of Object.keys(obj)) {
    Reflect.deleteProperty(obj, k)
  }
}

watch(
  () => [props.schema, props.initialSubmission] as const,
  () => {
    // Clear current state then reapply.
    clearReactiveRecord(values)
    clearReactiveRecord(fieldErrors)
    applyInitial()
  },
  { immediate: true, deep: false },
)

function onFieldUpdate(field: FormField, raw: unknown) {
  values[field.name] = coerceForField(field, raw)
  if (fieldErrors[field.name]) {
    Reflect.deleteProperty(fieldErrors, field.name)
  }
  emit('update:submission', { ...values })
}

function buildErrorMap(errors: SubmissionError[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const e of errors) {
    if (e.reason === 'required-missing') {
      map[e.fieldName] = `${e.fieldLabel} is required`
    }
  }
  return map
}

function buildValidationMessage(errors: SubmissionError[]): string {
  const labels = errors.map(e => e.fieldLabel || e.fieldName)
  const head = labels.slice(0, 3).join(', ')
  const more = labels.length > 3 ? ` and ${labels.length - 3} more` : ''
  return `Please fill all required fields: ${head}${more}`
}

async function focusFirstError(errors: SubmissionError[]) {
  if (!errors.length) return
  await nextTick()
  const first = errors[0]
  const inst = fieldRefs.get(first.fieldName)
  if (!inst) return
  const root = (inst as unknown as { $el?: HTMLElement }).$el
  if (root && typeof root.scrollIntoView === 'function') {
    root.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const focusable = root?.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    'input, select, textarea',
  )
  focusable?.focus()
}

function onSubmit() {
  if (!props.schema || props.readonly) return
  clearReactiveRecord(fieldErrors)

  const result = validateSubmission(props.schema, { values: { ...values } })
  if (!result.valid) {
    const map = buildErrorMap(result.errors)
    Object.assign(fieldErrors, map)
    const title = 'Validation Error'
    const message = buildValidationMessage(result.errors)
    if (props.onValidationFailure) {
      props.onValidationFailure(title, message, result.errors)
    }
    else if (typeof console !== 'undefined') {
      console.warn(`[nuxt-form-management] ${title}: ${message}`)
    }
    emit('validation-failure', result.errors)
    void focusFirstError(result.errors)
    return
  }
  isSubmitting.value = true
  try {
    emit('submit', { ...values })
  }
  finally {
    isSubmitting.value = false
  }
}

function resetValues() {
  applyInitial()
  clearReactiveRecord(fieldErrors)
}

defineExpose({ submit: onSubmit, reset: resetValues, values })

function clampColSpan(span: number | undefined): number {
  const n = Number(span)
  if (!Number.isFinite(n) || n < 1) return 12
  if (n > 12) return 12
  return Math.round(n)
}
</script>

<style scoped>
.form-renderer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  color: var(--form-text);
}

.form-renderer-title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
}

.form-renderer-row {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
}

.form-renderer-col {
  min-width: 0;
}

.form-renderer-empty {
  padding: 24px 0;
  color: var(--form-text-muted);
  text-align: center;
}

.form-renderer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid var(--form-divider);
}

.form-renderer-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 18px;
  border-radius: var(--form-radius);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid var(--form-border);
  background: transparent;
  color: var(--form-text);
  transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.form-renderer-btn:hover:not(:disabled) {
  background: var(--form-card-bg-hover);
  transform: translateY(-1px);
  box-shadow: var(--form-shadow);
}

.form-renderer-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-renderer-btn-primary {
  background: var(--form-success);
  color: #000;
  border-color: var(--form-border);
}

.form-renderer-btn-primary:hover:not(:disabled) {
  background: var(--form-success-hover);
  color: #fff;
}

@media (max-width: 600px) {
  .form-renderer-row {
    grid-template-columns: 1fr;
  }
  .form-renderer-col {
    grid-column: 1 / -1 !important;
  }
}
</style>
