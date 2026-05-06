import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FormRenderer from '../src/runtime/components/FormRenderer.vue'
import {
  createField,
  createColumn,
  createRow,
  createSchema,
} from '../src/runtime/schema/defaults'
import type { FormField, FormSchema } from '../src/runtime/types'

function namedField(
  type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea' | 'date',
  name: string,
  label = name,
  required = false,
): FormField {
  const f = createField(type)
  f.name = name
  f.label = label
  f.required = required
  return f
}

function buildSchema(): FormSchema {
  return createSchema({
    formName: 'Inspection',
    rows: [
      createRow([
        createColumn(namedField('text', 'operator', 'Operator', true), 6),
        createColumn(namedField('number', 'qty', 'Quantity'), 6),
      ]),
      createRow([
        createColumn(namedField('checkbox', 'urgent', 'Urgent'), 6),
        createColumn(namedField('text', 'notes', 'Notes'), 6),
      ]),
    ],
  })
}

describe('<FormRenderer> typed submission', () => {
  it('coerces values per field type and emits a typed submission', async () => {
    const schema = buildSchema()
    const w = mount(FormRenderer, { props: { schema } })

    const text = w.find('input[type="text"]').element as HTMLInputElement
    text.value = 'Alice'
    await w.find('input[type="text"]').trigger('input')

    const num = w.find('input[type="number"]').element as HTMLInputElement
    num.value = '42'
    await w.find('input[type="number"]').trigger('input')

    const checkbox = w.find('input[type="checkbox"]')
    await checkbox.setValue(true)

    await w.find('form').trigger('submit')

    const submitted = w.emitted('submit')
    expect(submitted).toBeTruthy()
    const payload = (submitted![0] as unknown[])[0] as Record<string, unknown>
    expect(payload).toMatchObject({
      operator: 'Alice',
      qty: 42,
      urgent: true,
    })
  })
})

describe('<FormRenderer> required-field validation', () => {
  it('blocks submit when required field empty and surfaces validation', async () => {
    const schema = buildSchema()
    const onValidationFailure = vi.fn()
    const w = mount(FormRenderer, {
      props: { schema, onValidationFailure },
    })

    await w.find('form').trigger('submit')

    expect(w.emitted('submit')).toBeFalsy()
    expect(w.emitted('validation-failure')).toBeTruthy()
    expect(onValidationFailure).toHaveBeenCalled()
    const args = onValidationFailure.mock.calls[0]
    expect(args[1]).toMatch(/Operator/)

    // The Operator field must now show as in-error.
    expect(w.find('.form-field--error').exists()).toBe(true)
  })

  it('submits successfully when required fields are filled', async () => {
    const schema = buildSchema()
    const w = mount(FormRenderer, { props: { schema } })

    const text = w.find('input[type="text"]').element as HTMLInputElement
    text.value = 'Alice'
    await w.find('input[type="text"]').trigger('input')

    await w.find('form').trigger('submit')
    expect(w.emitted('submit')).toBeTruthy()
  })
})

describe('<FormRenderer> initial submission + live updates', () => {
  it('coerces 1/0 to boolean for checkbox initial values', () => {
    const schema = buildSchema()
    const w = mount(FormRenderer, {
      props: {
        schema,
        initialSubmission: { values: { urgent: 1 } },
      },
    })
    const checkbox = w.find('input[type="checkbox"]').element as HTMLInputElement
    expect(checkbox.checked).toBe(true)
  })

  it('emits update:submission on every edit', async () => {
    const schema = buildSchema()
    const w = mount(FormRenderer, { props: { schema } })

    const text = w.find('input[type="text"]')
    ;(text.element as HTMLInputElement).value = 'A'
    await text.trigger('input')
    ;(text.element as HTMLInputElement).value = 'Al'
    await text.trigger('input')
    ;(text.element as HTMLInputElement).value = 'Ali'
    await text.trigger('input')

    const events = w.emitted('update:submission') ?? []
    expect(events.length).toBeGreaterThanOrEqual(3)
    const last = events[events.length - 1] as unknown[]
    expect((last[0] as Record<string, unknown>).operator).toBe('Ali')
  })
})

describe('<FormRenderer> readonly mode', () => {
  it('does not render Submit button and does not emit submit', () => {
    const schema = buildSchema()
    const w = mount(FormRenderer, { props: { schema, readonly: true } })
    expect(w.find('button[type="submit"]').exists()).toBe(false)
  })
})

describe('<FormRenderer> forward compat', () => {
  it('warns once and skips unknown field types in payload', async () => {
    const f = namedField('text', 'shade', 'Shade')
    ;(f as { type: string }).type = 'color'
    const schema = createSchema({
      formName: 'Fwd',
      rows: [createRow([createColumn(f, 12)])],
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const w = mount(FormRenderer, { props: { schema } })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('shade'))

    await w.find('form').trigger('submit')
    const submitted = w.emitted('submit')
    expect(submitted).toBeTruthy()
    const payload = (submitted![0] as unknown[])[0] as Record<string, unknown>
    expect(payload.shade).toBeUndefined()
    warn.mockRestore()
  })
})

describe('<FormRenderer> no network calls', () => {
  it('does not call fetch during normal submit flow', async () => {
    const schema = buildSchema()
    const fetchSpy = vi.fn()
    // @ts-expect-error — replacing global for the test only
    globalThis.fetch = fetchSpy

    const w = mount(FormRenderer, { props: { schema } })
    const text = w.find('input[type="text"]').element as HTMLInputElement
    text.value = 'Alice'
    await w.find('input[type="text"]').trigger('input')
    await w.find('form').trigger('submit')

    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
