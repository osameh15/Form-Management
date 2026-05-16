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
import { notify } from '../composables/useFormManagement'
import FormFieldInputInternal from './FormFieldInputInternal.vue'
import type {
  FormDensity,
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
    /** Density forwarded to all rendered Vuetify form primitives. */
    density?: FormDensity
    /**
     * Optional callback invoked with the warning summary built from the
     * SubmissionError list. Defaults to `console.warn` via `notify()`.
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
    density: 'comfortable',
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

function colSpanToCols(span: number | undefined): number {
  const n = Number(span)
  if (!Number.isFinite(n) || n < 1) return 12
  if (n > 12) return 12
  return Math.round(n)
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
    else {
      notify('warning', title, message)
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
</script>

<template>
  <v-form
    class="form-renderer"
    novalidate
    @submit.prevent="onSubmit"
  >
    <h2
      v-if="!hideTitle && schema?.formName"
      class="form-renderer__title"
    >
      {{ schema.formName }}
    </h2>

    <div
      v-if="!visibleRows.length"
      class="form-renderer__empty"
    >
      <slot name="empty">
        <v-alert
          type="info"
          variant="tonal"
          density="comfortable"
          text="This form has no fields yet."
        />
      </slot>
    </div>

    <v-row
      v-for="row in visibleRows"
      :key="row.id"
      no-gutters
      class="form-renderer__row"
    >
      <v-col
        v-for="column in row.columns"
        :key="column.id"
        cols="12"
        :md="colSpanToCols(column.colSpan)"
        class="form-renderer__col"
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
          :error-messages="fieldErrors[column.field.name]"
          :density="density"
          @update:model-value="onFieldUpdate(column.field, $event)"
        />
      </v-col>
    </v-row>

    <div
      v-if="!readonly && !hideActions"
      class="form-renderer__actions"
    >
      <slot
        name="actions"
        :submit="onSubmit"
        :reset="resetValues"
        :is-submitting="isSubmitting"
      >
        <v-btn
          variant="text"
          @click="resetValues"
        >
          Reset
        </v-btn>
        <v-btn
          type="submit"
          color="primary"
          variant="elevated"
          prepend-icon="mdi-send"
          :loading="isSubmitting"
        >
          {{ submitLabel }}
        </v-btn>
      </slot>
    </div>
  </v-form>
</template>

<style scoped>
.form-renderer {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-renderer__title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
}

.form-renderer__col {
  min-width: 0;
  padding: 6px;
}

.form-renderer__empty {
  padding: 24px 0;
}

.form-renderer__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 8px;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}
</style>
