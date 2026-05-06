import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import FormBuilder from '../src/runtime/components/FormBuilder.vue'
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
): FormField {
  const f = createField(type)
  f.name = name
  f.label = label
  return f
}

function makeDataTransfer(): DataTransfer {
  const data: Record<string, string> = {}
  return {
    types: [] as unknown as ReadonlyArray<string>,
    effectAllowed: 'move',
    dropEffect: 'move',
    setData(format: string, value: string) {
      data[format] = value
    },
    getData(format: string) {
      return data[format] ?? ''
    },
    clearData() {
      for (const k of Object.keys(data)) Reflect.deleteProperty(data, k)
    },
    setDragImage() {},
    files: { length: 0 } as unknown as FileList,
    items: { length: 0 } as unknown as DataTransferItemList,
  } as unknown as DataTransfer
}

describe('<FormBuilder> mounting', () => {
  it('shows the empty-canvas state for a fresh schema', () => {
    const schema = createSchema({ formName: 'Inspection' })
    const w = mount(FormBuilder, { props: { schema } })
    expect(w.find('.form-builder-canvas-empty').exists()).toBe(true)
    expect(w.find('.form-builder-canvas-empty-title').text()).toMatch(/Drop Fields Here/)
  })

  it('loads an existing schema with rows × columns onto the canvas', () => {
    const a = namedField('text', 'a', 'A')
    const b = namedField('text', 'b', 'B')
    const c = namedField('number', 'c', 'C')
    const schema = createSchema({
      formName: 'Loaded',
      rows: [
        createRow([createColumn(a, 6), createColumn(b, 6)]),
        createRow([createColumn(c, 12)]),
      ],
    })
    const w = mount(FormBuilder, { props: { schema } })
    expect(w.findAll('.form-builder-row')).toHaveLength(2)
    expect(w.findAll('.form-builder-field-card')).toHaveLength(3)
    expect(w.find('.form-builder-field-card--selected').exists()).toBe(false)
  })
})

describe('<FormBuilder> palette → canvas', () => {
  it('drag from palette to empty canvas adds a single-column row with the chosen type', async () => {
    const schema = createSchema({ formName: 'New' })
    const w = mount(FormBuilder, { props: { schema } })

    const paletteText = w.findAll('.form-builder-palette-item')[0]
    await paletteText.trigger('dragstart', { dataTransfer: makeDataTransfer() })
    await w
      .find('.form-builder-canvas-empty')
      .trigger('drop', { dataTransfer: makeDataTransfer() })

    const updated = w.emitted('update:schema')
    expect(updated).toBeTruthy()
    const last = (updated![updated!.length - 1] as unknown[])[0] as FormSchema
    expect(last.rows).toHaveLength(1)
    expect(last.rows[0].columns).toHaveLength(1)
    expect(last.rows[0].columns[0].colSpan).toBe(12)
    expect(last.rows[0].columns[0].field.type).toBe('text')
  })
})

describe('<FormBuilder> property panel', () => {
  it('auto-generates camelCase name from label until manually edited', async () => {
    const f = namedField('text', '', '')
    const schema = createSchema({
      formName: 'Auto',
      rows: [createRow([createColumn(f, 12)])],
    })
    const w = mount(FormBuilder, { props: { schema } })

    await w.find('.form-builder-field-card').trigger('click')

    const labelInput = w.find('.form-builder-prop input.form-builder-prop-input')
    await labelInput.setValue('Operator Name')
    await labelInput.trigger('input')

    const nameInput = w.findAll('input.form-builder-prop-input')[1]
    expect((nameInput.element as HTMLInputElement).value).toBe('operatorName')

    // Manually edit the name; subsequent label edits MUST NOT overwrite it.
    await nameInput.setValue('myCustomName')
    await nameInput.trigger('input')

    await labelInput.setValue('Different Label')
    await labelInput.trigger('input')

    expect((nameInput.element as HTMLInputElement).value).toBe('myCustomName')
  })

  it('updates select options from a textarea (one per line)', async () => {
    const f = namedField('select', 'shift', 'Shift')
    const schema = createSchema({
      formName: 'Sel',
      rows: [createRow([createColumn(f, 12)])],
    })
    const w = mount(FormBuilder, { props: { schema } })
    await w.find('.form-builder-field-card').trigger('click')
    const textarea = w.find('textarea.form-builder-prop-input')
    expect(textarea.exists()).toBe(true)
    await textarea.setValue('Red\nGreen\nBlue\n\n')

    const updated = w.emitted('update:schema') as unknown[][] | undefined
    expect(updated).toBeTruthy()
    const last = updated![updated!.length - 1][0] as FormSchema
    const opts = (last.rows[0].columns[0].field as { options: string[] }).options
    expect(opts).toEqual(['Red', 'Green', 'Blue'])
  })
})

describe('<FormBuilder> save', () => {
  it('blocks save and surfaces validation when schema invalid', async () => {
    const schema = createSchema({ formName: '' })
    const onValidationFailure = vi.fn()
    const w = mount(FormBuilder, { props: { schema, onValidationFailure } })

    const buttons = w.findAll('button.form-builder-btn')
    const saveBtn = buttons.find(b => b.text().match(/Save/))!
    await saveBtn.trigger('click')

    expect(w.emitted('save')).toBeFalsy()
    expect(onValidationFailure).toHaveBeenCalled()
  })

  it('emits @save with full schema when valid', async () => {
    const f = namedField('text', 'op', 'Operator')
    f.required = true
    const schema = createSchema({
      formName: 'Inspection',
      rows: [createRow([createColumn(f, 12)])],
    })
    const w = mount(FormBuilder, { props: { schema } })

    const buttons = w.findAll('button.form-builder-btn')
    const saveBtn = buttons.find(b => b.text().match(/Save/))!
    await saveBtn.trigger('click')

    expect(w.emitted('save')).toBeTruthy()
    const payload = (w.emitted('save')![0] as unknown[])[0] as FormSchema
    expect(payload.formName).toBe('Inspection')
    expect(payload.rows[0].columns[0].field.name).toBe('op')
  })
})

describe('<FormBuilder> remove field', () => {
  it('removes the selected field and prunes empty rows', async () => {
    const a = namedField('text', 'a', 'A')
    const b = namedField('text', 'b', 'B')
    const schema = createSchema({
      formName: 'Rem',
      rows: [
        createRow([createColumn(a, 12)]),
        createRow([createColumn(b, 12)]),
      ],
    })
    const w = mount(FormBuilder, { props: { schema } })

    const deleteBtn = w.findAll('.form-builder-field-delete')[0]
    await deleteBtn.trigger('click')

    const updated = w.emitted('update:schema') as unknown[][] | undefined
    const last = updated![updated!.length - 1][0] as FormSchema
    expect(last.rows).toHaveLength(1)
    expect(last.rows[0].columns[0].field.name).toBe('b')
  })
})

describe('<FormBuilder> preview button', () => {
  it('is disabled when canvas is empty', () => {
    const schema = createSchema({ formName: 'Empty' })
    const w = mount(FormBuilder, { props: { schema } })
    const buttons = w.findAll('button.form-builder-btn')
    const previewBtn = buttons.find(b => b.text().match(/Preview/))!
    expect((previewBtn.element as HTMLButtonElement).disabled).toBe(true)
  })

  it('opens overlay when clicked with at least one field', async () => {
    const f = namedField('text', 'a', 'A')
    const schema = createSchema({
      formName: 'P',
      rows: [createRow([createColumn(f, 12)])],
    })
    const w = mount(FormBuilder, {
      props: { schema },
      attachTo: document.body,
    })
    const buttons = w.findAll('button.form-builder-btn')
    const previewBtn = buttons.find(b => b.text().match(/Preview/))!
    await previewBtn.trigger('click')
    // Overlay is teleported to body — query through document.
    expect(document.querySelector('.form-builder-overlay')).toBeTruthy()
    expect(w.emitted('preview')).toBeTruthy()
    w.unmount()
  })
})
