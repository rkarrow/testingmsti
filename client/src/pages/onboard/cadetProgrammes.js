export const PROGRAMMES = {
  NOC: {
    code: 'NOC',
    label: 'Navigation Officer Cadets (NOC)',
    shortLabel: 'NOC',
    maxBatch: 50,
  },
  EOC: {
    code: 'EOC',
    label: 'Engineering Officer Cadets (EOC)',
    shortLabel: 'EOC',
    maxBatch: 30,
  },
}

export const normalizeProgramme = (stream) => {
  if (stream === 'Deck' || stream === 'NOC') return 'NOC'
  if (stream === 'Engine' || stream === 'EOC') return 'EOC'
  return 'NOC'
}

export const getProgrammeLabel = (stream) => {
  const code = normalizeProgramme(stream)
  return PROGRAMMES[code]?.label || stream
}

export const getProgrammeShort = (stream) => {
  const code = normalizeProgramme(stream)
  return PROGRAMMES[code]?.shortLabel || stream
}

export const getBatchOptions = (stream) => {
  const code = normalizeProgramme(stream)
  const max = PROGRAMMES[code]?.maxBatch || 50
  return Array.from({ length: max }, (_, i) => `Batch ${i + 1}`)
}

export const isBatchValidForProgramme = (batch, stream) => {
  if (!batch) return true
  const options = getBatchOptions(stream)
  return options.includes(batch)
}

export const calculateDateDuration = (startDateStr, endDateStr) => {
  if (!startDateStr || !endDateStr) return null
  const start = new Date(`${startDateStr}T00:00:00`)
  const end = new Date(`${endDateStr}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return null
  }

  const totalDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1

  let years = end.getFullYear() - start.getFullYear()
  let months = end.getMonth() - start.getMonth()
  let days = end.getDate() - start.getDate()

  if (days < 0) {
    months -= 1
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate()
    days += prevMonthLastDay
  }
  if (months < 0) {
    years -= 1
    months += 12
  }

  const parts = []
  if (years > 0) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`)
  if (months > 0) parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`)
  if (days > 0 || parts.length === 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`)

  return {
    totalDays,
    years,
    months,
    days,
    formatted: `${parts.join(' ')} (${totalDays} days)`,
  }
}

export const MONTH_OPTIONS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

export const getBirthYears = () => {
  const currentYear = new Date().getFullYear()
  const years = []
  for (let y = currentYear - 15; y >= 1965; y--) {
    years.push(String(y))
  }
  return years
}

export const getDaysInMonth = (year, month) => {
  const y = parseInt(year, 10) || 2000
  const m = parseInt(month, 10) || 1
  return new Date(y, m, 0).getDate()
}
