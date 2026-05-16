<script setup lang="ts">
import { computed } from 'vue'
import type {
  CalendarSystem,
  DateField,
  FormDensity,
  FormField,
  NumberField,
  SelectField,
} from '../types'
import FormDatePicker from './FormDatePicker.vue'

interface Props {
  field: FormField
  modelValue?: unknown
  readonly?: boolean
  hasError?: boolean
  errorMessages?: string | string[]
  density?: FormDensity
  /** When true, FormPreview / FormBuilder context — also marks Vuetify inputs as readonly. */
  preview?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  readonly: false,
  hasError: false,
  errorMessages: () => [],
  density: 'comfortable',
  preview: false,
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: unknown): void
}>()

const isLocked = computed(() => props.readonly || props.preview)
const labelWithRequired = computed(() => props.field.label)

const checkboxBool = computed({
  get(): boolean {
    const v = props.modelValue
    if (typeof v === 'boolean') return v
    if (v === 1 || v === '1' || v === 'true') return true
    return false
  },
  set(v: boolean) {
    emit('update:modelValue', v)
  },
})

const numberModel = computed({
  get(): number | string {
    const v = props.modelValue
    if (typeof v === 'number') return v
    if (typeof v === 'string' && v.length > 0 && !Number.isNaN(Number(v))) return v
    return ''
  },
  set(v: number | string) {
    if (v === '' || v == null) {
      emit('update:modelValue', null)
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    emit('update:modelValue', Number.isNaN(n) ? v : n)
  },
})

function update(v: unknown) {
  emit('update:modelValue', v)
}

const numberField = computed(() => props.field as NumberField)
const selectField = computed(() => props.field as SelectField)
const dateField = computed(() => props.field as DateField)
const dateCalendar = computed<CalendarSystem>(() => dateField.value.calendar ?? 'gregorian')
const isKnownType = computed(() =>
  ['text', 'number', 'select', 'checkbox', 'textarea', 'date'].includes(props.field.type),
)

const dateModelValue = computed(() => {
  const v = props.modelValue
  if (v == null) return null
  if (Array.isArray(v)) return v as string[]
  if (typeof v === 'string') return v
  return null
})
</script>

<template>
  <template v-if="field.type === 'text'">
    <v-text-field
      :model-value="modelValue as string"
      :label="labelWithRequired"
      :placeholder="field.placeholder"
      :required="field.required"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      variant="outlined"
      hide-details="auto"
      @update:model-value="update"
    />
  </template>

  <template v-else-if="field.type === 'number'">
    <v-text-field
      v-model="numberModel"
      type="number"
      :label="labelWithRequired"
      :placeholder="field.placeholder"
      :required="field.required"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      :suffix="numberField.unit"
      variant="outlined"
      hide-details="auto"
    />
  </template>

  <template v-else-if="field.type === 'select'">
    <v-select
      :model-value="modelValue"
      :items="selectField.options"
      :label="labelWithRequired"
      :placeholder="field.placeholder"
      :required="field.required"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      variant="outlined"
      hide-details="auto"
      @update:model-value="update"
    />
  </template>

  <template v-else-if="field.type === 'checkbox'">
    <v-checkbox
      v-model="checkboxBool"
      :label="labelWithRequired"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      hide-details="auto"
    />
  </template>

  <template v-else-if="field.type === 'textarea'">
    <v-textarea
      :model-value="modelValue as string"
      :label="labelWithRequired"
      :placeholder="field.placeholder"
      :required="field.required"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      variant="outlined"
      auto-grow
      rows="3"
      max-rows="8"
      hide-details="auto"
      @update:model-value="update"
    />
  </template>

  <template v-else-if="field.type === 'date'">
    <FormDatePicker
      :model-value="dateModelValue"
      :calendar="dateCalendar"
      :date-type="dateField.dateType"
      :date-mode="dateField.dateMode"
      :label="labelWithRequired"
      :placeholder="field.placeholder"
      :required="field.required"
      :readonly="isLocked"
      :error="hasError"
      :error-messages="errorMessages"
      :density="density"
      @update:model-value="update"
    />
  </template>

  <template v-else-if="!isKnownType">
    <v-alert
      type="warning"
      variant="tonal"
      density="comfortable"
      :title="`Unknown field type: ${field.type}`"
      :text="`This field (${field.name || field.id}) was created with a schema version this renderer doesn't fully understand. It has been skipped.`"
    />
  </template>
</template>
