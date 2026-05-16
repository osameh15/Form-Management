import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormDatePicker from '../src/runtime/components/FormDatePicker.vue'
import { gregorianToJalali, parseIsoDate, formatJalaliDisplay } from '../src/runtime/utils/jalali'

describe('<FormDatePicker> mounting', () => {
  it('renders a trigger v-text-field with the empty placeholder when no value', () => {
    const w = mount(FormDatePicker, {
      props: { modelValue: '', label: 'Pick a date', placeholder: 'Choose…' },
    })
    const trigger = w.find('input[type="text"]')
    expect(trigger.exists()).toBe(true)
    // The trigger is rendered as a Vuetify v-text-field bound to a v-menu activator.
    // The input value should be empty when no model value.
    expect((trigger.element as HTMLInputElement).value).toBe('')
  })

  it('renders the Gregorian display for a single value when calendar=gregorian', () => {
    const w = mount(FormDatePicker, {
      props: {
        modelValue: '2024-03-20',
        calendar: 'gregorian',
        dateMode: 'single',
      },
    })
    const trigger = w.find('input[type="text"]')
    expect((trigger.element as HTMLInputElement).value).toBe('2024-03-20')
  })

  it('renders the Jalali display for the same value when calendar=jalali', () => {
    const w = mount(FormDatePicker, {
      props: {
        modelValue: '2024-03-20',
        calendar: 'jalali',
        dateMode: 'single',
      },
    })
    const trigger = w.find('input[type="text"]')
    const j = gregorianToJalali(parseIsoDate('2024-03-20'))
    expect((trigger.element as HTMLInputElement).value).toBe(formatJalaliDisplay(j))
  })

  it('shows a range as "start → end"', () => {
    const w = mount(FormDatePicker, {
      props: {
        modelValue: ['2024-03-20', '2024-04-05'],
        calendar: 'gregorian',
        dateMode: 'range',
      },
    })
    const v = (w.find('input[type="text"]').element as HTMLInputElement).value
    expect(v).toMatch(/2024-03-20/)
    expect(v).toMatch(/2024-04-05/)
    expect(v).toContain('→')
  })

  it('shows multi-selection as comma-separated dates', () => {
    const w = mount(FormDatePicker, {
      props: {
        modelValue: ['2024-03-20', '2024-04-05', '2024-05-01'],
        calendar: 'gregorian',
        dateMode: 'multi',
      },
    })
    const v = (w.find('input[type="text"]').element as HTMLInputElement).value
    expect(v.split(',').length).toBe(3)
  })

  it('emits empty value when clear (mdi-close) is clicked on a single value', async () => {
    const w = mount(FormDatePicker, {
      props: {
        modelValue: '2024-03-20',
        calendar: 'gregorian',
        dateMode: 'single',
      },
      attachTo: document.body,
    })
    // append-inner-icon is mdi-close when value present.
    const closeIcon = w.find('.mdi-close')
    expect(closeIcon.exists()).toBe(true)
    await closeIcon.trigger('click')
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = (emitted![0] as unknown[])[0]
    expect(payload).toBe('')
    w.unmount()
  })
})
