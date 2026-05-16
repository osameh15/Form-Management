<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { isSupportedFieldType } from '../schema/defaults'
import FormFieldInputInternal from './FormFieldInputInternal.vue'
import type {
  FormDensity,
  FormField,
  FormSchema,
  FormSubmission,
  FormValues,
} from '../types'

const slots = useSlots()
const hasDateSlot = computed(() => !!slots['date-field'])
const noop = () => {}

const props = withDefaults(
  defineProps<{
    /** The form definition. */
    schema: FormSchema | null
    /** Either a `FormSubmission` (with `.values`) or a bare values object. */
    submission?: FormSubmission | FormValues | null
    /** When true, the formName is omitted at the top of the rendered output. */
    hideTitle?: boolean
    /** Density forwarded to all rendered Vuetify form primitives. */
    density?: FormDensity
  }>(),
  {
    submission: null,
    hideTitle: false,
    density: 'comfortable',
  },
)

const values = computed<FormValues>(() => {
  if (!props.submission) return {}
  if (typeof props.submission === 'object' && 'values' in props.submission) {
    return (props.submission as FormSubmission).values ?? {}
  }
  return props.submission as FormValues
})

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
            `[nuxt-form-management] FormPreview: skipping unknown field type "${c.field.type}" (name: "${c.field.name}").`,
          )
          return false
        }
        return true
      }),
    }))
    .filter(row => row.columns.length > 0)
})

function resolveValue(field: FormField) {
  const v = values.value[field.name]
  if (field.type === 'checkbox') {
    if (v === 1 || v === '1' || v === true) return true
    if (v === 0 || v === '0' || v === false) return false
    return false
  }
  return v ?? ''
}

function colSpanToCols(span: number | undefined): number {
  const n = Number(span)
  if (!Number.isFinite(n) || n < 1) return 12
  if (n > 12) return 12
  return Math.round(n)
}
</script>

<template>
  <div class="form-preview">
    <h2
      v-if="!hideTitle && schema?.formName"
      class="form-preview__title"
    >
      {{ schema.formName }}
    </h2>

    <div
      v-if="!visibleRows.length"
      class="form-preview__empty"
    >
      <slot name="empty">
        <v-alert
          type="info"
          variant="tonal"
          density="comfortable"
          text="No fields to preview."
        />
      </slot>
    </div>

    <v-row
      v-for="row in visibleRows"
      :key="row.id"
      no-gutters
      class="form-preview__row"
    >
      <v-col
        v-for="column in row.columns"
        :key="column.id"
        cols="12"
        :md="colSpanToCols(column.colSpan)"
        class="form-preview__col"
      >
        <slot
          v-if="column.field.type === 'date' && hasDateSlot"
          name="date-field"
          :field="column.field"
          :model-value="resolveValue(column.field)"
          :on-update="noop"
          :readonly="true"
          :has-error="false"
        />
        <FormFieldInputInternal
          v-else
          :field="column.field"
          :model-value="resolveValue(column.field)"
          :readonly="true"
          :preview="true"
          :density="density"
        />
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.form-preview {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-preview__title {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 600;
}

.form-preview__col {
  min-width: 0;
  padding: 6px;
}

.form-preview__empty {
  padding: 24px 0;
}
</style>
