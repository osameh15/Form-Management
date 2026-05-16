<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { confirm as confirmAction, notify, useFormManagement } from '../composables/useFormManagement'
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

const headers = [
  { title: 'Form Name', key: 'formName', sortable: true },
  { title: 'Fields', key: 'fieldCount', sortable: true, align: 'end' as const, width: 100 },
  { title: 'Updated', key: 'updatedAt', sortable: true, width: 160 },
  { title: '', key: 'actions', sortable: false, align: 'end' as const, width: 160 },
]

const tableItems = computed(() =>
  forms.value.map(f => ({
    ...f,
    fieldCount: countFields(f),
    updatedAtFormatted: formatDate(f.updatedAt),
  })),
)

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
  notify('success', 'Form deleted', `"${form.formName || '(untitled)'}" was removed.`)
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

<template>
  <v-card
    variant="outlined"
    rounded="lg"
    class="form-list"
  >
    <div class="form-list__header">
      <div class="form-list__header-text">
        <h3>{{ heading }}</h3>
        <p
          v-if="description"
          class="form-list__description"
        >
          {{ description }}
        </p>
      </div>
      <div class="form-list__header-actions">
        <v-btn
          icon="mdi-refresh"
          variant="text"
          size="small"
          :disabled="isLoading"
          :class="{ 'form-list__spin': isLoading }"
          aria-label="Refresh"
          @click="reload"
        />
      </div>
    </div>

    <div
      v-if="!hasAdapter"
      class="form-list__empty"
    >
      <slot name="no-adapter">
        <v-alert
          type="info"
          variant="tonal"
          density="comfortable"
        >
          <p class="mb-0">
            No <code>FormStorageAdapter</code> is registered. Call
            <code>useFormManagement().registerAdapter(adapter)</code> to
            enable this view.
          </p>
        </v-alert>
      </slot>
    </div>

    <template v-else>
      <v-data-table
        :headers="headers"
        :items="tableItems"
        :loading="isLoading"
        item-value="formId"
        density="comfortable"
        hover
        class="form-list__table"
        sticky
      >
        <template #loading>
          <div class="form-list__loading-cell">
            <v-skeleton-loader type="table-row@5" />
          </div>
        </template>

        <template #no-data>
          <slot name="empty">
            <div class="form-list__no-data">
              <v-icon
                icon="mdi-folder-outline"
                size="36"
                color="grey"
              />
              <p>No forms yet. Create one to get started.</p>
            </div>
          </slot>
        </template>

        <template #[`item.formName`]="{ item }">
          {{ item.formName || '(untitled)' }}
        </template>

        <template #[`item.updatedAt`]="{ item }">
          {{ item.updatedAtFormatted }}
        </template>

        <template #[`item.actions`]="{ item }">
          <div class="form-list__row-actions">
            <v-btn
              icon="mdi-eye"
              variant="text"
              size="small"
              aria-label="Open form"
              @click.stop="emit('load', item)"
            />
            <v-btn
              icon="mdi-file-document-edit-outline"
              variant="text"
              size="small"
              aria-label="Edit form"
              @click.stop="emit('edit', item)"
            />
            <v-btn
              icon="mdi-delete"
              variant="text"
              size="small"
              color="error"
              aria-label="Delete form"
              @click.stop="onDelete(item)"
            />
          </div>
        </template>
      </v-data-table>
    </template>
  </v-card>
</template>

<style scoped>
.form-list {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-list__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.form-list__header h3 {
  margin: 0 0 2px;
  font-size: 16px;
  font-weight: 600;
}

.form-list__description {
  margin: 0;
  opacity: 0.65;
  font-size: 13px;
}

.form-list__spin {
  animation: form-list-spin 0.9s linear infinite;
}

@keyframes form-list-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.form-list__empty {
  padding: 6px 0;
}

.form-list__table :deep(.v-data-table__wrapper) {
  border-radius: 8px;
  overflow: hidden;
}

.form-list__no-data {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 0;
  opacity: 0.7;
}

.form-list__no-data p {
  margin: 0;
  font-size: 13px;
}

.form-list__loading-cell {
  padding: 12px;
}

.form-list__row-actions {
  display: inline-flex;
  gap: 2px;
  justify-content: flex-end;
}
</style>
