const dateFmt = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
const dateTimeFmt = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Las fechas LocalDate llegan como 'YYYY-MM-DD'; se interpretan en hora local para no desfasar el día. */
export function parseDate(value) {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

export const fmtDate = (v) => (v ? dateFmt.format(parseDate(v)) : '—')
export const fmtDateTime = (v) => (v ? dateTimeFmt.format(parseDate(v)) : '—')
export const fmtKg = (v) => (v == null ? '—' : `${Number(v).toFixed(1)} kg`)
export const record = (b) => `${b.wins}-${b.losses}-${b.draws}`

export const ROLE_LABEL = { SUPERADMIN: 'SuperAdmin', BOXER: 'Boxeador', COACH: 'Entrenador' }
export const GENDER_LABEL = { MALE: 'Varonil', FEMALE: 'Femenil' }

export const STATUS = {
  verification: {
    PENDING: ['Pendiente', 'badge-outline'],
    VERIFIED: ['Verificado', 'badge-navy'],
    REJECTED: ['Rechazado', 'badge-red'],
  },
  document: {
    PENDING: ['Pendiente', 'badge-outline'],
    APPROVED: ['Aprobado', 'badge-navy'],
    REJECTED: ['Rechazado', 'badge-red'],
  },
  event: {
    DRAFT: ['Borrador', 'badge-muted'],
    PUBLISHED: ['Convocatoria abierta', 'badge-red'],
    CLOSED: ['Cartelera cerrada', 'badge-navy'],
    FINISHED: ['Finalizado', 'badge-black'],
    CANCELLED: ['Cancelado', 'badge-muted'],
  },
  application: {
    PENDING: ['Pendiente', 'badge-outline'],
    ACCEPTED: ['Aceptado', 'badge-navy'],
    REJECTED: ['Rechazado', 'badge-red'],
  },
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
