import {
  defineNuxtModule,
  addComponent,
  addImports,
  addPlugin,
  createResolver,
} from '@nuxt/kit'

export type FormTheme = 'dark' | 'light'

export type FormNotifyLevel = 'info' | 'success' | 'warning' | 'error'

export type FormNotifyFn = (
  level: FormNotifyLevel,
  title: string,
  message?: string,
) => void

export interface FormConfirmOptions {
  type?: 'info' | 'warning' | 'danger' | 'success'
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
}

export type FormConfirmFn = (options: FormConfirmOptions) => boolean | Promise<boolean>

export interface ModuleOptions {
  /**
   * Component name prefix. Defaults to `Form`, so the public components are
   * `<FormBuilder>`, `<FormPreview>`, `<FormRenderer>`, `<FormList>`,
   * `<FormLoader>`.
   */
  prefix?: string
  /**
   * Initial visual theme. Can be changed at runtime via
   * `useFormManagement().setTheme(...)`. Defaults to `'dark'`.
   */
  theme?: FormTheme
  /**
   * If true, this module mounts a small client plugin that registers a
   * `data-form-theme` attribute on `<html>` so the bundled CSS variables
   * resolve. Defaults to `true`. There is no global container component for
   * this module — every visible piece of UI is mounted by the consumer
   * inside their own page (`<FormBuilder>`, `<FormRenderer>`, etc.).
   */
  autoMount?: boolean
  /**
   * Optional notification callback used internally by the components for
   * validation / save feedback. If omitted, the module attempts to detect
   * `nuxt-toast-notification` (via `runtimeConfig.public.toast`) and call
   * its `useToast()` composable; if unavailable, the call is a no-op.
   */
  notify?: FormNotifyFn | null
  /**
   * Optional confirmation callback used internally by the components for
   * destructive actions. If omitted, the module attempts to detect
   * `nuxt-confirm-dialog` (via `runtimeConfig.public.confirmDialog`) and
   * call its `useConfirmDialog()` composable; if unavailable, the
   * confirmation immediately resolves to `true` and the consumer is
   * responsible for any safeguarding.
   */
  confirm?: FormConfirmFn | null
  /**
   * Inject bundled Persian "Shabnam" font (5 weights, woff2) via @font-face.
   * Uses unicode-range so the file is only downloaded for documents that
   * actually contain Arabic / Persian script. Defaults to `true`.
   */
  loadShabnamFont?: boolean
  /**
   * Add Inter (Google Fonts) as the modern English UI typeface via a
   * `<link>` in the document head. Set `false` if you self-host fonts
   * or want to avoid the network request. Defaults to `true`.
   */
  loadInterFont?: boolean
}

declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    formManagement: {
      theme: FormTheme
      integrations: {
        /** True if `nuxt-toast-notification` is registered in this app. */
        toast: boolean
        /** True if `nuxt-confirm-dialog` is registered in this app. */
        confirmDialog: boolean
      }
    }
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-form-management',
    configKey: 'formManagement',
    compatibility: {
      nuxt: '^3.13.0 || ^4.0.0',
    },
  },
  defaults: {
    prefix: 'Form',
    theme: 'dark',
    autoMount: true,
    notify: null,
    confirm: null,
    loadShabnamFont: true,
    loadInterFont: true,
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    // Detect sibling-package integrations by inspecting the public runtime
    // config, which both nuxt-toast-notification and nuxt-confirm-dialog
    // populate during their own setup().
    const publicConfig = nuxt.options.runtimeConfig.public ?? {}
    const integrations = {
      toast: 'toast' in publicConfig,
      confirmDialog: 'confirmDialog' in publicConfig,
    }

    nuxt.options.runtimeConfig.public.formManagement = {
      theme: options.theme!,
      integrations,
    }

    // Theme variables — must always load so var(--form-*) resolves.
    nuxt.options.css = nuxt.options.css || []
    nuxt.options.css.push(resolver.resolve('./runtime/assets/styles/form-theme.css'))

    addComponent({
      name: `${options.prefix}Builder`,
      filePath: resolver.resolve('./runtime/components/FormBuilder.vue'),
    })
    addComponent({
      name: `${options.prefix}Preview`,
      filePath: resolver.resolve('./runtime/components/FormPreview.vue'),
    })
    addComponent({
      name: `${options.prefix}Renderer`,
      filePath: resolver.resolve('./runtime/components/FormRenderer.vue'),
    })
    addComponent({
      name: `${options.prefix}List`,
      filePath: resolver.resolve('./runtime/components/FormList.vue'),
    })
    addComponent({
      name: `${options.prefix}Loader`,
      filePath: resolver.resolve('./runtime/components/FormLoader.vue'),
    })

    addImports([
      {
        name: 'useFormSchema',
        from: resolver.resolve('./runtime/composables/useFormSchema'),
      },
      {
        name: 'useFormManagement',
        from: resolver.resolve('./runtime/composables/useFormManagement'),
      },
    ])

    if (options.loadShabnamFont) {
      nuxt.options.css.push(resolver.resolve('./runtime/assets/styles/form-fonts.css'))
    }

    if (options.loadInterFont) {
      nuxt.options.app = nuxt.options.app || {}
      nuxt.options.app.head = nuxt.options.app.head || {}
      nuxt.options.app.head.link = nuxt.options.app.head.link || []
      nuxt.options.app.head.link.push(
        {
          rel: 'preconnect',
          href: 'https://fonts.googleapis.com',
        },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
        },
      )
    }

    if (options.autoMount) {
      addPlugin({
        src: resolver.resolve('./runtime/plugin.client'),
        mode: 'client',
      })
    }
  },
})
