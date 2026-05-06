import type { FieldType } from '../types'

export interface PaletteItem {
  type: FieldType
  label: string
  description: string
  /** CSS color used by the palette item's icon avatar. */
  color: string
  /** Component name from `runtime/components/icons` to render inside the avatar. */
  icon:
    | 'IconText'
    | 'IconNumber'
    | 'IconSelect'
    | 'IconCheckbox'
    | 'IconTextarea'
    | 'IconCalendar'
}

export const PALETTE_ITEMS: ReadonlyArray<PaletteItem> = [
  {
    type: 'text',
    label: 'Text',
    description: 'Single-line text input',
    color: '#00ffff',
    icon: 'IconText',
  },
  {
    type: 'number',
    label: 'Number',
    description: 'Numeric input with optional unit',
    color: '#30e0a1',
    icon: 'IconNumber',
  },
  {
    type: 'select',
    label: 'Select',
    description: 'Dropdown of pre-defined options',
    color: '#77b8f1',
    icon: 'IconSelect',
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    description: 'Boolean true / false toggle',
    color: '#ffd700',
    icon: 'IconCheckbox',
  },
  {
    type: 'textarea',
    label: 'Textarea',
    description: 'Multi-line text input',
    color: '#9b8cff',
    icon: 'IconTextarea',
  },
  {
    type: 'date',
    label: 'Date',
    description: 'Date / datetime / time picker',
    color: '#ff8c69',
    icon: 'IconCalendar',
  },
]
