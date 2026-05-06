<template>
  <div
    class="form-field"
    :class="{ 'form-field--error': hasError, 'form-field--readonly': readonly }"
  >
    <label
      v-if="!isCheckbox"
      :for="inputId"
      class="form-field-label"
    >
      {{ field.label }}
      <span
        v-if="field.required && !readonly"
        class="form-field-required"
        aria-hidden="true"
      >*</span>
    </label>

    <!-- text -->
    <input
      v-if="field.type === 'text'"
      :id="inputId"
      type="text"
      class="form-field-input"
      :value="modelValue ?? ''"
      :placeholder="field.placeholder"
      :readonly="readonly"
      :aria-invalid="hasError || undefined"
      :aria-describedby="hasError ? errorId : undefined"
      @input="onTextInput"
    >

    <!-- number -->
    <div
      v-else-if="field.type === 'number'"
      class="form-field-number-wrapper"
    >
      <input
        :id="inputId"
        type="number"
        class="form-field-input"
        :value="modelValue ?? ''"
        :placeholder="field.placeholder"
        :readonly="readonly"
        :aria-invalid="hasError || undefined"
        :aria-describedby="hasError ? errorId : undefined"
        @input="onNumberInput"
      >
      <span
        v-if="numberUnit"
        class="form-field-unit"
        aria-hidden="true"
      >{{ numberUnit }}</span>
    </div>

    <!-- textarea -->
    <textarea
      v-else-if="field.type === 'textarea'"
      :id="inputId"
      class="form-field-input form-field-textarea"
      :value="(modelValue as string | number | null | undefined) ?? ''"
      :placeholder="field.placeholder"
      :readonly="readonly"
      :rows="3"
      :aria-invalid="hasError || undefined"
      :aria-describedby="hasError ? errorId : undefined"
      @input="onTextareaInput"
    />

    <!-- select -->
    <select
      v-else-if="field.type === 'select'"
      :id="inputId"
      class="form-field-input form-field-select"
      :value="modelValue ?? ''"
      :disabled="readonly"
      :aria-invalid="hasError || undefined"
      :aria-describedby="hasError ? errorId : undefined"
      @change="onSelectChange"
    >
      <option
        value=""
        disabled
      >
        {{ field.placeholder || '— choose —' }}
      </option>
      <option
        v-for="opt in selectOptions"
        :key="opt"
        :value="opt"
      >
        {{ opt }}
      </option>
    </select>

    <!-- checkbox -->
    <label
      v-else-if="field.type === 'checkbox'"
      :for="inputId"
      class="form-field-checkbox-row"
    >
      <input
        :id="inputId"
        type="checkbox"
        class="form-field-checkbox"
        :checked="!!modelValue"
        :disabled="readonly"
        :aria-invalid="hasError || undefined"
        :aria-describedby="hasError ? errorId : undefined"
        @change="onCheckboxChange"
      >
      <span class="form-field-checkbox-label">
        {{ field.label }}
        <span
          v-if="field.required && !readonly"
          class="form-field-required"
          aria-hidden="true"
        >*</span>
      </span>
    </label>

    <!-- date / datetime / time -->
    <input
      v-else-if="field.type === 'date'"
      :id="inputId"
      :type="dateInputType"
      class="form-field-input"
      :value="(modelValue as string | null | undefined) ?? ''"
      :readonly="readonly"
      :aria-invalid="hasError || undefined"
      :aria-describedby="hasError ? errorId : undefined"
      @input="onDateInput"
    >

    <!-- unknown field type — quietly render nothing extra; the parent
         will have logged a console.warn already. -->

    <p
      v-if="hasError && errorMessage"
      :id="errorId"
      class="form-field-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type {
  DateField,
  FormField,
  NumberField,
  SelectField,
} from '../types'

const props = withDefaults(
  defineProps<{
    field: FormField
    modelValue: unknown
    readonly?: boolean
    hasError?: boolean
    errorMessage?: string
  }>(),
  {
    readonly: false,
    hasError: false,
    errorMessage: '',
  },
)

const emit = defineEmits<{
  (event: 'update:modelValue', value: unknown): void
}>()

const isCheckbox = computed(() => props.field.type === 'checkbox')

const inputId = computed(() => `form-field-${props.field.id}`)
const errorId = computed(() => `form-field-${props.field.id}-error`)

const numberUnit = computed(() => (props.field as NumberField).unit ?? '')

const selectOptions = computed(() => (props.field as SelectField).options ?? [])

const dateInputType = computed<'date' | 'datetime-local' | 'time'>(() => {
  const f = props.field as DateField
  if (f.dateType === 'time') return 'time'
  if (f.dateType === 'datetime') return 'datetime-local'
  return 'date'
})

function onTextInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}

function onTextareaInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}

function onNumberInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  if (raw === '') {
    emit('update:modelValue', '')
    return
  }
  const n = Number(raw)
  emit('update:modelValue', Number.isNaN(n) ? raw : n)
}

function onSelectChange(event: Event) {
  emit('update:modelValue', (event.target as HTMLSelectElement).value)
}

function onCheckboxChange(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).checked)
}

function onDateInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.form-field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--form-label);
}

.form-field-required {
  color: var(--form-danger);
  margin-inline-start: 2px;
}

.form-field-input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  background: var(--form-input-bg);
  color: var(--form-text);
  border: 1px solid var(--form-input-border);
  border-radius: var(--form-radius);
  font: inherit;
  font-family: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
  outline: none;
}

.form-field-input::placeholder {
  color: var(--form-text-faint);
}

.form-field-input:hover:not(:disabled):not([readonly]) {
  border-color: var(--form-input-border-hover);
}

.form-field-input:focus {
  border-color: var(--form-input-border-focus);
  background: var(--form-input-bg-focus);
  box-shadow: 0 0 0 3px var(--form-focus-outline);
}

.form-field-input:disabled,
.form-field-input[readonly] {
  cursor: not-allowed;
  opacity: 0.85;
}

.form-field-textarea {
  resize: vertical;
  min-height: 84px;
}

.form-field-select {
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%),
    linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-position: calc(100% - 18px) 50%, calc(100% - 13px) 50%;
  background-size: 5px 5px, 5px 5px;
  background-repeat: no-repeat;
  padding-inline-end: 36px;
  color: var(--form-text);
}

.form-field-select option {
  background: #1c2129;
  color: white;
}

.form-field-number-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.form-field-unit {
  position: absolute;
  inset-inline-end: 12px;
  color: var(--form-accent);
  font-size: 13px;
  font-weight: 500;
  pointer-events: none;
}

.form-field-checkbox-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  cursor: pointer;
  user-select: none;
}

.form-field--readonly .form-field-checkbox-row {
  cursor: default;
}

.form-field-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--form-accent);
  cursor: inherit;
  flex-shrink: 0;
}

.form-field-checkbox-label {
  color: var(--form-text);
  font-size: 14px;
}

.form-field--error .form-field-input {
  border-color: var(--form-danger);
  box-shadow: 0 0 0 3px rgba(220, 20, 60, 0.18);
}

.form-field-error {
  margin: 0;
  color: var(--form-danger);
  font-size: 12px;
}
</style>
