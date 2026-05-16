import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    ssr: true,
    components,
    directives,
    icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
    theme: {
      defaultTheme: 'formDark',
      themes: {
        formDark: {
          dark: true,
          colors: {
            // Mirrors the original DataGenCloud shell: deep slate body,
            // steel-blue panels, cyan accent.
            background: '#191d23',
            surface: '#1b2027',
            primary: '#00d8d8',
            secondary: '#5395cf',
            success: '#30e0a1',
            warning: '#ffb86b',
            error: '#dc143c',
            info: '#3fa9ff',
          },
        },
        formLight: {
          dark: false,
          colors: {
            background: '#f4f5f7',
            surface: '#ffffff',
            primary: '#0090a0',
            secondary: '#6a40e0',
            success: '#1aa170',
            warning: '#e08a30',
            error: '#c0202c',
            info: '#1f7fd0',
          },
        },
      },
    },
  })

  nuxtApp.vueApp.use(vuetify)
})
