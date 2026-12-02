import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { coachApi } from '../api/services'
import { errorMessage, fieldErrors } from '../api/client'
import { ageFrom, rosterBoxerSchema } from '../utils/schemas'
import Field from './Field'
import Modal from './Modal'
import { useToast } from './Toast'

export default function RosterForm({ boxer, onClose, onSaved }) {
  const notify = useToast()
  const [error, setError] = useState(null)
  const { register, handleSubmit, watch, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(rosterBoxerSchema),
    defaultValues: boxer
      ? { ...boxer, guardianName: boxer.guardianName || '', currentWeightKg: boxer.currentWeightKg ?? '' }
      : { firstName: '', lastName: '', birthDate: '', gender: '', currentWeightKg: '', yearsExperience: 0, wins: 0, losses: 0, draws: 0, guardianName: '' },
  })
  const birthDate = watch('birthDate')
  const isMinor = birthDate && ageFrom(birthDate) < 18

  const onSubmit = async (v) => {
    setError(null)
    const body = {
      firstName: v.firstName, lastName: v.lastName, birthDate: v.birthDate, gender: v.gender,
      currentWeightKg: v.currentWeightKg, yearsExperience: v.yearsExperience, wins: v.wins, losses: v.losses,
      draws: v.draws, guardianName: v.guardianName || null,
    }
    try {
      const saved = boxer ? await coachApi.updateBoxer(boxer.id, body) : await coachApi.addBoxer(body)
      notify(`${saved.fullName} ${boxer ? 'actualizado' : 'agregado al roster'}${saved.weightCategoryName ? ` · ${saved.weightCategoryName}` : ''}.`)
      onSaved(saved)
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  const input = (name, label, type = 'text', extra = {}) => (
    <Field label={label} id={name} error={errors[name]?.message} className={extra.full ? 'full' : ''} hint={extra.hint}>
      <input id={name} type={type} step={extra.step} className="input" aria-invalid={!!errors[name]} {...register(name)} />
    </Field>
  )

  return (
    <Modal title={boxer ? 'Editar peleador' : 'Agregar peleador'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {error && <div className="alert alert-error mb">{error}</div>}
        <div className="form-grid">
          {input('firstName', 'Nombre')}
          {input('lastName', 'Apellidos')}
          {input('birthDate', 'Fecha de nacimiento', 'date', { hint: isMinor ? `Menor de edad (${ageFrom(birthDate)} años)` : 'Edad mínima 10 años' })}
          <Field label="Rama" id="gender" error={errors.gender?.message}>
            <select id="gender" className="select" aria-invalid={!!errors.gender} {...register('gender')}>
              <option value="">Selecciona…</option>
              <option value="MALE">Varonil</option>
              <option value="FEMALE">Femenil</option>
            </select>
          </Field>
          {input('currentWeightKg', 'Peso actual (kg)', 'number', { step: '0.1' })}
          {input('yearsExperience', 'Años de experiencia', 'number')}
          {input('wins', 'Ganadas', 'number')}
          {input('losses', 'Perdidas', 'number')}
          {input('draws', 'Empates', 'number')}
          {input('guardianName', isMinor ? 'Nombre del tutor (obligatorio)' : 'Nombre del tutor (opcional)', 'text', { full: !isMinor })}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  )
}
