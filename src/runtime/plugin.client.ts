import { defineNuxtPlugin, useRuntimeConfig } from '#app'
import { _setFormTheme } from './composables/useFormManagement'
import type { FormTheme } from '../module'

export default defineNuxtPlugin(() => {
  const cfg = useRuntimeConfig().public.formManagement as {
    theme: FormTheme
    integrations: { toast: boolean, confirmDialog: boolean }
  }

  _setFormTheme(cfg.theme)
})
