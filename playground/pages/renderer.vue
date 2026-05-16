<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FormSchema, FormSubmission, FormValues } from '../../src/runtime/types'

const route = useRoute()
const fm = useFormManagement()
const { generateId } = useFormSchema()
const toast = useToast()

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

async function deleteSubmission(s: FormSubmission) {
  const ok = await fm.confirm({
    type: 'danger',
    title: 'Delete submission?',
    message: `"${s.name || s.id}" will be permanently removed.`,
    confirmLabel: 'Delete',
  })
  if (!ok) return
  try {
    await fm.deleteSubmission(s.id)
    if (currentSubmission.value?.id === s.id) currentSubmission.value = null
    if (form.value) {
      submissions.value = await fm.listSubmissions({ formId: form.value.formId })
    }
    toast.success('Submission deleted', `"${s.name || s.id}" was removed.`)
  }
  catch (e) {
    toast.error('Delete failed', e instanceof Error ? e.message : String(e))
  }
}

function resetCurrent() {
  currentSubmission.value = null
  currentValues.value = {}
}

function formatDate(value?: string): string {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}
</script>

<template>
  <main class="playground-renderer">
    <header class="page-header mb-4">
      <h2 class="text-h5 mb-1">
        {{ form?.formName || 'Form Renderer' }}
      </h2>
      <p
        v-if="form"
        class="text-body-2 text-medium-emphasis ma-0"
      >
        Fill the form and click Submit. Submissions are stored in localStorage.
      </p>
      <p
        v-else
        class="text-body-2 text-medium-emphasis ma-0"
      >
        No form loaded. Pick one from the
        <NuxtLink to="/list">
          list page
        </NuxtLink>.
      </p>
    </header>

    <v-row
      v-if="form"
      no-gutters
    >
      <v-col
        cols="12"
        md="8"
        class="pe-md-3"
      >
        <v-card
          variant="outlined"
          rounded="lg"
          class="pa-4"
        >
          <FormRenderer
            :schema="form"
            :initial-submission="currentSubmission"
            submit-label="Save submission"
            @submit="handleSubmit"
            @update:submission="currentValues = $event"
          />
        </v-card>
      </v-col>

      <v-col
        cols="12"
        md="4"
        class="ps-md-3 pt-3 pt-md-0"
      >
        <v-card
          variant="outlined"
          rounded="lg"
          class="pa-3"
        >
          <div class="d-flex justify-space-between align-center mb-2">
            <h3 class="text-subtitle-2 ma-0">
              Past submissions ({{ submissions.length }})
            </h3>
            <v-btn
              variant="text"
              size="small"
              prepend-icon="mdi-plus"
              @click="resetCurrent"
            >
              New
            </v-btn>
          </div>

          <v-list
            v-if="submissions.length"
            density="comfortable"
            class="pa-0"
          >
            <v-list-item
              v-for="s in submissions"
              :key="s.id"
              :active="currentSubmission?.id === s.id"
              rounded="lg"
              @click="loadSubmission(s)"
            >
              <v-list-item-title>{{ s.name || s.id }}</v-list-item-title>
              <v-list-item-subtitle>{{ formatDate(s.createdAt) }}</v-list-item-subtitle>
              <template #append>
                <v-btn
                  icon="mdi-delete"
                  variant="text"
                  size="small"
                  color="error"
                  aria-label="Delete submission"
                  @click.stop="deleteSubmission(s)"
                />
              </template>
            </v-list-item>
          </v-list>

          <p
            v-else
            class="text-body-2 text-medium-emphasis ma-2"
          >
            No submissions yet.
          </p>
        </v-card>
      </v-col>
    </v-row>
  </main>
</template>
