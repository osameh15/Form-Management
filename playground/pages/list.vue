<template>
  <main class="playground-list">
    <header class="page-header">
      <h2>Saved Forms</h2>
      <p>Click <em>edit</em> to open in the builder, or <em>load</em> to fill it in.</p>
    </header>
    <FormList
      ref="listRef"
      heading="My forms"
      description="Persisted to localStorage by the playground adapter."
      @edit="onEdit"
      @load="onLoad"
    />
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { FormSchema } from '../../src/runtime/types'

const router = useRouter()
const listRef = ref<{ reload: () => void } | null>(null)

function onEdit(form: FormSchema) {
  void router.push({ path: '/builder', query: { edit: form.formId } })
}

function onLoad(form: FormSchema) {
  void router.push({ path: '/renderer', query: { formId: form.formId } })
}
</script>
