<template>
  <main class="playground-builder">
    <header class="page-header">
      <h2>Form Builder</h2>
      <p>Edits are saved to localStorage when you click Save Form.</p>
    </header>

    <FormBuilder
      v-model:schema="schema"
      :is-saving="isSaving"
      @save="handleSave"
      @preview="onPreview"
    />

    <p
      v-if="lastSaveAt"
      class="page-status"
    >
      Last saved at {{ lastSaveAt }}.
    </p>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { FormSchema } from '../../src/runtime/types'

const route = useRoute()
const router = useRouter()
const fm = useFormManagement()
const { createSchema } = useFormSchema()
const toast = useToast()

const schema = ref<FormSchema>(createSchema({ formName: '' }))
const isSaving = ref(false)
const lastSaveAt = ref('')

onMounted(async () => {
  const editId = route.query.edit as string | undefined
  if (editId) {
    try {
      schema.value = await fm.loadForm(editId)
    }
    catch (e) {
      console.warn('Could not load form for editing:', e)
    }
  }
})

async function handleSave(s: FormSchema) {
  // Validation failures inside <FormBuilder> are routed through
  // nuxt-form-management's notify hook, which this playground wires to
  // the toast library — so an invalid save already shows a warning toast
  // and never reaches here.
  isSaving.value = true
  try {
    await fm.saveForm(s)
    lastSaveAt.value = new Date().toLocaleTimeString()
    schema.value = s
    if (!route.query.edit) {
      void router.replace({ query: { edit: s.formId } })
    }
    toast.success('Form saved', `"${s.formName}" was saved to localStorage.`)
  }
  catch (e) {
    toast.error('Save failed', e instanceof Error ? e.message : String(e))
  }
  finally {
    isSaving.value = false
  }
}

function onPreview(s: FormSchema) {
  // The Preview overlay is rendered by FormBuilder itself; this hook is
  // just here to demonstrate that consumers can listen for the event.
  console.info('Preview opened for', s.formName || '(untitled)')
}
</script>
