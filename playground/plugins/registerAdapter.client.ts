import { createLocalStorageAdapter } from '../utils/localStorageAdapter'

/**
 * Client-side plugin that registers a localStorage-backed adapter so the
 * playground demos work with persistent state across page reloads. Real
 * consumers register an adapter that hits their own REST/GraphQL/...
 * backend instead.
 */
export default defineNuxtPlugin(() => {
  const fm = useFormManagement()
  fm.registerAdapter(createLocalStorageAdapter())

  // No sibling-package integration in the playground for now — the
  // bundled fallback (console.warn for notify, always-true for confirm)
  // is enough to demonstrate the components.
})
