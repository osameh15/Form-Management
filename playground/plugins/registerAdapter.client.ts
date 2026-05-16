import { createLocalStorageAdapter } from '../utils/localStorageAdapter'

/**
 * Client-side plugin that:
 *  1. registers a localStorage-backed adapter so the playground demos
 *     work with persistent state across page reloads, and
 *  2. wires nuxt-form-management's notify/confirm hooks to the sibling
 *     `nuxt-toast-notification` and `nuxt-confirm-dialog` libraries.
 *
 * Real consumers do the same: register an adapter that hits their own
 * backend, then point `registerNotify`/`registerConfirm` at whatever
 * toast / dialog system they use.
 */
export default defineNuxtPlugin(() => {
  const fm = useFormManagement()
  fm.registerAdapter(createLocalStorageAdapter())

  // useToast() / useConfirmDialog() are auto-imported by the two
  // sibling modules registered in nuxt.config.
  const toast = useToast()
  const dialog = useConfirmDialog()

  fm.registerNotify((level, title, message) => {
    toast[level](title, message ?? '')
  })

  fm.registerConfirm(async (opts) => {
    const action = await dialog.show({
      type: opts.type === 'danger' ? 'error' : (opts.type ?? 'warning'),
      title: opts.title,
      message: opts.message ?? '',
      confirmText: opts.confirmLabel,
      cancelText: opts.cancelLabel,
    })
    return action === 'confirm'
  })
})
