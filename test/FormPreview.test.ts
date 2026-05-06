import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FormPreview from '../src/runtime/components/FormPreview.vue'
import {
  createField,
  createColumn,
  createRow,
  createSchema,
} from '../src/runtime/schema/defaults'
import type { FormField, FormSchema } from '../src/runtime/types'

function namedField(type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea' | 'date', name: string, label = name): FormField {
  const f = createField(type)
  f.name = name
  f.label = label
  return f
}

function buildSchema(): FormSchema {
  const text = namedField('text', 'operator', 'Operator')
  const num = namedField('number', 'qty', 'Quantity')
  const sel = namedField('select', 'shift', 'Shift')
  ;(sel as Extract<FormField, { type: 'select' }>).options = ['Day', 'Night']
  const chk = namedField('checkbox', 'urgent', 'Urgent')
  const ta = namedField('textarea', 'notes', 'Notes')
  const dt = namedField('date', 'when', 'When')
  return createSchema({
    formName: 'Daily Inspection',
    rows: [
      createRow([createColumn(text, 6), createColumn(num, 6)]),
      createRow([createColumn(sel, 6), createColumn(chk, 6)]),
      createRow([createColumn(ta, 12)]),
      createRow([createColumn(dt, 12)]),
    ],
  })
}

describe('<FormPreview>', () => {
  it('renders the formName as a heading', () => {
    const w = mount(FormPreview, { props: { schema: buildSchema() } })
    expect(w.find('.form-preview-title').text()).toBe('Daily Inspection')
  })

  it('renders one input per supported field type', () => {
    const w = mount(FormPreview, { props: { schema: buildSchema() } })
    expect(w.find('input[type="text"]').exists()).toBe(true)
    expect(w.find('input[type="number"]').exists()).toBe(true)
    expect(w.find('select').exists()).toBe(true)
    expect(w.find('input[type="checkbox"]').exists()).toBe(true)
    expect(w.find('textarea').exists()).toBe(true)
    expect(w.find('input[type="date"]').exists()).toBe(true)
  })

  it('marks every form control as readonly or disabled', () => {
    const w = mount(FormPreview, { props: { schema: buildSchema() } })
    for (const el of w.findAll('input, textarea, select')) {
      const node = el.element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      const isCheckbox = node.tagName === 'INPUT' && (node as HTMLInputElement).type === 'checkbox'
      // checkboxes use disabled, others use readonly or disabled (selects)
      if (isCheckbox || node.tagName === 'SELECT') {
        expect((node as HTMLInputElement).disabled).toBe(true)
      }
      else {
        expect((node as HTMLInputElement).readOnly).toBe(true)
      }
    }
  })

  it('does not render a submit button', () => {
    const w = mount(FormPreview, { props: { schema: buildSchema() } })
    expect(w.find('button[type="submit"]').exists()).toBe(false)
  })

  it('coerces 1 to checked for checkbox initial values', () => {
    const w = mount(FormPreview, {
      props: {
        schema: buildSchema(),
        submission: { values: { urgent: 1 } },
      },
    })
    const checkbox = w.find('input[type="checkbox"]').element as HTMLInputElement
    expect(checkbox.checked).toBe(true)
  })

  it('renders the empty slot when schema has no rows', () => {
    const empty = createSchema({ formName: 'Empty' })
    const w = mount(FormPreview, {
      props: { schema: empty },
      slots: { empty: '<p class="x">none</p>' },
    })
    expect(w.find('.x').exists()).toBe(true)
  })

  it('warns once and skips unknown field types', () => {
    const f = namedField('text', 'shade', 'Shade')
    ;(f as { type: string }).type = 'color'
    const schema = createSchema({
      formName: 'Fwd',
      rows: [createRow([createColumn(f, 12)])],
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const w = mount(FormPreview, { props: { schema } })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('shade'))
    expect(w.find('input').exists()).toBe(false)
    warn.mockRestore()
  })
})
