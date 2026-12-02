import { z } from 'zod'

const today = () => new Date().toISOString().slice(0, 10)

export function ageFrom(dateStr) {
  if (!dateStr) return 0
  const [y, m, d] = dateStr.split('-').map(Number)
  const now = new Date()
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--
  return age
}

const required = (msg) => z.string().trim().min(1, { message: msg })
const email = z.string().trim().min(1, { message: 'El correo es obligatorio' }).email({ message: 'Correo inválido' })
const password = z.string()
  .min(8, { message: 'Mínimo 8 caracteres' })
  .regex(/[A-Z]/, { message: 'Incluye una mayúscula' })
  .regex(/[a-z]/, { message: 'Incluye una minúscula' })
  .regex(/\d/, { message: 'Incluye un número' })
const phone = z.string().trim().regex(/^$|^[0-9+ ()-]{7,20}$/, { message: 'Teléfono inválido' }).optional()
const int = (max, label) => z.coerce.number({ message: `${label} inválido` }).int({ message: 'Debe ser entero' }).min(0, { message: 'No puede ser negativo' }).max(max, { message: `Máximo ${max}` })
const weight = z.coerce.number({ message: 'Peso inválido' }).min(30, { message: 'Mínimo 30 kg' }).max(150, { message: 'Máximo 150 kg' })
const pastDate = required('La fecha es obligatoria').refine((v) => v < today(), { message: 'La fecha debe ser pasada' })

export const loginSchema = z.object({ email, password: required('La contraseña es obligatoria') })

const confirm = (s) => s
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: 'Las contraseñas no coinciden', path: ['confirmPassword'] })

export const registerBoxerSchema = confirm(z.object({
  firstName: required('El nombre es obligatorio'),
  lastName: required('Los apellidos son obligatorios'),
  email,
  password,
  birthDate: pastDate.refine((v) => ageFrom(v) >= 18, { message: 'Debes tener al menos 18 años' }),
  gender: z.enum(['MALE', 'FEMALE'], { message: 'Elige una opción' }),
}))

export const registerCoachSchema = confirm(z.object({
  firstName: required('El nombre es obligatorio'),
  lastName: required('Los apellidos son obligatorios'),
  email,
  phone,
  password,
}))

export const boxerProfileSchema = z.object({
  firstName: required('El nombre es obligatorio'),
  lastName: required('Los apellidos son obligatorios'),
  currentWeightKg: weight,
  gymId: z.string().optional(),
  yearsExperience: int(40, 'Valor'),
  wins: int(500, 'Valor'),
  losses: int(500, 'Valor'),
  draws: int(500, 'Valor'),
})

export const rosterBoxerSchema = z.object({
  firstName: required('El nombre es obligatorio'),
  lastName: required('Los apellidos son obligatorios'),
  birthDate: pastDate.refine((v) => ageFrom(v) >= 10, { message: 'Edad mínima: 10 años' }),
  gender: z.enum(['MALE', 'FEMALE'], { message: 'Elige una opción' }),
  currentWeightKg: weight,
  yearsExperience: int(40, 'Valor'),
  wins: int(500, 'Valor'),
  losses: int(500, 'Valor'),
  draws: int(500, 'Valor'),
  guardianName: z.string().trim().max(150).optional(),
}).refine((v) => ageFrom(v.birthDate) >= 18 || (v.guardianName && v.guardianName.length > 0), {
  message: 'El tutor es obligatorio para menores de edad', path: ['guardianName'],
})

export const coachProfileSchema = z.object({
  firstName: required('El nombre es obligatorio'),
  lastName: required('Los apellidos son obligatorios'),
  phone,
  licenseNumber: required('La licencia es obligatoria').max(40),
  affiliationNumber: required('La afiliación es obligatoria').max(40),
  commissionId: required('Elige una comisión'),
})

export const gymSchema = z.object({
  name: required('El nombre es obligatorio').max(120),
  address: z.string().max(200).optional(),
  phone,
  stateId: z.string().optional(),
  municipalityId: z.string().optional(),
})

export const eventSchema = z.object({
  name: required('El nombre es obligatorio').max(150),
  description: z.string().max(2000).optional(),
  eventDate: required('La fecha del evento es obligatoria'),
  applicationDeadline: required('La fecha límite es obligatoria'),
  venue: required('La sede es obligatoria').max(200),
  stateId: z.string().optional(),
  municipalityId: z.string().optional(),
  commissionId: z.string().optional(),
}).refine((v) => v.applicationDeadline >= today(), {
  message: 'No puede estar en el pasado', path: ['applicationDeadline'],
}).refine((v) => !v.eventDate || v.applicationDeadline < v.eventDate.slice(0, 10), {
  message: 'Debe ser anterior a la fecha del evento', path: ['applicationDeadline'],
})

/** Convierte '' en null y strings numéricos de selects en números. */
export const idOrNull = (v) => (v === '' || v == null ? null : Number(v))
