import { afterEach, describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import FormList from '../src/runtime/components/FormList.vue'
import { _registerFormAdapter } from '../src/runtime/composables/useFormManagement'
import { createSchema } from '../src/runtime/schema/defaults'
import type { FormSchema, FormStorageAdapter } from '../src/runtime/types'

afterEach(() => {
  _registerFormAdapter(null)
})

function adapterWith(initial: FormSchema[]): FormStorageAdapter {
  const map = new Map(initial.map(f => [f.formId, f]))
  return {
    async listForms() {
      return Array.from(map.values())
    },
    async getForm(id: string) {
      const f = map.get(id)
      if (!f) throw new Error('not found')
      return f
    },
    async saveForm(s) {
      map.set(s.formId, s)
    },
    async deleteForm(id) {
      map.delete(id)
    },
    async listSubmissions() {
      return []
    },
    async getSubmission() {
      throw new Error('n/a')
    },
    async saveSubmission() {},
    async deleteSubmission() {},
  }
}

describe('<FormList>', () => {
  it('renders the no-adapter empty state when nothing registered', async () => {
    const w = mount(FormList)
    await flushPromises()
    expect(w.text()).toMatch(/No.*FormStorageAdapter/i)
    w.unmount()
  })

  it('lists the forms returned by the registered adapter', async () => {
    const a = createSchema({ formName: 'Alpha' })
    const b = createSchema({ formName: 'Beta' })
    _registerFormAdapter(adapterWith([a, b]))

    const w = mount(FormList)
    await flushPromises()
    const rows = w.findAll('.v-data-table__tr, tbody tr')
    expect(rows.length).toBeGreaterThanOrEqual(2)
    const text = w.text()
    expect(text).toMatch(/Alpha/)
    expect(text).toMatch(/Beta/)
    w.unmount()
  })

  it('calls deleteForm exactly once on the adapter when delete clicked', async () => {
    const a = createSchema({ formName: 'Alpha' })
    const adapter = adapterWith([a])
    let deleteCalls = 0
    const wrapped: FormStorageAdapter = {
      ...adapter,
      async deleteForm(id) {
        deleteCalls += 1
        return adapter.deleteForm(id)
      },
    }
    _registerFormAdapter(wrapped)

    const w = mount(FormList)
    await flushPromises()
    const trash = w.findAll('button').find(btn =>
      btn.attributes('aria-label')?.toLowerCase().includes('delete'),
    )
    expect(trash).toBeTruthy()
    await trash!.trigger('click')
    await flushPromises()
    expect(deleteCalls).toBe(1)
    w.unmount()
  })
})
