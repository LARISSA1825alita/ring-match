import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { catalogApi, coachApi } from '../../api/services'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import DocumentUpload from '../../components/DocumentUpload'
import DocumentViewer from '../../components/DocumentViewer'
import Field from '../../components/Field'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { fmtDate } from '../../utils/format'
import { coachProfileSchema, gymSchema, idOrNull } from '../../utils/schemas'

function CredentialsForm({ coach, onSaved }) {
  const notify = useToast()
  const { user, setUser } = useAuth()
  const [error, setError] = useState(null)
  const commissions = useAsync(() => catalogApi.list('commissions'), [])
  const { register, handleSubmit, reset, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(coachProfileSchema) })

  useEffect(() => {
    reset({
      firstName: coach.user.firstName, lastName: coach.user.lastName, phone: coach.user.phone || '',
      licenseNumber: coach.licenseNumber || '', affiliationNumber: coach.affiliationNumber || '',
      commissionId: coach.commissionId ? String(coach.commissionId) : '',
    })
  }, [coach, reset, commissions.data])

  const onSubmit = async (v) => {
    setError(null)
    try {
      const saved = await coachApi.update({ ...v, commissionId: Number(v.commissionId) })
      setUser({ ...user, firstName: saved.user.firstName, lastName: saved.user.lastName })
      notify('Credenciales guardadas.')
      onSaved(saved)
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  const input = (name, label, type = 'text') => (
    <Field label={label} id={name} error={errors[name]?.message}>
      <input id={name} type={type} className="input" aria-invalid={!!errors[name]} {...register(name)} />
    </Field>
  )

  return (
    <form className="card" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="card-title"><h3>Credenciales</h3><StatusBadge kind="verification" value={coach.verificationStatus} /></div>
      {error && <div className="alert alert-error mb">{error}</div>}
      <div className="form-grid">
        {input('firstName', 'Nombre')}
        {input('lastName', 'Apellidos')}
        {input('phone', 'Teléfono', 'tel')}
        {input('licenseNumber', 'Número de licencia')}
        {input('affiliationNumber', 'Número de afiliación')}
        <Field label="Comisión de boxeo" id="commissionId" error={errors.commissionId?.message}>
          <select id="commissionId" className="select" aria-invalid={!!errors.commissionId} {...register('commissionId')}>
            <option value="">Selecciona…</option>
            {commissions.data?.map((c) => <option key={c.id} value={c.id}>{c.acronym} · {c.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="form-actions"><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar credenciales'}</button></div>
    </form>
  )
}

function GymForm({ gym, onSaved }) {
  const notify = useToast()
  const [error, setError] = useState(null)
  const states = useAsync(() => catalogApi.list('states'), [])
  const { register, handleSubmit, watch, setValue, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(gymSchema),
    defaultValues: {
      name: gym?.name || '', address: gym?.address || '', phone: gym?.phone || '',
      stateId: gym?.stateId ? String(gym.stateId) : '', municipalityId: gym?.municipalityId ? String(gym.municipalityId) : '',
    },
  })
  const stateId = watch('stateId')
  const municipalities = useAsync(() => (stateId ? catalogApi.list('municipalities', { stateId }) : Promise.resolve([])), [stateId])

  const onSubmit = async ({ stateId: _s, ...v }) => {
    setError(null)
    try {
      const saved = await coachApi.saveGym({ ...v, municipalityId: idOrNull(v.municipalityId) })
      notify('Gimnasio guardado.')
      onSaved(saved)
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="card-title"><h3>{gym ? 'Mi gimnasio' : 'Registrar gimnasio'}</h3></div>
      {error && <div className="alert alert-error mb">{error}</div>}
      <div className="form-grid">
        <Field label="Nombre" id="gname" error={errors.name?.message} className="full">
          <input id="gname" className="input" aria-invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="Dirección" id="address" error={errors.address?.message} className="full">
          <input id="address" className="input" {...register('address')} />
        </Field>
        <Field label="Estado" id="gstate">
          <select id="gstate" className="select" {...register('stateId', { onChange: () => setValue('municipalityId', '') })}>
            <option value="">Selecciona…</option>
            {states.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Municipio" id="gmun">
          <select id="gmun" className="select" disabled={!stateId} {...register('municipalityId')}>
            <option value="">{stateId ? 'Selecciona…' : 'Elige un estado primero'}</option>
            {municipalities.data?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </Field>
        <Field label="Teléfono" id="gphone" error={errors.phone?.message}>
          <input id="gphone" type="tel" className="input" aria-invalid={!!errors.phone} {...register('phone')} />
        </Field>
      </div>
      <div className="form-actions"><button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar gimnasio'}</button></div>
    </form>
  )
}

export default function CoachProfile() {
  const me = useAsync(() => coachApi.me(), [])
  const [viewing, setViewing] = useState(false)

  if (me.loading) return <Spinner />
  if (me.error) return <div className="container page"><div className="alert alert-error">{me.error}</div></div>
  const c = me.data
  const lic = c.licenseDocument

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Entrenador</div>
          <h1>Credenciales y gimnasio</h1>
          <p>Tu licencia debe estar aprobada para publicar eventos.</p>
        </div>
      </div>
      <div className="layout-aside">
        <div className="stack">
          <CredentialsForm coach={c} onSaved={me.setData} />
          <GymForm key={c.gym?.id || 'new'} gym={c.gym} onSaved={() => me.reload()} />
        </div>
        <div className="card">
          <div className="card-title"><h3>Licencia</h3><StatusBadge kind="verification" value={c.verificationStatus} /></div>
          {lic ? (
            <>
              <p className="small">
                <button className="btn btn-ghost btn-sm" onClick={() => setViewing(true)}>{lic.originalName}</button><br />
                Enviada el {fmtDate(lic.uploadedAt)}
              </p>
              {lic.status === 'REJECTED' && <div className="alert alert-error small mb">Motivo: {lic.reviewNotes}</div>}
            </>
          ) : <p className="small muted">Sube una copia de tu licencia de entrenador vigente.</p>}
          <DocumentUpload type="COACH_LICENSE" label={lic ? 'Reemplazar licencia' : 'Subir licencia'} onUploaded={() => me.reload()} />
        </div>
      </div>
      {viewing && <DocumentViewer documentId={lic.id} title="Licencia de entrenador" onClose={() => setViewing(false)} />}
    </div>
  )
}
