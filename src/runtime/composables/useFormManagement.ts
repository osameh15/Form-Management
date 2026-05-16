import { ref, readonly } from 'vue'
import type {
  FormConfirmFn,
  FormConfirmOptions,
  FormNotifyFn,
  FormTheme,
} from '../../module'
import type {
  FormSchema,
  FormStorageAdapter,
  FormSubmission,
  ListFormsFilter,
  ListSubmissionsFilter,
} from '../types'

const _theme = ref<FormTheme>('formDark')

/**
 * Update the package-level theme ref. The runtime client plugin
 * (`form-management.client.ts`) is responsible for applying this value
 * to Vuetify's `useTheme().global.name`. Consumers can also call
 * `useTheme().global.name.value = ...` directly inside a component if
 * they need a sync swap from a Vuetify context.
 */
export function _setFormTheme(theme: FormTheme) {
  _theme.value = theme
}

/**
 * Module-scoped reference to the consumer-supplied storage adapter. There
 * is at most one registered at a time. Components like `<FormList>` and
 * `<FormLoader>` consult this lazily — if nothing is registered, they
 * render their empty/placeholder state without throwing.
 */
const _adapter = ref<FormStorageAdapter | null>(null)

export function _registerFormAdapter(adapter: FormStorageAdapter | null) {
  _adapter.value = adapter
}

/**
 * Module-scoped notify / confirm hooks. Components import the internal
 * helpers `notify()` and `confirm()` (below) and never reach into the
 * sibling packages directly — that lets the consumer wire any backend.
 */
const _notify = ref<FormNotifyFn | null>(null)
const _confirm = ref<FormConfirmFn | null>(null)

export function _registerFormNotify(fn: FormNotifyFn | null) {
  _notify.value = fn
}

export function _registerFormConfirm(fn: FormConfirmFn | null) {
  _confirm.value = fn
}

/** Internal helper called by components for save/validation feedback. */
export function notify(
  level: 'info' | 'success' | 'warning' | 'error',
  title: string,
  message?: string,
): void {
  const fn = _notify.value
  if (fn) {
    try {
      fn(level, title, message)
      return
    }
    catch (e) {
      if (typeof console !== 'undefined') {
        console.warn(`[nuxt-form-management] notify handler threw: ${(e as Error).message}`)
      }
    }
  }
  if (typeof console !== 'undefined') {
    const prefix = `[nuxt-form-management] ${title}`
    if (level === 'error') console.error(prefix, message ?? '')
    else if (level === 'warning') console.warn(prefix, message ?? '')
    else console.info(prefix, message ?? '')
  }
}

/** Internal helper called by components for destructive-action confirm. */
export async function confirm(options: FormConfirmOptions): Promise<boolean> {
  const fn = _confirm.value
  if (fn) {
    try {
      return await fn(options)
    }
    catch (e) {
      if (typeof console !== 'undefined') {
        console.warn(`[nuxt-form-management] confirm handler threw: ${(e as Error).message}`)
      }
    }
  }
  // No handler → assume "yes". Consumer is responsible for any real
  // safeguard; a console hint surfaces this once on first call.
  if (!_confirmFallbackWarned) {
    _confirmFallbackWarned = true
    if (typeof console !== 'undefined') {
      console.warn(
        '[nuxt-form-management] No confirm handler is registered; destructive '
        + 'actions will proceed without confirmation. Call '
        + 'useFormManagement().registerConfirm(...) (e.g. wired to '
        + '`nuxt-confirm-dialog`) to fix this.',
      )
    }
  }
  return true
}

let _confirmFallbackWarned = false

/** Test-only helper: reset the one-time confirm fallback warning. */
export function _resetConfirmFallbackWarning() {
  _confirmFallbackWarned = false
}

function requireAdapter(method: string): FormStorageAdapter {
  const a = _adapter.value
  if (!a) {
    throw new Error(
      `[nuxt-form-management] No FormStorageAdapter is registered. `
      + `Call useFormManagement().registerAdapter(adapter) before using ${method}().`,
    )
  }
  return a
}

/**
 * Public composable. Exposes the theme controls plus thin wrappers around
 * the registered adapter. Returns the same shape regardless of whether an
 * adapter is registered — the wrappers throw a clear error if they are
 * used without one.
 */
export function useFormManagement() {
  return {
    theme: readonly(_theme),
    setTheme: _setFormTheme,

    /** Whether a `FormStorageAdapter` has been registered. */
    hasAdapter: () => _adapter.value !== null,

    /** Register an adapter. Pass `null` to clear. */
    registerAdapter(adapter: FormStorageAdapter | null) {
      _registerFormAdapter(adapter)
    },

    /** Get the current adapter. Returns null if none registered. */
    getAdapter(): FormStorageAdapter | null {
      return _adapter.value
    },

    /**
     * Register a notification handler. Typically wired to
     * `useToast()` from `nuxt-toast-notification`:
     * ```ts
     * const t = useToast()
     * useFormManagement().registerNotify((lvl, title, msg) => t[lvl](title, msg))
     * ```
     */
    registerNotify(fn: FormNotifyFn | null) {
      _registerFormNotify(fn)
    },

    /**
     * Register a confirmation handler. Typically wired to
     * `useConfirmDialog()` from `nuxt-confirm-dialog`:
     * ```ts
     * const c = useConfirmDialog()
     * useFormManagement().registerConfirm(opts =>
     *   c.show({ ...opts, type: opts.type === 'danger' ? 'error' : opts.type })
     * )
     * ```
     */
    registerConfirm(fn: FormConfirmFn | null) {
      _registerFormConfirm(fn)
    },

    /** Imperatively trigger a notify call (mostly useful for tests). */
    notify,
    /** Imperatively trigger a confirm call (mostly useful for tests). */
    confirm,

    /* ---------- thin wrappers ---------- */

    async listForms(filter?: ListFormsFilter): Promise<FormSchema[]> {
      return requireAdapter('listForms').listForms(filter)
    },
    async loadForm(formId: string): Promise<FormSchema> {
      return requireAdapter('loadForm').getForm(formId)
    },
    async saveForm(schema: FormSchema): Promise<void> {
      return requireAdapter('saveForm').saveForm(schema)
    },
    async deleteForm(formId: string): Promise<void> {
      return requireAdapter('deleteForm').deleteForm(formId)
    },

    async listSubmissions(filter: ListSubmissionsFilter): Promise<FormSubmission[]> {
      return requireAdapter('listSubmissions').listSubmissions(filter)
    },
    async loadSubmission(submissionId: string): Promise<FormSubmission> {
      return requireAdapter('loadSubmission').getSubmission(submissionId)
    },
    async saveSubmission(submission: FormSubmission): Promise<void> {
      return requireAdapter('saveSubmission').saveSubmission(submission)
    },
    async deleteSubmission(submissionId: string): Promise<void> {
      return requireAdapter('deleteSubmission').deleteSubmission(submissionId)
    },
  }
}
