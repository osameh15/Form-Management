<template>
  <div
    class="page-shell"
    :data-form-theme="theme"
  >
    <div class="container">
      <header class="brand-card">
        <div class="brand-row">
          <div>
            <h1>nuxt-form-management</h1>
            <p class="subtitle">
              Drag-and-drop form builder and renderer for Nuxt 3 / 4.
            </p>
          </div>
          <button
            type="button"
            class="theme-toggle"
            :aria-label="`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`"
            @click="toggleTheme"
          >
            {{ theme === 'dark' ? 'Light' : 'Dark' }}
          </button>
        </div>
      </header>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const fm = useFormManagement()
const theme = ref<'dark' | 'light'>(fm.theme.value)

const toggleTheme = () => {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  fm.setTheme(theme.value)
}
</script>
