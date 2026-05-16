import type { FieldType } from '../types'

export interface PaletteItem {
  type: FieldType
  label: string
  description: string
  /** Vuetify color name (or any CSS color) used by the palette item's icon avatar. */
  color: string
  /** MDI icon name rendered inside the avatar via `<v-icon>`. */
  icon: string
}

export const PALETTE_ITEMS: ReadonlyArray<PaletteItem> = [
  {
    type: 'text',
    label: 'Text',
    description: 'Single-line text input',
    color: 'primary',
    icon: 'mdi-form-textbox',
  },
  {
    type: 'number',
    label: 'Number',
    description: 'Numeric input with optional unit',
    color: 'success',
    icon: 'mdi-numeric',
  },
  {
    type: 'select',
    label: 'Select',
    description: 'Dropdown of pre-defined options',
    color: 'info',
    icon: 'mdi-form-dropdown',
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    description: 'Boolean true / false toggle',
    color: 'warning',
    icon: 'mdi-checkbox-marked',
  },
  {
    type: 'textarea',
    label: 'Textarea',
    description: 'Multi-line text input',
    color: 'secondary',
    icon: 'mdi-form-textarea',
  },
  {
    type: 'date',
    label: 'Date',
    description: 'Date / datetime / time picker',
    color: 'error',
    icon: 'mdi-calendar',
  },
]
