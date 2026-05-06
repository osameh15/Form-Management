import { ref, readonly } from 'vue'
import type { FormTheme } from '../../module'

const _theme = ref<FormTheme>('dark')

if (typeof document !== 'undefined') {
  // Reflect the theme on `<html>` so the bundled CSS variables resolve.
  document.documentElement.setAttribute('data-form-theme', _theme.value)
}

export function _setFormTheme(theme: FormTheme) {
  _theme.value = theme
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-form-theme', theme)
  }
}

export function useFormManagement() {
  return {
    theme: readonly(_theme),
    setTheme: _setFormTheme,
  }
}
