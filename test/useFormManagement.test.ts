import { afterEach, describe, it, expect, vi } from 'vitest'
import { useFormManagement, _registerFormAdapter } from '../src/runtime/composables/useFormManagement'
import { createSchema } from '../src/runtime/schema/defaults'
import type { FormStorageAdapter } from '../src/runtime/types'

function makeMemoryAdapter(): FormStorageAdapter {
  const forms = new Map<string, ReturnType<typeof createSchema>>()
  return {
    async listForms() {
      return Array.from(forms.values())
    },
    async getForm(formId: string) {
      const f = forms.get(formId)
      if (!f) throw new Error('not found')
      return f
    },
    async saveForm(schema) {
      forms.set(schema.formId, schema)
    },
    async deleteForm(formId) {
      forms.delete(formId)
    },
    async listSubmissions() {
      return []
    },
    async getSubmission() {
      throw new Error('not implemented')
    },
    async saveSubmission() {},
    async deleteSubmission() {},
  }
}

afterEach(() => {
  _registerFormAdapter(null)
})

describe('useFormManagement', () => {
  it('hasAdapter is false by default and true after register', () => {
    const fm = useFormManagement()
    expect(fm.hasAdapter()).toBe(false)
    fm.registerAdapter(makeMemoryAdapter())
    expect(fm.hasAdapter()).toBe(true)
  })

  it('throws a clear error when calling listForms without an adapter', async () => {
    const fm = useFormManagement()
    await expect(fm.listForms()).rejects.toThrow(/No FormStorageAdapter is registered/)
  })

  it('uses the registered adapter for save + list + delete', async () => {
    const fm = useFormManagement()
    const adapter = makeMemoryAdapter()
    fm.registerAdapter(adapter)

    const schema = createSchema({ formName: 'Test' })
    await fm.saveForm(schema)
    expect(await fm.listForms()).toHaveLength(1)

    await fm.deleteForm(schema.formId)
    expect(await fm.listForms()).toHaveLength(0)
  })

  it('passes filter through to the adapter', async () => {
    const fm = useFormManagement()
    const adapter: FormStorageAdapter = {
      ...makeMemoryAdapter(),
      listForms: vi.fn(async () => []),
    }
    fm.registerAdapter(adapter)
    await fm.listForms({ owner: 'alice' })
    expect((adapter.listForms as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toEqual({ owner: 'alice' })
  })

  it('setTheme reflects the value in document data attribute', () => {
    const fm = useFormManagement()
    fm.setTheme('light')
    expect(document.documentElement.getAttribute('data-form-theme')).toBe('light')
    fm.setTheme('dark')
    expect(document.documentElement.getAttribute('data-form-theme')).toBe('dark')
  })
})
