import { useTheme } from 'vuetify'
import { defineNuxtPlugin, useRuntimeConfig } from '#app'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig().public.formManagement
  if (!config) return

  try {
    const theme = useTheme()
    if (theme?.global?.name && typeof theme.global.name === 'object' && 'value' in theme.global.name) {
      const desired = config.theme
      if (desired && theme.global.name.value !== desired) {
        theme.global.name.value = desired
      }
    }
  }
  catch {
    // Vuetify not registered yet — silent no-op. The consumer's setup is
    // responsible for installing Vuetify; we only apply the theme name.
  }
})
