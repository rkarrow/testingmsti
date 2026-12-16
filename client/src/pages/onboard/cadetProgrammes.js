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
