import {
  defineNuxtModule,
  addComponent,
  addImports,
  addPlugin,
  createResolver,
} from '@nuxt/kit'

export type FormTheme = string

export type FormIconSet = 'mdi' | 'mdi-svg' | 'fa' | 'fa4' | 'md' | 'mdi-light' | string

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
   * `<FormLoader>`, `<FormDatePicker>`, `<FormProgress>`.
   */
  prefix?: string
  /**
   * Name of the Vuetify theme to apply on plugin execution. Pass any theme
   * key registered with `createVuetify({ theme: { themes: { ... } } })` in
   * the host app. Defaults to `'formDark'`.
   *
   * Note: the module does NOT install Vuetify — your app must do that
   * exactly once with `app.use(createVuetify(...))`. The module just sets
   * the active theme name to whatever you pass here.
   */
  theme?: FormTheme
  /**
   * Default Vuetify icon set for components that render icons (e.g.
   * `<FormBuilder>` field palette chips). Defaults to `'mdi'`, which
   * matches the `@mdi/font` peer dependency. Override if your app uses
   * `mdi-svg`, FontAwesome, or a custom Vuetify iconset.
   */
  iconSet?: FormIconSet
  /**
   * Optional notification callback used internally by the components for
   * validation / save feedback. If omitted, the module attempts to detect
   * `nuxt-toast-notification` (via `runtimeConfig.public.toast`); if
   * unavailable, the call is a no-op.
   */
  notify?: FormNotifyFn | null
  /**
   * Optional confirmation callback used internally by the components for
   * destructive actions. If omitted, the module attempts to detect
   * `nuxt-confirm-dialog` (via `runtimeConfig.public.confirmDialog`); if
   * unavailable, the confirmation immediately resolves to `true`.
   */
  confirm?: FormConfirmFn | null
  /**
   * @deprecated Removed in 0.2.0 (Vuetify port). The bundled Shabnam font
   * is now an opt-in CSS import:
   * `import 'nuxt-form-management/fonts/shabnam.css'`. This option is a
   * no-op and will be deleted in 0.3.0.
   */
  loadShabnamFont?: boolean
  /**
   * @deprecated Removed in 0.2.0 (Vuetify port). The consumer's Vuetify
   * setup controls the UI typeface (Roboto by default). This option is a
   * no-op and will be deleted in 0.3.0.
   */
  loadInterFont?: boolean
  /**
   * @deprecated Removed in 0.2.0 (Vuetify port). The Vuetify theme plugin
   * always mounts on the client to apply the configured theme name. This
   * option is a no-op and will be deleted in 0.3.0.
   */
  autoMount?: boolean
}

declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    formManagement: {
      theme: FormTheme
      iconSet: FormIconSet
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
    theme: 'formDark',
    iconSet: 'mdi',
    notify: null,
    confirm: null,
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
      iconSet: options.iconSet!,
      integrations,
    }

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
    addComponent({
      name: `${options.prefix}DatePicker`,
      filePath: resolver.resolve('./runtime/components/FormDatePicker.vue'),
    })
    addComponent({
      name: `${options.prefix}Progress`,
      filePath: resolver.resolve('./runtime/components/FormProgress.vue'),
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

    addPlugin({
      src: resolver.resolve('./runtime/plugins/form-management.client'),
      mode: 'client',
    })
  },
})
