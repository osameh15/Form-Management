import vuetify from 'vite-plugin-vuetify'

export default defineNuxtConfig({
  modules: [
    '../src/module',
    // Consumed as real npm packages (declared as optional peer deps of
    // nuxt-form-management). A published consumer just runs
    // `npm i nuxt-toast-notification nuxt-confirm-dialog` and adds them
    // here exactly like this.
    'nuxt-toast-notification',
    'nuxt-confirm-dialog',
  ],

  imports: {
    dirs: ['utils'],
  },

  // Nuxt/Vue Devtools inject code via `new Function`, which trips a
  // strict Content-Security-Policy (the "unsafe-eval" console error).
  // The library itself ships only precompiled SFCs and uses no eval /
  // new Function / runtime template compilation, so it is CSP-safe in a
  // production build. Devtools is disabled here so the playground
  // console mirrors that CSP-clean reality.
  devtools: { enabled: false },

  app: {
    pageTransition: false,
    layoutTransition: false,
    head: {
      // Critical inline style: paint the shell background on the very
      // first frame, before any stylesheet/JS resolves.
      // `textContent` (not `children`): Nuxt 4 unhead v2 only treats
      // textContent/innerHTML as inline <style> body.
      style: [
        { textContent: 'html,body,#__nuxt{background:#191d23;margin:0}' },
      ],
    },
  },

  css: [
    'vuetify/styles',
    '@mdi/font/css/materialdesignicons.css',
    '~/assets/css/playground.css',
  ],

  build: {
    transpile: ['vuetify'],
  },

  // Inline component CSS into the SSR response so the first paint is
  // already styled (kills the "unstyled-for-a-second then renders"
  // flash). Page/layout transitions are disabled for the same reason —
  // they animate in an unstyled frame on a hard reload.
  features: { inlineStyles: true },
  compatibilityDate: '2025-01-01',

  vite: {
    ssr: {
      noExternal: ['vuetify'],
    },
    plugins: [
      // @ts-expect-error vite-plugin-vuetify type compatibility with Nuxt's Vite
      vuetify({ autoImport: true }),
    ],
  },

  confirmDialog: {
    theme: 'dark',
    loadShabnamFont: false,
    loadInterFont: false,
  },

  formManagement: {
    theme: 'formDark',
  },

  // Keep the toast/confirm look consistent with the dark playground and
  // skip their bundled web-font <link>s (the English playground doesn't
  // need Shabnam/Inter, and fewer head requests = less reload flash).
  toast: {
    theme: 'dark',
    position: 'bottom-right',
    loadShabnamFont: false,
    loadInterFont: false,
  },
})
