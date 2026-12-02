/**
 * Backend simulado para el modo demo (GitHub Pages).
 * Reproduce en el navegador las rutas y reglas de negocio de la API de Spring Boot
 * (RN-01 a RN-14) sobre una base en memoria que se guarda en localStorage.
 */
import seed from './seed.json'

const DB_KEY = 'ringmatch.demo.db'
const SEED_DATE = '2026-12-02'
const MAX_WEIGHT_DIFF = 3
const MAX_MINOR_AGE_DIFF = 2
const MAX_BOUTS_DIFF = 10
const PUBLIC_STATUSES = ['PUBLISHED', 'CLOSED', 'FINISHED']
const TRANSITIONS = {
  DRAFT: ['PUBLISHED', 'CANCELLED'],
  PUBLISHED: ['CLOSED', 'CANCELLED'],
  CLOSED: ['PUBLISHED', 'FINISHED'],
  FINISHED: [],
  CANCELLED: [],
}

// ---------------------------------------------------------------- utilidades

export class ApiError extends Error {
  constructor(status, message, fieldErrors) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}
const bad = (m) => new ApiError(400, m)
const unauthorized = (m = 'Inicia sesión para continuar.') => new ApiError(401, m)
const forbidden = (m = 'No tienes permiso para esta acción.') => new ApiError(403, m)
const notFound = (m = 'Recurso no encontrado.') => new ApiError(404, m)
const conflict = (m) => new ApiError(409, m)

const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' })
const nowISO = () => new Date().toISOString().slice(0, 19)
const ageOf = (birth, on = todayISO()) => {
  const [y, m, d] = birth.split('-').map(Number)
  const [ty, tm, td] = on.split('-').map(Number)
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0)
}
const addDays = (iso, days) => {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10) + iso.slice(10)
}
const clone = (o) => JSON.parse(JSON.stringify(o))

// ---------------------------------------------------------------- base de datos

function freshDb() {
  const db = clone(seed)
  // Las fechas del evento se recorren para que la convocatoria siga abierta el día que se visite la demo.
  const shift = Math.max(0, Math.round((Date.parse(todayISO()) - Date.parse(SEED_DATE)) / 86400000))
  db.events.forEach((e) => {
    e.eventDate = addDays(e.eventDate, shift)
    e.applicationDeadline = addDays(e.applicationDeadline, shift)
  })
  db.seq = 1000
  return db
}

let db = load()
const files = new Map() // archivos subidos en esta sesión (Blob)

function load() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* almacenamiento no disponible */ }
  return freshDb()
}
function save() {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)) } catch { /* sin persistencia */ }
}
export function resetDemo() {
  db = freshDb()
  files.clear()
  save()
}
const nextId = () => ++db.seq

// ---------------------------------------------------------------- consultas

const byId = (list, id, msg) => {
  const x = list.find((i) => i.id === Number(id))
  if (!x) throw notFound(msg)
  return x
}
const user = (id) => db.users.find((u) => u.id === id)
const fullName = (u) => (u ? `${u.firstName} ${u.lastName}` : '—')
const state = (id) => db.catalogs.states.find((s) => s.id === id)
const municipality = (id) => db.catalogs.municipalities.find((m) => m.id === id)
const commission = (id) => db.catalogs.commissions.find((c) => c.id === id)
const gym = (id) => db.gyms.find((g) => g.id === id)
const coach = (id) => db.coaches.find((c) => c.id === id)
const doc = (id) => db.documents.find((d) => d.id === id)
const boxer = (id) => db.boxers.find((b) => b.id === id)

function categoryFor(b) {
  if (b.currentWeightKg == null || !b.gender) return null
  return db.catalogs.weightCategories
    .filter((c) => c.gender === b.gender)
    .sort((a, c) => a.minKg - c.minKg)
    .find((c) => b.currentWeightKg > c.minKg && b.currentWeightKg <= c.maxKg) || null
}
const boxerCategory = (b) => categoryFor(b)
const boxerAge = (b) => ageOf(b.birthDate)
const totalBouts = (b) => b.wins + b.losses + b.draws

// ---------------------------------------------------------------- DTOs

const userDto = (u) => ({
  id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone ?? null,
  role: u.role, active: u.active, createdAt: u.createdAt,
})
const docSummary = (d) => d && ({ id: d.id, originalName: d.originalName, status: d.status, reviewNotes: d.reviewNotes ?? null, uploadedAt: d.uploadedAt })
const municipalityDto = (m) => ({ id: m.id, name: m.name, stateId: m.stateId, stateName: state(m.stateId)?.name ?? null })
const commissionDto = (c) => ({ ...c, stateName: c.stateId ? state(c.stateId)?.name ?? null : null })
function gymDto(g) {
  if (!g) return null
  const m = municipality(g.municipalityId)
  return {
    id: g.id, name: g.name, address: g.address ?? null, phone: g.phone ?? null,
    municipalityId: m?.id ?? null, municipalityName: m?.name ?? null, stateId: m?.stateId ?? null,
    stateName: m ? state(m.stateId)?.name ?? null : null, coachName: fullName(user(coach(g.coachId)?.userId)),
  }
}
function coachDto(c) {
  const com = commission(c.commissionId)
  return {
    id: c.id, user: userDto(user(c.userId)), licenseNumber: c.licenseNumber ?? null, affiliationNumber: c.affiliationNumber ?? null,
    commissionId: com?.id ?? null, commissionName: com?.name ?? null, verificationStatus: c.verificationStatus,
    licenseDocument: docSummary(doc(c.licenseDocId)), gym: gymDto(db.gyms.find((g) => g.coachId === c.id)),
  }
}
function boxerDto(b) {
  const wc = boxerCategory(b)
  const age = boxerAge(b)
  const c = coach(b.coachId)
  return {
    id: b.id, firstName: b.firstName, lastName: b.lastName, fullName: `${b.firstName} ${b.lastName}`, birthDate: b.birthDate,
    age, minor: age < 18, gender: b.gender, currentWeightKg: b.currentWeightKg ?? null,
    weightCategoryId: wc?.id ?? null, weightCategoryName: wc?.name ?? null,
    yearsExperience: b.yearsExperience, wins: b.wins, losses: b.losses, draws: b.draws, guardianName: b.guardianName ?? null,
    verificationStatus: b.verificationStatus, gymId: b.gymId ?? null, gymName: gym(b.gymId)?.name ?? null,
    coachId: c?.id ?? null, coachName: c ? fullName(user(c.userId)) : null, independent: b.userId != null,
    birthCertificate: docSummary(doc(b.birthCertDocId)),
  }
}
function card(b) {
  const age = boxerAge(b)
  return {
    id: b.id, fullName: `${b.firstName} ${b.lastName}`, age, minor: age < 18, gender: b.gender,
    weightKg: b.currentWeightKg ?? null, categoryName: boxerCategory(b)?.name ?? null, yearsExperience: b.yearsExperience,
    wins: b.wins, losses: b.losses, draws: b.draws, gymName: gym(b.gymId)?.name ?? null,
  }
}
const applicationsOpen = (e) => e.status === 'PUBLISHED' && todayISO() <= e.applicationDeadline
function eventDto(e) {
  const m = municipality(e.municipalityId)
  const c = commission(e.commissionId)
  const org = coach(e.organizerCoachId)
  return {
    id: e.id, name: e.name, description: e.description ?? null, eventDate: e.eventDate, applicationDeadline: e.applicationDeadline,
    venue: e.venue, municipalityId: m?.id ?? null, municipalityName: m?.name ?? null, stateId: m?.stateId ?? null,
    stateName: m ? state(m.stateId)?.name ?? null : null, commissionId: c?.id ?? null, commissionName: c?.acronym ?? null,
    status: e.status, organizerId: org.id, organizerUserId: org.userId, organizerName: fullName(user(org.userId)),
    gymName: db.gyms.find((g) => g.coachId === org.id)?.name ?? null,
    applicationsCount: db.applications.filter((a) => a.eventId === e.id).length,
    boutsCount: db.bouts.filter((b) => b.eventId === e.id).length, applicationsOpen: applicationsOpen(e),
  }
}
const hasBout = (eventId, boxerId) => db.bouts.some((b) => b.eventId === eventId && (b.redId === boxerId || b.blueId === boxerId))
function applicationDto(a) {
  const e = byId(db.events, a.eventId)
  return {
    id: a.id, eventId: e.id, eventName: e.name, eventDate: e.eventDate, eventStatus: e.status, boxer: boxerDto(boxer(a.boxerId)),
    status: a.status, appliedAt: a.appliedAt, appliedByName: fullName(user(a.appliedByUserId)), hasBout: hasBout(e.id, a.boxerId),
  }
}
const boutDto = (b) => ({
  id: b.id, eventId: b.eventId, boutOrder: b.boutOrder, rounds: b.rounds,
  weightCategoryName: boxerCategory(boxer(b.redId))?.name ?? null,
  red: card(boxer(b.redId)), blue: card(boxer(b.blueId)), result: b.result, compatibilityScore: b.compatibilityScore,
})
function documentDto(d) {
  const b = boxer(d.boxerId)
  const c = coach(d.coachId)
  const type = db.catalogs.documentTypes.find((t) => t.code === d.typeCode)
  return {
    id: d.id, typeCode: d.typeCode, typeName: type?.name ?? d.typeCode, originalName: d.originalName, contentType: d.contentType,
    sizeBytes: d.sizeBytes, status: d.status, reviewNotes: d.reviewNotes ?? null, uploadedAt: d.uploadedAt, reviewedAt: d.reviewedAt ?? null,
    uploadedByName: fullName(user(d.uploadedByUserId)), subjectKind: b ? 'BOXER' : 'COACH',
    subjectName: b ? `${b.firstName} ${b.lastName}` : fullName(user(c?.userId)),
    subjectBirthDate: b?.birthDate ?? null, subjectAge: b ? boxerAge(b) : null, licenseNumber: c?.licenseNumber ?? null,
  }
}
const page = (list, p = 0, size = 12) => {
  const n = Math.min(Math.max(Number(size) || 12, 1), 100)
  const i = Math.max(Number(p) || 0, 0)
  return { content: list.slice(i * n, i * n + n), page: i, size: n, totalElements: list.length, totalPages: Math.ceil(list.length / n) }
}

// ---------------------------------------------------------------- matchmaking (RN-07 a RN-12)

export function evaluate(a, b) {
  const violations = []
  const warnings = []
  if (a.id === b.id) violations.push('Un peleador no puede enfrentarse a sí mismo.')
  if (a.gender !== b.gender) violations.push('RN-07: los peleadores deben ser del mismo sexo.')
  const ca = boxerCategory(a)
  const cb = boxerCategory(b)
  if (!ca || !cb) violations.push('RN-07: ambos peleadores deben tener categoría de peso asignada.')
  else if (ca.id !== cb.id) violations.push('RN-07: los peleadores deben ser de la misma categoría de peso.')
  const weightDiff = Math.round(Math.abs(a.currentWeightKg - b.currentWeightKg) * 10) / 10
  if (weightDiff > MAX_WEIGHT_DIFF) violations.push(`RN-08: la diferencia de peso (${weightDiff} kg) supera ${MAX_WEIGHT_DIFF} kg.`)
  const ageA = boxerAge(a)
  const ageB = boxerAge(b)
  const ageDiff = Math.abs(ageA - ageB)
  if ((ageA < 18) !== (ageB < 18)) violations.push('RN-09: no se puede emparejar a un menor de edad con un adulto.')
  else if (ageA < 18 && ageDiff > MAX_MINOR_AGE_DIFF) violations.push(`RN-09: entre menores la diferencia de edad máxima es de ${MAX_MINOR_AGE_DIFF} años.`)
  else if (ageA >= 18 && ageDiff > 10) warnings.push(`Diferencia de edad de ${ageDiff} años.`)
  const boutsDiff = Math.abs(totalBouts(a) - totalBouts(b))
  if (boutsDiff > MAX_BOUTS_DIFF) violations.push(`RN-10: la diferencia de peleas disputadas (${boutsDiff}) supera ${MAX_BOUTS_DIFF}.`)
  const expDiff = Math.abs(a.yearsExperience - b.yearsExperience)
  if (expDiff > 3) warnings.push(`Diferencia de experiencia de ${expDiff} años.`)
  const w = Math.max(0, 1 - weightDiff / MAX_WEIGHT_DIFF)
  const e = Math.max(0, 1 - boutsDiff / MAX_BOUTS_DIFF)
  const g = Math.max(0, 1 - ageDiff / 10)
  const score = Math.round(40 * w + 35 * e + 25 * g)
  return { allowed: violations.length === 0, violations, warnings, score, weightDiff, ageDiff, boutsDiff, expDiff }
}

// ---------------------------------------------------------------- sesión

function authUser(headers) {
  const h = headers?.Authorization || headers?.authorization || ''
  const m = /^Bearer demo\.(\d+)$/.exec(h)
  if (!m) return null
  const u = user(Number(m[1]))
  return u && u.active ? u : null
}
const authResponse = (u) => ({ token: `demo.${u.id}`, expiresIn: 86400, user: userDto(u) })
const coachOf = (u) => db.coaches.find((c) => c.userId === u.id)
const boxerOf = (u) => db.boxers.find((b) => b.userId === u.id)
function ownEvent(u, id) {
  const e = byId(db.events, id, 'Evento no encontrado.')
  if (e.organizerCoachId !== coachOf(u)?.id) throw notFound('Evento no encontrado.')
  return e
}
function rosterBoxer(u, id) {
  const b = db.boxers.find((x) => x.id === Number(id) && x.coachId === coachOf(u)?.id && x.active)
  if (!b) throw notFound('Peleador no encontrado.')
  return b
}
function visibleEvent(u, id) {
  const e = byId(db.events, id, 'Evento no encontrado.')
  if (!PUBLIC_STATUSES.includes(e.status) && coach(e.organizerCoachId).userId !== u?.id) throw notFound('Evento no encontrado.')
  return e
}

// ---------------------------------------------------------------- reglas de escritura

const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/
function newUser({ email, password, firstName, lastName, phone }, role) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!normalized || !firstName || !lastName) throw bad('Completa los campos obligatorios.')
  if (!PASSWORD_RE.test(password || '')) throw new ApiError(400, 'Revisa los campos marcados.', { password: 'Mínimo 8 caracteres con mayúscula, minúscula y número.' })
  if (db.users.some((u) => u.email === normalized)) throw conflict('Ya existe una cuenta con ese correo.')
  const u = {
    id: nextId(), email: normalized, password, firstName: firstName.trim(), lastName: lastName.trim(),
    phone: phone?.trim() || null, role, active: true, createdAt: nowISO(),
  }
  db.users.push(u)
  return u
}

function applyRoster(b, r) {
  const age = ageOf(r.birthDate)
  if (age < 10) throw bad('La edad mínima para registrar a un peleador es de 10 años.')
  const minor = age < 18
  if (minor && !r.guardianName?.trim()) throw bad('El nombre del tutor es obligatorio para menores de edad.')
  const birthChanged = b.birthDate && b.birthDate !== r.birthDate
  Object.assign(b, {
    firstName: r.firstName.trim(), lastName: r.lastName.trim(), birthDate: r.birthDate, gender: r.gender,
    currentWeightKg: Number(r.currentWeightKg), yearsExperience: Number(r.yearsExperience), wins: Number(r.wins),
    losses: Number(r.losses), draws: Number(r.draws), guardianName: r.guardianName?.trim() || null,
  })
  if (birthChanged && b.birthCertDocId) b.verificationStatus = 'PENDING'
}

function parseCsvRow(line) {
  const sep = line.includes(';') && !line.includes(',') ? ';' : ','
  const c = line.split(sep).map((x) => x.trim().replace(/^"|"$/g, ''))
  if (c.length < 9) throw bad(`Formato inválido: se esperaban al menos 9 columnas y hay ${c.length}`)
  const g = c[3].toUpperCase()
  const gender = ['M', 'H', 'MALE', 'HOMBRE', 'MASCULINO'].includes(g) ? 'MALE'
    : ['F', 'FEMALE', 'MUJER', 'FEMENINO'].includes(g) ? 'FEMALE' : null
  if (!gender) throw bad('Formato inválido: sexo debe ser M o F')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c[2])) throw bad('Formato inválido: fecha_nacimiento debe ser AAAA-MM-DD')
  const nums = c.slice(4, 9).map(Number)
  if (nums.some((n) => Number.isNaN(n))) throw bad('Formato inválido: revisa los campos numéricos')
  if (nums[0] < 30 || nums[0] > 150) throw bad('Peso mínimo 30 kg y máximo 150 kg')
  return {
    firstName: c[0], lastName: c[1], birthDate: c[2], gender, currentWeightKg: nums[0], yearsExperience: nums[1],
    wins: nums[2], losses: nums[3], draws: nums[4], guardianName: c[9] || null,
  }
}

const placeholderSvg = (title) => new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560">
<rect width="800" height="560" fill="#f3f6fa"/><rect x="40" y="40" width="720" height="480" rx="16" fill="#fff" stroke="#dde2ea" stroke-width="2"/>
<rect x="40" y="40" width="720" height="70" rx="16" fill="#0b1f3a"/><rect x="40" y="96" width="720" height="14" fill="#c8102e"/>
<text x="400" y="85" fill="#fff" font-family="Arial" font-size="26" font-weight="bold" text-anchor="middle">DOCUMENTO DE DEMOSTRACIÓN</text>
<text x="400" y="250" fill="#0b1f3a" font-family="Arial" font-size="24" text-anchor="middle">${title.replace(/[<&>]/g, '')}</text>
<text x="400" y="300" fill="#6b7280" font-family="Arial" font-size="18" text-anchor="middle">Vista previa simulada · RingMatch demo</text></svg>`], { type: 'image/svg+xml' })

// ---------------------------------------------------------------- rutas

const routes = []
const route = (method, path, roles, handler) => {
  const keys = []
  const re = new RegExp(`^${path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' })}$`)
  routes.push({ method, re, keys, roles, handler })
}
const ANY = null
const AUTH = ['SUPERADMIN', 'BOXER', 'COACH']

// Autenticación
route('POST', '/auth/login', ANY, ({ body }) => {
  const u = db.users.find((x) => x.email === String(body.email || '').trim().toLowerCase() && x.password === body.password)
  if (!u) throw unauthorized('Correo o contraseña incorrectos.')
  if (!u.active) throw unauthorized('Tu cuenta está desactivada. Contacta al administrador.')
  return authResponse(u)
})
route('POST', '/auth/register/boxer', ANY, ({ body }) => {
  if (!body.birthDate || ageOf(body.birthDate) < 18) {
    throw bad('Debes tener al menos 18 años para registrarte. Si eres menor de edad, tu entrenador puede registrarte en su roster.')
  }
  const u = newUser(body, 'BOXER')
  db.boxers.push({
    id: nextId(), userId: u.id, coachId: null, firstName: u.firstName, lastName: u.lastName, birthDate: body.birthDate,
    gender: body.gender, currentWeightKg: null, yearsExperience: 0, wins: 0, losses: 0, draws: 0, guardianName: null,
    verificationStatus: 'PENDING', gymId: null, birthCertDocId: null, active: true,
  })
  return authResponse(u)
})
route('POST', '/auth/register/coach', ANY, ({ body }) => {
  const u = newUser(body, 'COACH')
  db.coaches.push({ id: nextId(), userId: u.id, licenseNumber: null, affiliationNumber: null, commissionId: null, verificationStatus: 'PENDING', licenseDocId: null })
  return authResponse(u)
})
route('GET', '/auth/me', AUTH, ({ me }) => userDto(me))

// Catálogos
const CATALOGS = {
  'weight-categories': ['weightCategories', (x) => x],
  commissions: ['commissions', commissionDto],
  states: ['states', (x) => x],
  municipalities: ['municipalities', municipalityDto],
  'document-types': ['documentTypes', (x) => x],
}
function checkCategory(r, selfId) {
  const min = Number(r.minKg)
  const max = Number(r.maxKg)
  if (min >= max) throw bad('El peso mínimo debe ser menor que el máximo.')
  const overlaps = db.catalogs.weightCategories.some((c) => c.id !== selfId && c.gender === r.gender && min < c.maxKg && max > c.minKg)
  if (overlaps) throw conflict('El rango se traslapa con otra categoría del mismo sexo.')
  r.minKg = min
  r.maxKg = max
}
route('GET', '/catalogs/:name', ANY, ({ params, query }) => {
  const [key, map] = CATALOGS[params.name] || []
  if (!key) throw notFound()
  let list = db.catalogs[key]
  if (key === 'municipalities' && query.stateId) list = list.filter((m) => m.stateId === Number(query.stateId))
  return [...list].sort((a, b) => (a.minKg ?? 0) - (b.minKg ?? 0) || String(a.name).localeCompare(b.name)).map(map)
})
route('POST', '/catalogs/:name', ['SUPERADMIN'], ({ params, body }) => {
  const [key, map] = CATALOGS[params.name] || []
  if (!key) throw notFound()
  if (key === 'weightCategories') checkCategory(body)
  const item = { id: nextId(), ...body }
  db.catalogs[key].push(item)
  return map(item)
})
route('PUT', '/catalogs/:name/:id', ['SUPERADMIN'], ({ params, body }) => {
  const [key, map] = CATALOGS[params.name] || []
  if (!key) throw notFound()
  const item = byId(db.catalogs[key], params.id)
  if (key === 'weightCategories') checkCategory(body, item.id)
  Object.assign(item, body, { id: item.id })
  return map(item)
})
route('DELETE', '/catalogs/:name/:id', ['SUPERADMIN'], ({ params }) => {
  const [key] = CATALOGS[params.name] || []
  if (!key) throw notFound()
  const id = Number(params.id)
  const inUse = (key === 'states' && db.catalogs.municipalities.some((m) => m.stateId === id))
    || (key === 'municipalities' && (db.events.some((e) => e.municipalityId === id) || db.gyms.some((g) => g.municipalityId === id)))
    || (key === 'commissions' && (db.events.some((e) => e.commissionId === id) || db.coaches.some((c) => c.commissionId === id)))
    || (key === 'weightCategories' && db.boxers.some((b) => boxerCategory(b)?.id === id))
    || (key === 'documentTypes' && db.documents.some((d) => d.typeCode === byId(db.catalogs.documentTypes, id).code))
  if (inUse) throw conflict('No se puede eliminar: el registro está en uso.')
  db.catalogs[key] = db.catalogs[key].filter((x) => x.id !== id)
  return null
})

// Administración
route('GET', '/admin/stats', ['SUPERADMIN'], () => ({
  boxers: db.boxers.filter((b) => b.active).length,
  coaches: db.users.filter((u) => u.role === 'COACH').length,
  admins: db.users.filter((u) => u.role === 'SUPERADMIN').length,
  pendingDocuments: db.documents.filter((d) => d.status === 'PENDING').length,
  verifiedCoaches: db.coaches.filter((c) => c.verificationStatus === 'VERIFIED').length,
  eventsByStatus: Object.fromEntries(Object.keys(TRANSITIONS).map((s) => [s, db.events.filter((e) => e.status === s).length])),
}))
route('GET', '/admin/users', ['SUPERADMIN'], ({ query }) => {
  const q = (query.q || '').trim().toLowerCase()
  const list = db.users
    .filter((u) => !query.role || u.role === query.role)
    .filter((u) => !q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(userDto)
  return page(list, query.page, query.size || 20)
})
route('PATCH', '/admin/users/:id/active', ['SUPERADMIN'], ({ me, params, body }) => {
  if (me.id === Number(params.id) && !body.active) throw bad('No puedes desactivar tu propia cuenta.')
  const u = byId(db.users, params.id, 'Usuario no encontrado.')
  u.active = !!body.active
  return userDto(u)
})
route('GET', '/admin/documents', ['SUPERADMIN'], ({ query }) => {
  const list = query.status
    ? db.documents.filter((d) => d.status === query.status).sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt))
    : [...db.documents].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
  return list.map(documentDto)
})
route('PATCH', '/admin/documents/:id/review', ['SUPERADMIN'], ({ params, body }) => {
  if (!['APPROVED', 'REJECTED'].includes(body.status)) throw bad('El dictamen debe ser APPROVED o REJECTED.')
  if (body.status === 'REJECTED' && !body.notes?.trim()) throw bad('Indica el motivo del rechazo.')
  const d = byId(db.documents, params.id, 'Documento no encontrado.')
  d.status = body.status
  d.reviewNotes = body.notes?.trim() || null
  d.reviewedAt = nowISO()
  const v = body.status === 'APPROVED' ? 'VERIFIED' : 'REJECTED'
  const b = boxer(d.boxerId)
  if (b && b.birthCertDocId === d.id) b.verificationStatus = v
  const c = coach(d.coachId)
  if (c && c.licenseDocId === d.id) c.verificationStatus = v
  return documentDto(d)
})

// Documentos
route('POST', '/documents', AUTH, ({ me, body }) => {
  const file = body.get('file')
  const type = body.get('type')
  if (!file || !file.size) throw bad('Selecciona un archivo.')
  if (file.size > 5 * 1024 * 1024) throw bad('El archivo no debe superar 5 MB.')
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) throw bad('Solo se aceptan archivos PDF, JPG o PNG.')
  const d = {
    id: nextId(), typeCode: type, originalName: file.name.slice(0, 200), contentType: file.type, sizeBytes: file.size,
    status: 'PENDING', reviewNotes: null, uploadedAt: nowISO(), reviewedAt: null, uploadedByUserId: me.id, boxerId: null, coachId: null,
  }
  if (type === 'BIRTH_CERTIFICATE') {
    let b
    if (me.role === 'BOXER') b = boxerOf(me)
    else if (me.role === 'COACH') {
      if (!body.get('boxerId')) throw bad('Indica el peleador.')
      b = rosterBoxer(me, body.get('boxerId'))
    } else throw forbidden('No puedes subir actas de nacimiento.')
    d.boxerId = b.id
    b.birthCertDocId = d.id
    b.verificationStatus = 'PENDING'
  } else if (type === 'COACH_LICENSE') {
    if (me.role !== 'COACH') throw forbidden('Solo los entrenadores suben licencias.')
    const c = coachOf(me)
    d.coachId = c.id
    c.licenseDocId = d.id
    c.verificationStatus = 'PENDING'
  } else throw bad('Este tipo de documento no se puede subir desde aquí.')
  db.documents.push(d)
  files.set(d.id, file)
  return docSummary(d)
})
route('GET', '/documents/:id/file', AUTH, ({ me, params }) => {
  const d = byId(db.documents, params.id, 'Documento no encontrado.')
  const b = boxer(d.boxerId)
  const c = coach(d.coachId)
  const allowed = me.role === 'SUPERADMIN' || d.uploadedByUserId === me.id || b?.userId === me.id
    || (b && coach(b.coachId)?.userId === me.id) || c?.userId === me.id
  if (!allowed) throw notFound('Documento no encontrado.')
  return files.get(d.id) || placeholderSvg(d.originalName)
})

// Perfiles
route('GET', '/boxers/me', ['BOXER'], ({ me }) => boxerDto(boxerOf(me)))
route('PUT', '/boxers/me', ['BOXER'], ({ me, body }) => {
  const b = boxerOf(me)
  Object.assign(b, {
    firstName: body.firstName.trim(), lastName: body.lastName.trim(), currentWeightKg: Number(body.currentWeightKg),
    gymId: body.gymId ? Number(body.gymId) : null, yearsExperience: Number(body.yearsExperience),
    wins: Number(body.wins), losses: Number(body.losses), draws: Number(body.draws),
  })
  me.firstName = b.firstName
  me.lastName = b.lastName
  return boxerDto(b)
})
route('GET', '/coaches/me', ['COACH'], ({ me }) => coachDto(coachOf(me)))
route('PUT', '/coaches/me', ['COACH'], ({ me, body }) => {
  const c = coachOf(me)
  const license = body.licenseNumber.trim().toUpperCase()
  if (db.coaches.some((x) => x.id !== c.id && x.licenseNumber?.toUpperCase() === license)) throw conflict('Ese número de licencia ya está registrado.')
  const changed = license !== c.licenseNumber || c.commissionId !== Number(body.commissionId)
  Object.assign(me, { firstName: body.firstName.trim(), lastName: body.lastName.trim(), phone: body.phone?.trim() || null })
  Object.assign(c, { licenseNumber: license, affiliationNumber: body.affiliationNumber.trim(), commissionId: Number(body.commissionId) })
  if (changed && c.licenseDocId) c.verificationStatus = 'PENDING'
  return coachDto(c)
})
route('PUT', '/coaches/me/gym', ['COACH'], ({ me, body }) => {
  const c = coachOf(me)
  let g = db.gyms.find((x) => x.coachId === c.id)
  const isNew = !g
  if (isNew) { g = { id: nextId(), coachId: c.id }; db.gyms.push(g) }
  Object.assign(g, { name: body.name.trim(), address: body.address || null, phone: body.phone?.trim() || null, municipalityId: body.municipalityId ? Number(body.municipalityId) : null })
  if (isNew) db.boxers.filter((b) => b.coachId === c.id && !b.gymId).forEach((b) => { b.gymId = g.id })
  return gymDto(g)
})
route('GET', '/gyms', ANY, () => [...db.gyms].sort((a, b) => a.name.localeCompare(b.name)).map(gymDto))

// Roster
route('GET', '/coaches/me/boxers', ['COACH'], ({ me }) => db.boxers
  .filter((b) => b.coachId === coachOf(me).id && b.active)
  .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName))
  .map(boxerDto))
route('POST', '/coaches/me/boxers', ['COACH'], ({ me, body }) => {
  const c = coachOf(me)
  const b = { id: nextId(), userId: null, coachId: c.id, gymId: db.gyms.find((g) => g.coachId === c.id)?.id ?? null, verificationStatus: 'PENDING', birthCertDocId: null, active: true }
  applyRoster(b, body)
  db.boxers.push(b)
  return boxerDto(b)
})
route('PUT', '/coaches/me/boxers/:id', ['COACH'], ({ me, params, body }) => {
  const b = rosterBoxer(me, params.id)
  applyRoster(b, body)
  return boxerDto(b)
})
route('DELETE', '/coaches/me/boxers/:id', ['COACH'], ({ me, params }) => {
  const b = rosterBoxer(me, params.id)
  if (db.bouts.some((x) => x.result === 'PENDING' && (x.redId === b.id || x.blueId === b.id))) {
    throw conflict('No se puede dar de baja: el peleador tiene peleas programadas.')
  }
  b.active = false
  return null
})
route('POST', '/coaches/me/boxers/bulk', ['COACH'], async ({ me, body }) => {
  const file = body.get('file')
  if (!file || !file.size) throw bad('Selecciona un archivo CSV.')
  if (file.size > 1024 * 1024) throw bad('El CSV no debe superar 1 MB.')
  const lines = (await file.text()).split(/\r?\n/).filter((l) => l.trim())
  if (!lines.length) throw bad('El archivo está vacío.')
  const start = lines[0].replace('﻿', '').toLowerCase().startsWith('nombre') ? 1 : 0
  if (lines.length - start > 200) throw bad('El CSV no debe tener más de 200 filas.')
  const c = coachOf(me)
  const gymId = db.gyms.find((g) => g.coachId === c.id)?.id ?? null
  const errors = []
  let created = 0
  for (let i = start; i < lines.length; i++) {
    try {
      const r = parseCsvRow(lines[i])
      const b = { id: nextId(), userId: null, coachId: c.id, gymId, verificationStatus: 'PENDING', birthCertDocId: null, active: true }
      applyRoster(b, r)
      db.boxers.push(b)
      created++
    } catch (e) {
      errors.push({ row: i + 1, message: e.message })
    }
  }
  return { created, errors }
})
route('GET', '/coaches/me/boxers/template.csv', ['COACH'], () => new Blob([
  'nombre,apellidos,fecha_nacimiento,sexo,peso_kg,anios_experiencia,ganadas,perdidas,empates,tutor\n'
  + 'Juan,Pérez López,2001-05-14,M,63.5,3,8,2,1,\n'
  + 'Ana,Ruiz Soto,2011-09-02,F,48.0,1,2,1,0,María Soto\n',
], { type: 'text/csv' }))

// Eventos
route('GET', '/events', ANY, ({ query }) => {
  const q = (query.q || '').trim().toLowerCase()
  const list = db.events
    .filter((e) => PUBLIC_STATUSES.includes(e.status))
    .filter((e) => !query.stateId || municipality(e.municipalityId)?.stateId === Number(query.stateId))
    .filter((e) => !q || `${e.name} ${e.venue}`.toLowerCase().includes(q))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .map(eventDto)
  return page(list, query.page, query.size || 12)
})
route('GET', '/events/mine', ['COACH'], ({ me }) => db.events
  .filter((e) => e.organizerCoachId === coachOf(me).id)
  .sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  .map(eventDto))
route('GET', '/events/:id', ANY, ({ me, params }) => eventDto(visibleEvent(me, params.id)))

function applyEvent(e, r) {
  const day = r.eventDate.slice(0, 10)
  if (r.eventDate.slice(0, 16) <= new Date().toISOString().slice(0, 16)) throw bad('La fecha del evento debe ser futura.')
  if (r.applicationDeadline >= day) throw bad('La fecha límite de postulación debe ser anterior a la fecha del evento.')
  if (r.applicationDeadline < todayISO()) throw bad('La fecha límite de postulación no puede estar en el pasado.')
  Object.assign(e, {
    name: r.name.trim(), description: r.description || null, eventDate: r.eventDate.length === 16 ? `${r.eventDate}:00` : r.eventDate,
    applicationDeadline: r.applicationDeadline, venue: r.venue.trim(),
    municipalityId: r.municipalityId ? Number(r.municipalityId) : null, commissionId: r.commissionId ? Number(r.commissionId) : null,
  })
}
route('POST', '/events', ['COACH'], ({ me, body }) => {
  const e = { id: nextId(), organizerCoachId: coachOf(me).id, status: 'DRAFT' }
  applyEvent(e, body)
  db.events.push(e)
  return eventDto(e)
})
route('PUT', '/events/:id', ['COACH'], ({ me, params, body }) => {
  const e = ownEvent(me, params.id)
  if (!['DRAFT', 'PUBLISHED'].includes(e.status)) throw conflict('Solo se pueden editar eventos en borrador o publicados.')
  applyEvent(e, body)
  return eventDto(e)
})
route('PATCH', '/events/:id/status', ['COACH'], ({ me, params, body }) => {
  const e = ownEvent(me, params.id)
  if (!TRANSITIONS[e.status].includes(body.status)) throw conflict(`No se puede cambiar de ${e.status} a ${body.status}.`)
  if (body.status === 'PUBLISHED' && coachOf(me).verificationStatus !== 'VERIFIED') {
    throw forbidden('RN-05: tu licencia debe estar aprobada para publicar eventos.')
  }
  e.status = body.status
  return eventDto(e)
})

// Postulaciones
route('POST', '/events/:id/applications', ['BOXER', 'COACH'], ({ me, params, body }) => {
  const e = byId(db.events, params.id, 'Evento no encontrado.')
  let b
  if (me.role === 'BOXER') b = boxerOf(me)
  else {
    if (!body?.boxerId) throw bad('Elige al peleador que quieres postular.')
    b = rosterBoxer(me, body.boxerId)
  }
  if (!applicationsOpen(e)) throw conflict('La convocatoria de este evento no está abierta.')
  if (db.applications.some((a) => a.eventId === e.id && a.boxerId === b.id)) throw conflict('Este peleador ya está postulado a este evento.')
  if (!boxerCategory(b)) throw bad('Completa el peso del peleador para tener categoría antes de postularte.')
  const a = { id: nextId(), eventId: e.id, boxerId: b.id, status: 'PENDING', appliedAt: nowISO(), appliedByUserId: me.id }
  db.applications.push(a)
  return applicationDto(a)
})
route('GET', '/applications/mine', ['BOXER', 'COACH'], ({ me }) => {
  const ids = me.role === 'BOXER'
    ? [boxerOf(me).id]
    : db.boxers.filter((b) => b.coachId === coachOf(me).id).map((b) => b.id)
  return db.applications.filter((a) => ids.includes(a.boxerId))
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)).map(applicationDto)
})
route('DELETE', '/applications/:id', ['BOXER', 'COACH'], ({ me, params }) => {
  const a = byId(db.applications, params.id, 'Postulación no encontrada.')
  const b = boxer(a.boxerId)
  if (b.userId !== me.id && coach(b.coachId)?.userId !== me.id) throw notFound('Postulación no encontrada.')
  if (hasBout(a.eventId, b.id)) throw conflict('No puedes retirar la postulación: ya tienes una pelea asignada.')
  if (a.status === 'REJECTED') throw conflict('La postulación ya fue rechazada.')
  db.applications = db.applications.filter((x) => x.id !== a.id)
  return null
})
route('GET', '/events/:id/applications', ['COACH'], ({ me, params }) => {
  const e = ownEvent(me, params.id)
  return db.applications.filter((a) => a.eventId === e.id).sort((a, b) => a.appliedAt.localeCompare(b.appliedAt)).map(applicationDto)
})
route('PATCH', '/applications/:id', ['COACH'], ({ me, params, body }) => {
  const a = byId(db.applications, params.id, 'Postulación no encontrada.')
  ownEvent(me, a.eventId)
  if (body.status === 'ACCEPTED' && boxer(a.boxerId).verificationStatus !== 'VERIFIED') {
    throw conflict('RN-04: el peleador debe tener su acta de nacimiento aprobada.')
  }
  if (body.status !== 'ACCEPTED' && hasBout(a.eventId, a.boxerId)) throw conflict('Primero elimina la pelea asignada a este peleador.')
  a.status = body.status
  return applicationDto(a)
})

// Matchmaking y cartelera
route('GET', '/events/:id/match-suggestions', ['COACH'], ({ me, params }) => {
  const e = ownEvent(me, params.id)
  const pool = db.applications
    .filter((a) => a.eventId === e.id && a.status === 'ACCEPTED' && !hasBout(e.id, a.boxerId))
    .map((a) => boxer(a.boxerId))
  const out = []
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const ev = evaluate(pool[i], pool[j])
      if (ev.allowed) {
        out.push({
          red: card(pool[i]), blue: card(pool[j]), score: ev.score, weightDiffKg: ev.weightDiff, ageDiff: ev.ageDiff,
          boutsDiff: ev.boutsDiff, experienceDiff: ev.expDiff, warnings: ev.warnings,
        })
      }
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 50)
})
const eventBouts = (eventId) => db.bouts.filter((b) => b.eventId === eventId).sort((a, b) => a.boutOrder - b.boutOrder)
route('GET', '/events/:id/bouts', ANY, ({ me, params }) => eventBouts(visibleEvent(me, params.id).id).map(boutDto))
route('POST', '/events/:id/bouts', ['COACH'], ({ me, params, body }) => {
  const e = ownEvent(me, params.id)
  if (!['PUBLISHED', 'CLOSED'].includes(e.status)) throw conflict('Solo se arman peleas en eventos publicados o cerrados.')
  const accepted = (id) => {
    const a = db.applications.find((x) => x.eventId === e.id && x.boxerId === Number(id))
    if (!a) throw bad('El peleador no está postulado a este evento.')
    const b = boxer(a.boxerId)
    if (a.status !== 'ACCEPTED') throw bad(`${b.firstName} ${b.lastName} no ha sido aceptado en el evento.`)
    return b
  }
  const red = accepted(body.redBoxerId)
  const blue = accepted(body.blueBoxerId)
  if (hasBout(e.id, red.id) || hasBout(e.id, blue.id)) throw conflict('RN-11: un peleador solo puede tener una pelea por evento.')
  const ev = evaluate(red, blue)
  if (!ev.allowed) throw conflict(ev.violations.join(' '))
  const list = eventBouts(e.id)
  const b = {
    id: nextId(), eventId: e.id, boutOrder: (list.at(-1)?.boutOrder || 0) + 1, rounds: Number(body.rounds) || 3,
    redId: red.id, blueId: blue.id, result: 'PENDING', compatibilityScore: ev.score,
  }
  db.bouts.push(b)
  return boutDto(b)
})
const ownBout = (me, id) => {
  const b = byId(db.bouts, id, 'Pelea no encontrada.')
  ownEvent(me, b.eventId)
  return b
}
route('DELETE', '/bouts/:id', ['COACH'], ({ me, params }) => {
  const b = ownBout(me, params.id)
  if (b.result !== 'PENDING') throw conflict('No se puede eliminar una pelea con resultado registrado.')
  db.bouts = db.bouts.filter((x) => x.id !== b.id)
  eventBouts(b.eventId).forEach((x, k) => { x.boutOrder = k + 1 })
  return null
})
route('PATCH', '/bouts/:id/order', ['COACH'], ({ me, params, body }) => {
  const b = ownBout(me, params.id)
  const list = eventBouts(b.eventId)
  const i = list.indexOf(b)
  const j = body.direction === 'UP' ? i - 1 : i + 1
  if (j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]]
  list.forEach((x, k) => { x.boutOrder = k + 1 })
  return list.map(boutDto)
})
function applyRecord(b, result, delta) {
  const red = boxer(b.redId)
  const blue = boxer(b.blueId)
  if (result === 'RED') { red.wins += delta; blue.losses += delta }
  if (result === 'BLUE') { blue.wins += delta; red.losses += delta }
  if (result === 'DRAW') { red.draws += delta; blue.draws += delta }
}
route('PATCH', '/bouts/:id/result', ['COACH'], ({ me, params, body }) => {
  const b = ownBout(me, params.id)
  const st = byId(db.events, b.eventId).status
  if (st !== 'CLOSED' && st !== 'FINISHED') throw conflict('Cierra la cartelera del evento antes de registrar resultados.')
  applyRecord(b, b.result, -1)
  applyRecord(b, body.result, +1)
  b.result = body.result
  return boutDto(b)
})

// ---------------------------------------------------------------- despacho

/** Atiende una petición { method, path, query, body, headers } y regresa { status, data }. */
export async function handle({ method, path, query = {}, body, headers }) {
  const r = routes.find((x) => x.method === method && x.re.test(path))
  if (!r) throw notFound('Ruta no disponible en la demo.')
  const match = r.re.exec(path)
  const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]))
  const me = authUser(headers)
  if (r.roles && !me) throw unauthorized()
  if (r.roles && !r.roles.includes(me.role)) throw forbidden()
  const data = await r.handler({ me, params, query, body })
  save()
  return { status: method === 'POST' ? 201 : data === null ? 204 : 200, data }
}
