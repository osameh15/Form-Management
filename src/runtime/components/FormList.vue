<template>
  <section class="form-list">
    <header class="form-list-header">
      <div class="form-list-header-text">
        <h3>{{ heading }}</h3>
        <p
          v-if="description"
          class="form-list-description"
        >
          {{ description }}
        </p>
      </div>
      <div class="form-list-header-actions">
        <button
          type="button"
          class="form-list-icon-btn"
          :disabled="isLoading"
          aria-label="Refresh"
          @click="reload"
        >
          <IconRefresh :size="18" />
        </button>
      </div>
    </header>

    <div
      v-if="!hasAdapter"
      class="form-list-empty"
    >
      <slot name="no-adapter">
        <p>
          No <code>FormStorageAdapter</code> is registered. Call
          <code>useFormManagement().registerAdapter(adapter)</code> to enable
          this view.
        </p>
      </slot>
    </div>

    <div
      v-else-if="isLoading"
      class="form-list-loading"
    >
      <slot name="loading">
        <p>Loading forms...</p>
      </slot>
    </div>

    <div
      v-else-if="!forms.length"
      class="form-list-empty"
    >
      <slot name="empty">
        <p>No forms yet. Create one to get started.</p>
      </slot>
    </div>

    <table
      v-else
      class="form-list-table"
    >
      <thead>
        <tr>
          <th>Form Name</th>
          <th>Fields</th>
          <th>Updated</th>
          <th
            class="form-list-actions-col"
            scope="col"
          >
            <span class="visually-hidden">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="form in forms"
          :key="form.formId"
        >
          <td>{{ form.formName || '(untitled)' }}</td>
          <td>{{ countFields(form) }}</td>
          <td>{{ formatDate(form.updatedAt) }}</td>
          <td class="form-list-row-actions">
            <button
              type="button"
              class="form-list-icon-btn"
              aria-label="Open form"
              @click="emit('load', form)"
            >
              <IconEye :size="16" />
            </button>
            <button
              type="button"
              class="form-list-icon-btn"
              aria-label="Edit form"
              @click="emit('edit', form)"
            >
              <IconDocumentEdit :size="16" />
            </button>
            <button
              type="button"
              class="form-list-icon-btn form-list-icon-btn-danger"
              aria-label="Delete form"
              @click="onDelete(form)"
            >
              <IconTrash :size="16" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import IconDocumentEdit from './icons/IconDocumentEdit.vue'
import IconEye from './icons/IconEye.vue'
import IconRefresh from './icons/IconRefresh.vue'
import IconTrash from './icons/IconTrash.vue'
import { confirm as confirmAction, useFormManagement } from '../composables/useFormManagement'
import type { FormSchema, ListFormsFilter } from '../types'

const props = withDefaults(
  defineProps<{
    heading?: string
    description?: string
    /** Filter passed through to the adapter's `listForms()`. */
    filter?: ListFormsFilter
    /**
     * Optional confirmation handler called before delete. Return `true` to
     * proceed. If absent, the consumer may wire `nuxt-confirm-dialog` via
     * the module options or accept the immediate delete behavior.
     */
    confirmDelete?: (form: FormSchema) => boolean | Promise<boolean>
  }>(),
  {
    heading: 'My forms',
    description: '',
    filter: undefined,
    confirmDelete: undefined,
  },
)

const emit = defineEmits<{
  (event: 'load' | 'edit', form: FormSchema): void
  (event: 'delete', formId: string): void
}>()

const fm = useFormManagement()
const hasAdapter = computed(() => fm.hasAdapter())

const forms = ref<FormSchema[]>([])
const isLoading = ref(false)

async function reload() {
  if (!hasAdapter.value) return
  isLoading.value = true
  try {
    forms.value = await fm.listForms(props.filter)
  }
  finally {
    isLoading.value = false
  }
}

watch(
  () => props.filter,
  () => {
    void reload()
  },
  { deep: true },
)

onMounted(() => {
  void reload()
})

async function onDelete(form: FormSchema) {
  let ok: boolean
  if (props.confirmDelete) {
    ok = await props.confirmDelete(form)
  }
  else {
    ok = await confirmAction({
      type: 'danger',
      title: 'Delete form?',
      message: `"${form.formName || '(untitled)'}" will be permanently removed.`,
      confirmLabel: 'Delete',
    })
  }
  if (!ok) return
  await fm.deleteForm(form.formId)
  forms.value = forms.value.filter(f => f.formId !== form.formId)
  emit('delete', form.formId)
}

function countFields(form: FormSchema): number {
  return (form.rows ?? []).reduce((s, r) => s + (r.columns?.length ?? 0), 0)
}

function formatDate(value?: string): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

defineExpose({ reload })
</script>

<style scoped>
.form-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--form-canvas-bg);
  border: 1px solid var(--form-border-strong);
  border-radius: var(--form-radius-lg);
  padding: 16px;
  color: var(--form-text);
}

.form-list-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.form-list-header h3 {
  margin: 0 0 2px;
  font-size: 16px;
}

.form-list-description {
  margin: 0;
  color: var(--form-text-muted);
  font-size: 13px;
}

.form-list-icon-btn {
  background: transparent;
  border: none;
  color: var(--form-text-muted);
  padding: 6px;
  border-radius: var(--form-radius);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.form-list-icon-btn:hover:not(:disabled) {
  color: var(--form-accent);
  background: var(--form-card-bg-hover);
}

.form-list-icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-list-icon-btn-danger:hover:not(:disabled) {
  color: var(--form-danger);
  background: var(--form-danger-soft);
}

.form-list-loading,
.form-list-empty {
  padding: 18px 12px;
  color: var(--form-text-muted);
  font-size: 13px;
  border: 1px dashed var(--form-border-soft);
  border-radius: var(--form-radius);
  text-align: center;
}

.form-list-empty code {
  background: var(--form-card-bg);
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 12px;
}

.form-list-table {
  width: 100%;
  border-collapse: collapse;
}

.form-list-table th,
.form-list-table td {
  padding: 8px 10px;
  text-align: start;
  font-size: 13px;
  border-bottom: 1px solid var(--form-divider);
}

.form-list-table th {
  color: var(--form-label);
  font-weight: 500;
  background: var(--form-card-bg);
}

.form-list-row-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}

.form-list-actions-col {
  text-align: end;
  width: 1%;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
</style>
