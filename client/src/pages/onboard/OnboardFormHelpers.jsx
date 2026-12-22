import { FiClock } from 'react-icons/fi'
import {
  MONTH_OPTIONS,
  getBirthYears,
  getDaysInMonth,
  calculateDateDuration,
} from './cadetProgrammes'

const BIRTH_YEARS = getBirthYears()

export function BirthdayDropdown({ value, onChange, disabled = false, inputBg = 'bg-navy-950' }) {
  const parts = (value || '').split('-')
  const year = parts[0] || ''
  const month = parts[1] || ''
  const day = parts[2] || ''

  const maxDays = getDaysInMonth(year, month)
  const dayOptions = Array.from({ length: maxDays }, (_, i) => String(i + 1).padStart(2, '0'))

  const update = (nextY, nextM, nextD) => {
    if (!nextY && !nextM && !nextD) {
      onChange('')
      return
    }
    const maxD = getDaysInMonth(nextY, nextM)
    const clampedD = nextD && parseInt(nextD, 10) > maxD ? String(maxD).padStart(2, '0') : nextD
    onChange(`${nextY || ''}-${nextM || ''}-${clampedD || ''}`)
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <select
        disabled={disabled}
        value={year}
        onChange={(e) => update(e.target.value, month, day)}
        aria-label="Birth Year"
        className={`w-full px-2.5 py-2 ${inputBg} border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60`}
      >
        <option value="">Year</option>
        {BIRTH_YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <select
        disabled={disabled}
        value={month}
        onChange={(e) => update(year, e.target.value, day)}
        aria-label="Birth Month"
        className={`w-full px-2.5 py-2 ${inputBg} border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60`}
      >
        <option value="">Month</option>
        {MONTH_OPTIONS.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
      <select
        disabled={disabled}
        value={day}
        onChange={(e) => update(year, month, e.target.value)}
        aria-label="Birth Day"
        className={`w-full px-2.5 py-2 ${inputBg} border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60`}
      >
        <option value="">Day</option>
        {dayOptions.map((d) => (
          <option key={d} value={d}>
            {parseInt(d, 10)}
          </option>
        ))}
      </select>
    </div>
  )
}

export function TrainingPeriodCard({
  title,
  value,
  onChange,
  showDuration = false,
  disabled = false,
  inputBg = 'bg-navy-950',
}) {
  const period = value || { commencedDate: '', completionDate: '' }
  const duration = showDuration
    ? calculateDateDuration(period.commencedDate, period.completionDate)
    : null

  return (
    <div className="p-3.5 rounded-xl bg-navy-950/60 border border-navy-800 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">{title}</span>
        {showDuration && (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <FiClock size={11} />
            {duration ? `Duration: ${duration.formatted}` : 'Duration: Auto-calculated'}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] text-navy-400 mb-1">Commenced Date</label>
          <input
            type="date"
            disabled={disabled}
            style={{ colorScheme: 'dark' }}
            onClick={(e) => !disabled && e.currentTarget.showPicker?.()}
            value={period.commencedDate || ''}
            onChange={(e) => onChange({ ...period, commencedDate: e.target.value })}
            className={`w-full px-3 py-2 ${inputBg} border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60 cursor-pointer`}
          />
        </div>
        <div>
          <label className="block text-[11px] text-navy-400 mb-1">Completion Date</label>
          <input
            type="date"
            disabled={disabled}
            style={{ colorScheme: 'dark' }}
            onClick={(e) => !disabled && e.currentTarget.showPicker?.()}
            value={period.completionDate || ''}
            onChange={(e) => onChange({ ...period, completionDate: e.target.value })}
            className={`w-full px-3 py-2 ${inputBg} border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60 cursor-pointer`}
          />
        </div>
      </div>
    </div>
  )
}
