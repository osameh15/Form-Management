<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import FormProgress from './FormProgress.vue'
import { useFormManagement } from '../composables/useFormManagement'
import type { FormSchema, ListFormsFilter } from '../types'

const props = withDefaults(
  defineProps<{
    heading?: string
    description?: string
    filter?: ListFormsFilter
  }>(),
  {
    heading: 'Load existing form',
    description: '',
    filter: () => ({}) as ListFormsFilter,
  },
)

const emit = defineEmits<{
  (event: 'load', form: FormSchema): void
  (event: 'cancel'): void
  (event: 'update:filter', filter: ListFormsFilter): void
}>()

const fm = useFormManagement()
const hasAdapter = computed(() => fm.hasAdapter())

const filter = ref<ListFormsFilter>({ ...props.filter })
const forms = ref<FormSchema[]>([])
const selectedFormId = ref<string | null>(null)
const isLoading = ref(false)

const formOptions = computed(() =>
  forms.value.map(f => ({
    title: f.formName || '(untitled)',
    subtitle: countFields(f) === 1 ? '1 field' : `${countFields(f)} fields`,
    value: f.formId,
  })),
)

function countFields(form: FormSchema): number {
  return (form.rows ?? []).reduce((s, r) => s + (r.columns?.length ?? 0), 0)
}

watch(
  () => props.filter,
  (next) => {
    filter.value = { ...next }
  },
  { deep: true },
)

watch(
  filter,
  () => {
    void reload()
  },
  { deep: true },
)

function updateFilter(patch: Record<string, unknown>) {
  filter.value = { ...filter.value, ...patch }
  emit('update:filter', filter.value)
}

async function reload() {
  if (!hasAdapter.value) return
  isLoading.value = true
  try {
    forms.value = await fm.listForms(filter.value)
  }
  finally {
    isLoading.value = false
  }
}

async function onLoad() {
  const id = selectedFormId.value
  if (!id) return
  const found = forms.value.find(f => f.formId === id)
  if (found) {
    emit('load', found)
    return
  }
  if (!hasAdapter.value) return
  const loaded = await fm.loadForm(id)
  emit('load', loaded)
}

onMounted(() => {
  void reload()
})

defineExpose({ reload, filter, selectedFormId })
</script>

<template>
  <v-card
    variant="outlined"
    rounded="lg"
    class="form-loader"
  >
    <div class="form-loader__header">
      <div>
        <h3>{{ heading }}</h3>
        <p
          v-if="description"
          class="form-loader__description"
        >
          {{ description }}
        </p>
      </div>
      <v-btn
        icon="mdi-refresh"
        variant="text"
        size="small"
        :disabled="isLoading"
        :class="{ 'form-loader__spin': isLoading }"
        aria-label="Refresh"
        @click="reload"
      />
    </div>

    <slot
      name="filters"
      :filter="filter"
      :update="updateFilter"
    />

    <div
      v-if="isLoading"
      class="form-loader__loading"
    >
      <FormProgress
        :size="48"
        label="Loading forms…"
      />
    </div>

    <div
      v-else-if="!forms.length && hasAdapter"
      class="form-loader__empty"
    >
      <v-icon
        icon="mdi-folder-open-outline"
        size="36"
        color="grey"
      />
      <p>No saved forms match this filter.</p>
    </div>

    <v-select
      v-else
      v-model="selectedFormId"
      :items="formOptions"
      label="Form"
      placeholder="— choose —"
      variant="outlined"
      density="comfortable"
      :disabled="!hasAdapter"
      hide-details="auto"
      item-title="title"
      item-value="value"
      class="form-loader__select"
    >
      <template #item="{ props: itemProps, item }">
        <v-list-item v-bind="itemProps">
          <template #prepend>
            <v-icon
              color="primary"
              icon="mdi-file-document-outline"
            />
          </template>
          <v-list-item-subtitle>{{ item.raw.subtitle }}</v-list-item-subtitle>
        </v-list-item>
      </template>
    </v-select>

    <div class="form-loader__actions">
      <v-btn
        variant="text"
        @click="emit('cancel')"
      >
        Cancel
      </v-btn>
      <v-btn
        color="primary"
        variant="elevated"
        prepend-icon="mdi-folder-open"
        :disabled="!selectedFormId"
        @click="onLoad"
      >
        Load
      </v-btn>
    </div>

    <v-alert
      v-if="!hasAdapter"
      type="warning"
      variant="tonal"
      density="compact"
      class="form-loader__warning"
    >
      No <code>FormStorageAdapter</code> is registered.
    </v-alert>
  </v-card>
</template>

<style scoped>
.form-loader {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  max-width: 640px;
}

.form-loader__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.form-loader__header h3 {
  margin: 0 0 2px;
  font-size: 16px;
  font-weight: 600;
}

.form-loader__description {
  margin: 0;
  opacity: 0.65;
  font-size: 13px;
}

.form-loader__spin {
  animation: form-loader-spin 0.9s linear infinite;
}

@keyframes form-loader-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.form-loader__loading,
.form-loader__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px 0;
}

.form-loader__empty p {
  margin: 0;
  opacity: 0.7;
  font-size: 13px;
}

.form-loader__actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.form-loader__warning :deep(code) {
  background: rgba(var(--v-theme-on-surface), 0.08);
  padding: 1px 6px;
  border-radius: 4px;
}
</style>
