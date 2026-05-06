<template>
  <section class="form-loader">
    <header class="form-loader-header">
      <div>
        <h3>{{ heading }}</h3>
        <p
          v-if="description"
          class="form-loader-description"
        >
          {{ description }}
        </p>
      </div>
      <button
        type="button"
        class="form-loader-icon-btn"
        :disabled="isLoading"
        aria-label="Refresh"
        @click="reload"
      >
        <IconRefresh :size="18" />
      </button>
    </header>

    <slot
      name="filters"
      :filter="filter"
      :update="updateFilter"
    />

    <div class="form-loader-form-row">
      <label class="form-loader-field">
        <span class="form-loader-field-label">Form</span>
        <select
          v-model="selectedFormId"
          class="form-loader-select"
          :disabled="!hasAdapter || isLoading"
        >
          <option value="">
            {{ isLoading ? 'Loading...' : '— choose —' }}
          </option>
          <option
            v-for="form in forms"
            :key="form.formId"
            :value="form.formId"
          >
            {{ form.formName || '(untitled)' }}
          </option>
        </select>
      </label>
    </div>

    <div class="form-loader-actions">
      <button
        type="button"
        class="form-loader-btn form-loader-btn-secondary"
        @click="emit('cancel')"
      >
        Cancel
      </button>
      <button
        type="button"
        class="form-loader-btn form-loader-btn-primary"
        :disabled="!selectedFormId"
        @click="onLoad"
      >
        <IconFolderOpen :size="16" />
        Load
      </button>
    </div>

    <p
      v-if="!hasAdapter"
      class="form-loader-warning"
    >
      No <code>FormStorageAdapter</code> is registered.
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import IconFolderOpen from './icons/IconFolderOpen.vue'
import IconRefresh from './icons/IconRefresh.vue'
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
const selectedFormId = ref('')
const isLoading = ref(false)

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
  // Prefer a deep load if the adapter exposes more detail than the list view.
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

<style scoped>
.form-loader {
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: var(--form-canvas-bg);
  border: 1px solid var(--form-border-strong);
  border-radius: var(--form-radius-lg);
  padding: 20px;
  color: var(--form-text);
  max-width: 640px;
}

.form-loader-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.form-loader-header h3 {
  margin: 0 0 2px;
  font-size: 16px;
}

.form-loader-description {
  margin: 0;
  color: var(--form-text-muted);
  font-size: 13px;
}

.form-loader-form-row {
  display: flex;
  gap: 12px;
}

.form-loader-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-loader-field-label {
  color: var(--form-label);
  font-size: 12px;
}

.form-loader-select {
  padding: 9px 12px;
  background: var(--form-input-bg);
  border: 1px solid var(--form-input-border);
  color: var(--form-text);
  border-radius: var(--form-radius);
  font: inherit;
  outline: none;
  width: 100%;
}

.form-loader-select:focus {
  border-color: var(--form-input-border-focus);
  background: var(--form-input-bg-focus);
  box-shadow: 0 0 0 3px var(--form-focus-outline);
}

.form-loader-select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-loader-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.form-loader-btn {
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
}

.form-loader-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-loader-btn:hover:not(:disabled) {
  background: var(--form-card-bg-hover);
}

.form-loader-btn-primary {
  background: var(--form-success);
  color: #000;
}

.form-loader-btn-primary:hover:not(:disabled) {
  background: var(--form-success-hover);
  color: #fff;
}

.form-loader-icon-btn {
  background: transparent;
  border: none;
  color: var(--form-text-muted);
  padding: 6px;
  border-radius: var(--form-radius);
  cursor: pointer;
  display: inline-flex;
}

.form-loader-icon-btn:hover:not(:disabled) {
  color: var(--form-accent);
  background: var(--form-card-bg-hover);
}

.form-loader-icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-loader-warning {
  margin: 0;
  color: var(--form-warning);
  font-size: 12px;
}

.form-loader-warning code {
  background: var(--form-card-bg);
  padding: 1px 6px;
  border-radius: 4px;
}
</style>
