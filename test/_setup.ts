import { config } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

// happy-dom doesn't provide ResizeObserver but several Vuetify components
// rely on it. Stub a no-op so tests don't blow up.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (!('ResizeObserver' in globalThis)) {
  ;(globalThis as unknown as { ResizeObserver: typeof ResizeObserverStub }).ResizeObserver
    = ResizeObserverStub
}

// happy-dom doesn't implement visualViewport, which Vuetify 3.9's VOverlay
// location strategy reads directly when a dialog/menu opens. Stub a minimal
// shape so overlay-backed components (v-dialog, v-menu) don't throw.
if (!('visualViewport' in globalThis) || !globalThis.visualViewport) {
  ;(globalThis as unknown as { visualViewport: unknown }).visualViewport = {
    width: 1024,
    height: 768,
    offsetLeft: 0,
    offsetTop: 0,
    scale: 1,
    addEventListener() {},
    removeEventListener() {},
  }
}

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'formDark',
    themes: {
      formDark: {
        dark: true,
        colors: {
          background: '#0d0f11',
          surface: '#15181d',
          primary: '#00d8d8',
          secondary: '#7c4dff',
          success: '#30e0a1',
          warning: '#ffb86b',
          error: '#dc143c',
          info: '#3fa9ff',
        },
      },
    },
  },
})

config.global.plugins = [vuetify]
