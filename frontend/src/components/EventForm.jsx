import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { catalogApi, eventApi } from '../api/services'
import { errorMessage, fieldErrors } from '../api/client'
import { eventSchema, idOrNull } from '../utils/schemas'
import Field from './Field'
import Modal from './Modal'
import { useToast } from './Toast'
import { useAsync } from './useAsync'

export default function EventForm({ event, onClose, onSaved }) {
  const notify = useToast()
  const [error, setError] = useState(null)
  const states = useAsync(() => catalogApi.list('states'), [])
  const commissions = useAsync(() => catalogApi.list('commissions'), [])
  const { register, handleSubmit, watch, setValue, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: event?.name || '', description: event?.description || '',
      eventDate: event?.eventDate?.slice(0, 16) || '', applicationDeadline: event?.applicationDeadline || '',
      venue: event?.venue || '', stateId: event?.stateId ? String(event.stateId) : '',
      municipalityId: event?.municipalityId ? String(event.municipalityId) : '',
      commissionId: event?.commissionId ? String(event.commissionId) : '',
    },
  })
  const stateId = watch('stateId')
  const municipalities = useAsync(() => (stateId ? catalogApi.list('municipalities', { stateId }) : Promise.resolve([])), [stateId])

  const onSubmit = async ({ stateId: _s, ...v }) => {
    setError(null)
    const body = { ...v, eventDate: v.eventDate.length === 16 ? `${v.eventDate}:00` : v.eventDate,
      municipalityId: idOrNull(v.municipalityId), commissionId: idOrNull(v.commissionId) }
    try {
      const saved = event ? await eventApi.update(event.id, body) : await eventApi.create(body)
      notify(event ? 'Evento actualizado.' : 'Evento creado como borrador.')
      onSaved(saved)
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  return (
    <Modal title={event ? 'Editar evento' : 'Nuevo evento'} onClose={onClose} wide>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {error && <div className="alert alert-error mb">{error}</div>}
        <div className="form-grid">
          <Field label="Nombre del evento" id="name" error={errors.name?.message} className="full">
            <input id="name" className="input" aria-invalid={!!errors.name} {...register('name')} />
          </Field>
          <Field label="Descripción" id="description" error={errors.description?.message} className="full">
            <textarea id="description" className="textarea" {...register('description')} />
          </Field>
          <Field label="Fecha y hora del evento" id="eventDate" error={errors.eventDate?.message}>
            <input id="eventDate" type="datetime-local" className="input" aria-invalid={!!errors.eventDate} {...register('eventDate')} />
          </Field>
          <Field label="Postulaciones hasta" id="applicationDeadline" error={errors.applicationDeadline?.message}>
            <input id="applicationDeadline" type="date" className="input" aria-invalid={!!errors.applicationDeadline} {...register('applicationDeadline')} />
          </Field>
          <Field label="Sede" id="venue" error={errors.venue?.message} className="full">
            <input id="venue" className="input" placeholder="Auditorio, arena o gimnasio" aria-invalid={!!errors.venue} {...register('venue')} />
          </Field>
          <Field label="Estado" id="stateId">
            <select id="stateId" className="select" {...register('stateId', { onChange: () => setValue('municipalityId', '') })}>
              <option value="">Selecciona…</option>
              {states.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Municipio" id="municipalityId">
            <select id="municipalityId" className="select" disabled={!stateId} {...register('municipalityId')}>
              <option value="">{stateId ? 'Selecciona…' : 'Elige un estado primero'}</option>
              {municipalities.data?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
          <Field label="Comisión que avala" id="commissionId" className="full">
            <select id="commissionId" className="select" {...register('commissionId')}>
              <option value="">Sin comisión</option>
              {commissions.data?.map((c) => <option key={c.id} value={c.id}>{c.acronym} · {c.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar evento'}</button>
        </div>
      </form>
    </Modal>
  )
}
