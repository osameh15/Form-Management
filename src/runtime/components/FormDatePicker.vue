<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  CalendarSystem,
  FormDatePickerProps,
  FormDensity,
} from '../types'
import {
  formatIsoDate,
  formatJalaliDisplay,
  gregorianDaysInMonth,
  gregorianToJalali,
  jalaliDaysInMonth,
  jalaliToGregorian,
  parseIsoDate,
  todayIn,
  type YearMonthDay,
} from '../utils/jalali'

const props = withDefaults(defineProps<FormDatePickerProps>(), {
  modelValue: null,
  calendar: 'gregorian',
  dateType: 'date',
  dateMode: 'single',
  label: '',
  placeholder: '',
  readonly: false,
  required: false,
  error: false,
  errorMessages: () => [],
  density: 'comfortable',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | string[] | null): void
}>()

const open = ref(false)
const activeCalendar = ref<CalendarSystem>(props.calendar)
watch(() => props.calendar, c => (activeCalendar.value = c))

const GREGORIAN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const JALALI_WEEKDAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const JALALI_MONTHS = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
]

const selectedDates = computed<string[]>(() => {
  const v = props.modelValue
  if (v == null) return []
  if (Array.isArray(v)) return v.filter(s => typeof s === 'string' && s.length > 0)
  if (typeof v === 'string' && v.length > 0) return [v]
  return []
})

const triggerDisplay = computed(() => {
  const dates = selectedDates.value
  if (dates.length === 0) return ''
  const format = (iso: string) => {
    try {
      const g = parseIsoDate(iso)
      return activeCalendar.value === 'jalali'
        ? formatJalaliDisplay(gregorianToJalali(g))
        : formatIsoDate(g)
    }
    catch {
      return iso
    }
  }
  if (props.dateMode === 'range' && dates.length === 2) {
    return `${format(dates[0]!)} → ${format(dates[1]!)}`
  }
  if (props.dateMode === 'multi') {
    return dates.map(format).join(', ')
  }
  return format(dates[0]!)
})

const today = computed(() => todayIn(activeCalendar.value))
const viewYear = ref(today.value.year)
const viewMonth = ref(today.value.month)

watch(activeCalendar, () => {
  const t = todayIn(activeCalendar.value)
  viewYear.value = t.year
  viewMonth.value = t.month
})

watch(open, (isOpen) => {
  if (isOpen) {
    const first = selectedDates.value[0]
    if (first) {
      const g = parseIsoDate(first)
      const view = activeCalendar.value === 'jalali' ? gregorianToJalali(g) : g
      viewYear.value = view.year
      viewMonth.value = view.month
    }
    else {
      const t = todayIn(activeCalendar.value)
      viewYear.value = t.year
      viewMonth.value = t.month
    }
  }
})

const monthLabel = computed(() => {
  const months = activeCalendar.value === 'jalali' ? JALALI_MONTHS : GREGORIAN_MONTHS
  return `${months[viewMonth.value - 1]} ${viewYear.value}`
})

const weekdays = computed(() =>
  activeCalendar.value === 'jalali' ? JALALI_WEEKDAYS : GREGORIAN_WEEKDAYS,
)

interface Cell {
  inMonth: boolean
  y: number
  m: number
  d: number
  iso: string
  isToday: boolean
  isSelected: boolean
  isInRange: boolean
}

function daysInMonth(year: number, month: number): number {
  return activeCalendar.value === 'jalali'
    ? jalaliDaysInMonth(year, month)
    : gregorianDaysInMonth(year, month)
}

/** Convert a Y/M/D in the active calendar to canonical Gregorian ISO. */
function toIso(y: number, m: number, d: number): string {
  const ymd: YearMonthDay = { year: y, month: m, day: d }
  const g = activeCalendar.value === 'jalali' ? jalaliToGregorian(ymd) : ymd
  return formatIsoDate(g)
}

/** Day-of-week index for the FIRST day of the given (active-calendar) month. */
function firstDayWeekIndex(year: number, month: number): number {
  const iso = toIso(year, month, 1)
  const g = parseIsoDate(iso)
  const jsDay = new Date(Date.UTC(g.year, g.month - 1, g.day)).getUTCDay() // 0=Sun..6=Sat
  if (activeCalendar.value === 'gregorian') return jsDay
  // Jalali week starts Saturday → shift so Sat=0..Fri=6
  return (jsDay + 1) % 7
}

const grid = computed<Cell[]>(() => {
  const y = viewYear.value
  const m = viewMonth.value
  const dim = daysInMonth(y, m)
  const lead = firstDayWeekIndex(y, m)
  const cells: Cell[] = []

  // Leading blanks (previous month)
  let prevY = y
  let prevM = m - 1
  if (prevM < 1) {
    prevM = 12
    prevY -= 1
  }
  const prevDim = daysInMonth(prevY, prevM)
  for (let i = 0; i < lead; i += 1) {
    const d = prevDim - lead + 1 + i
    cells.push(makeCell(prevY, prevM, d, false))
  }

  // Current month
  for (let d = 1; d <= dim; d += 1) {
    cells.push(makeCell(y, m, d, true))
  }

  // Trailing blanks (next month) — fill up to 42 cells (6 weeks × 7)
  let nextY = y
  let nextM = m + 1
  if (nextM > 12) {
    nextM = 1
    nextY += 1
  }
  let d = 1
  while (cells.length < 42) {
    cells.push(makeCell(nextY, nextM, d, false))
    d += 1
  }
  return cells
})

function makeCell(y: number, m: number, d: number, inMonth: boolean): Cell {
  const iso = toIso(y, m, d)
  const t = today.value
  const sel = selectedDates.value
  const isSelected = sel.includes(iso)
  let isInRange = false
  if (props.dateMode === 'range' && sel.length === 2) {
    const [start, end] = sel
    if (start && end && iso > start && iso < end) isInRange = true
  }
  return {
    inMonth,
    y, m, d,
    iso,
    isToday: y === t.year && m === t.month && d === t.day,
    isSelected,
    isInRange,
  }
}

function gotoPrev() {
  if (viewMonth.value === 1) {
    viewMonth.value = 12
    viewYear.value -= 1
  }
  else {
    viewMonth.value -= 1
  }
}

function gotoNext() {
  if (viewMonth.value === 12) {
    viewMonth.value = 1
    viewYear.value += 1
  }
  else {
    viewMonth.value += 1
  }
}

function gotoToday() {
  const t = todayIn(activeCalendar.value)
  viewYear.value = t.year
  viewMonth.value = t.month
}

function setCalendar(c: CalendarSystem) {
  if (c === activeCalendar.value) return
  activeCalendar.value = c
}

function pickCell(cell: Cell) {
  if (!cell.inMonth) {
    viewYear.value = cell.y
    viewMonth.value = cell.m
    return
  }
  const iso = cell.iso

  if (props.dateMode === 'single') {
    emit('update:modelValue', iso)
    open.value = false
    return
  }

  if (props.dateMode === 'multi') {
    const current = selectedDates.value.slice()
    const idx = current.indexOf(iso)
    if (idx >= 0) current.splice(idx, 1)
    else current.push(iso)
    emit('update:modelValue', current)
    return
  }

  // range
  const current = selectedDates.value.slice()
  if (current.length !== 1) {
    emit('update:modelValue', [iso])
    return
  }
  const first = current[0]!
  const sorted: [string, string] = first <= iso ? [first, iso] : [iso, first]
  emit('update:modelValue', sorted)
  open.value = false
}

function clear() {
  emit('update:modelValue', props.dateMode === 'single' ? '' : [])
}

const computedDensity = computed<FormDensity>(() => props.density)
</script>

<template>
  <v-menu
    v-model="open"
    :close-on-content-click="false"
    location="bottom start"
    :disabled="readonly"
  >
    <template #activator="{ props: activatorProps }">
      <v-text-field
        v-bind="activatorProps"
        :model-value="triggerDisplay"
        :label="label"
        :placeholder="placeholder"
        :required="required"
        :error="error"
        :error-messages="errorMessages"
        :density="computedDensity"
        prepend-inner-icon="mdi-calendar"
        :append-inner-icon="triggerDisplay ? 'mdi-close' : undefined"
        variant="outlined"
        hide-details="auto"
        readonly
        @click:append-inner.stop="clear"
      />
    </template>

    <v-card
      class="form-datepicker__panel"
      elevation="8"
      min-width="320"
    >
      <div class="form-datepicker__header">
        <v-btn
          icon="mdi-chevron-left"
          variant="text"
          size="small"
          aria-label="Previous month"
          @click="gotoPrev"
        />
        <span class="form-datepicker__month">{{ monthLabel }}</span>
        <v-btn
          icon="mdi-chevron-right"
          variant="text"
          size="small"
          aria-label="Next month"
          @click="gotoNext"
        />
      </div>

      <div class="form-datepicker__calendar-switch">
        <v-btn-toggle
          :model-value="activeCalendar"
          mandatory
          density="compact"
          divided
          variant="outlined"
          @update:model-value="(v: CalendarSystem) => setCalendar(v)"
        >
          <v-btn
            value="gregorian"
            size="small"
          >
            Gregorian
          </v-btn>
          <v-btn
            value="jalali"
            size="small"
          >
            Jalali
          </v-btn>
        </v-btn-toggle>
      </div>

      <div class="form-datepicker__weekdays">
        <span
          v-for="w in weekdays"
          :key="w"
          class="form-datepicker__weekday"
        >{{ w }}</span>
      </div>

      <div class="form-datepicker__grid">
        <button
          v-for="(cell, i) in grid"
          :key="`${cell.iso}-${i}`"
          type="button"
          class="form-datepicker__cell"
          :class="{
            'is-out': !cell.inMonth,
            'is-today': cell.isToday,
            'is-selected': cell.isSelected,
            'is-in-range': cell.isInRange,
          }"
          @click="pickCell(cell)"
        >
          {{ cell.d }}
        </button>
      </div>

      <div class="form-datepicker__footer">
        <v-btn
          variant="text"
          size="small"
          @click="gotoToday"
        >
          Today
        </v-btn>
        <v-spacer />
        <v-btn
          variant="text"
          size="small"
          @click="open = false"
        >
          Done
        </v-btn>
      </div>
    </v-card>
  </v-menu>
</template>

<style scoped>
.form-datepicker__panel {
  padding: 12px;
  border-radius: 12px;
}

.form-datepicker__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px 8px;
}

.form-datepicker__month {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.form-datepicker__calendar-switch {
  display: flex;
  justify-content: center;
  margin: 4px 0 12px;
}

.form-datepicker__weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: 4px;
}

.form-datepicker__weekday {
  text-align: center;
  font-size: 11px;
  text-transform: uppercase;
  opacity: 0.55;
  padding: 4px 0;
}

.form-datepicker__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}

.form-datepicker__cell {
  appearance: none;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 8px 0;
  font: inherit;
  font-size: 13px;
  color: inherit;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease,
    transform 0.16s ease;
}

.form-datepicker__cell:hover {
  background: rgba(var(--v-theme-primary), 0.12);
}

.form-datepicker__cell.is-out {
  opacity: 0.32;
}

.form-datepicker__cell.is-today {
  border-color: rgba(var(--v-theme-primary), 0.55);
  font-weight: 700;
}

.form-datepicker__cell.is-in-range {
  background: rgba(var(--v-theme-primary), 0.16);
}

.form-datepicker__cell.is-selected {
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  border-color: rgb(var(--v-theme-primary));
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(var(--v-theme-primary), 0.35);
}

.form-datepicker__footer {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-top: 10px;
  margin-top: 6px;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}
</style>
