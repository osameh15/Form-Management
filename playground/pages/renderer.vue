<template>
  <main class="playground-renderer">
    <header class="page-header">
      <h2>{{ form?.formName || 'Form Renderer' }}</h2>
      <p v-if="form">
        Fill the form and click Submit. Submissions are stored in localStorage.
      </p>
      <p v-else>
        No form loaded. Pick one from the
        <NuxtLink to="/list">
          list page
        </NuxtLink>.
      </p>
    </header>

    <div
      v-if="form"
      class="renderer-grid"
    >
      <FormRenderer
        :schema="form"
        :initial-submission="currentSubmission"
        submit-label="Save submission"
        @submit="handleSubmit"
        @update:submission="currentValues = $event"
      />

      <aside class="submissions">
        <header class="submissions-header">
          <h3>Past submissions ({{ submissions.length }})</h3>
          <button
            type="button"
            class="link-btn"
            @click="resetCurrent"
          >
            New submission
          </button>
        </header>
        <ul
          v-if="submissions.length"
          class="submissions-list"
        >
          <li
            v-for="s in submissions"
            :key="s.id"
            :class="{ active: currentSubmission?.id === s.id }"
          >
            <button
              type="button"
              class="submissions-item"
              @click="loadSubmission(s)"
            >
              <strong>{{ s.name || s.id }}</strong>
              <span>{{ formatDate(s.createdAt) }}</span>
            </button>
          </li>
        </ul>
        <p
          v-else
          class="submissions-empty"
        >
          No submissions yet.
        </p>
      </aside>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { FormSchema, FormSubmission, FormValues } from '../../src/runtime/types'

const route = useRoute()
const fm = useFormManagement()
const { generateId } = useFormSchema()

const form = ref<FormSchema | null>(null)
const submissions = ref<FormSubmission[]>([])
const currentSubmission = ref<FormSubmission | null>(null)
const currentValues = ref<FormValues>({})

const formId = computed(() => route.query.formId as string | undefined)

watch(
  formId,
  async (id) => {
    if (!id) {
      form.value = null
      submissions.value = []
      currentSubmission.value = null
      return
    }
    try {
      form.value = await fm.loadForm(id)
      submissions.value = await fm.listSubmissions({ formId: id })
    }
    catch (e) {
      console.warn(e)
      form.value = null
    }
  },
  { immediate: true },
)

async function handleSubmit(values: FormValues) {
  if (!form.value) return
  const isUpdate = !!currentSubmission.value
  const submission: FormSubmission = currentSubmission.value
    ? { ...currentSubmission.value, values, updatedAt: new Date().toISOString() }
    : {
        id: generateId('sub'),
        formId: form.value.formId,
        name: `Submission ${submissions.value.length + 1}`,
        values,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
  await fm.saveSubmission(submission)
  submissions.value = await fm.listSubmissions({ formId: form.value.formId })
  currentSubmission.value = isUpdate ? submission : null
}

function loadSubmission(s: FormSubmission) {
  currentSubmission.value = s
}

function resetCurrent() {
  currentSubmission.value = null
  currentValues.value = {}
}

function formatDate(value?: string): string {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

onMounted(() => {
  // currentValues is updated through update:submission; we just track it
  // for any future "draft" feature.
})
</script>

<style scoped>
.renderer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.submissions {
  background: var(--form-canvas-bg);
  border: 1px solid var(--form-border-strong);
  border-radius: var(--form-radius-lg);
  padding: 16px;
}

.submissions-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.submissions-header h3 {
  margin: 0;
  font-size: 14px;
  color: var(--form-label);
}

.link-btn {
  background: transparent;
  border: 1px solid var(--form-border);
  border-radius: var(--form-radius);
  color: var(--form-text);
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}

.link-btn:hover {
  background: var(--form-card-bg-hover);
}

.submissions-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.submissions-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 10px;
  background: var(--form-card-bg);
  border: 1px solid var(--form-border-soft);
  border-radius: var(--form-radius);
  color: var(--form-text);
  cursor: pointer;
  font: inherit;
  text-align: start;
}

.submissions-item:hover {
  background: var(--form-card-bg-hover);
}

.submissions-list li.active .submissions-item {
  border-color: var(--form-accent);
  background: var(--form-accent-faint);
}

.submissions-item strong {
  font-size: 13px;
}

.submissions-item span {
  font-size: 11px;
  color: var(--form-text-muted);
}

.submissions-empty {
  color: var(--form-text-muted);
  font-size: 13px;
  margin: 0;
}

@media (max-width: 900px) {
  .renderer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
