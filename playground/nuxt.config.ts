export default defineNuxtConfig({
  modules: ['../src/module'],

  imports: {
    dirs: ['utils'],
  },

  devtools: { enabled: true },

  css: ['~/assets/css/playground.css'],
  compatibilityDate: '2025-01-01',

  formManagement: {
    autoMount: true,
    theme: 'dark',
  },
})
