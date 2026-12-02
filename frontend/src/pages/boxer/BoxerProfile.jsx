import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { boxerApi, coachApi } from '../../api/services'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import DocumentUpload from '../../components/DocumentUpload'
import DocumentViewer from '../../components/DocumentViewer'
import Field from '../../components/Field'
import Spinner from '../../components/Spinner'
import StatusBadge from '../../components/StatusBadge'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { GENDER_LABEL, fmtDate, fmtKg, record } from '../../utils/format'
import { boxerProfileSchema, idOrNull } from '../../utils/schemas'

function ProfileForm({ boxer, gyms, onSaved }) {
  const notify = useToast()
  const { setUser, user } = useAuth()
  const [error, setError] = useState(null)
  const { register, handleSubmit, reset, setError: setFieldError, formState: { errors, isSubmitting, isDirty } } = useForm({
    resolver: zodResolver(boxerProfileSchema),
  })

  useEffect(() => {
    reset({
      firstName: boxer.firstName, lastName: boxer.lastName, currentWeightKg: boxer.currentWeightKg ?? '',
      gymId: boxer.gymId ? String(boxer.gymId) : '', yearsExperience: boxer.yearsExperience,
      wins: boxer.wins, losses: boxer.losses, draws: boxer.draws,
    })
  }, [boxer, reset])

  const onSubmit = async (v) => {
    setError(null)
    try {
      const saved = await boxerApi.update({ ...v, gymId: idOrNull(v.gymId) })
      setUser({ ...user, firstName: saved.firstName, lastName: saved.lastName })
      notify(saved.weightCategoryName ? `Perfil guardado. Categoría: ${saved.weightCategoryName}.` : 'Perfil guardado. Tu peso no coincide con ninguna categoría.')
      onSaved(saved)
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  const num = (name, label, step = '1') => (
    <Field label={label} id={name} error={errors[name]?.message}>
      <input id={name} type="number" step={step} className="input" aria-invalid={!!errors[name]} {...register(name)} />
    </Field>
  )

  return (
    <form className="card" onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="card-title"><h3>Perfil deportivo</h3></div>
      {error && <div className="alert alert-error mb">{error}</div>}
      <div className="form-grid">
        <Field label="Nombre" id="firstName" error={errors.firstName?.message}>
          <input id="firstName" className="input" aria-invalid={!!errors.firstName} {...register('firstName')} />
        </Field>
        <Field label="Apellidos" id="lastName" error={errors.lastName?.message}>
          <input id="lastName" className="input" aria-invalid={!!errors.lastName} {...register('lastName')} />
        </Field>
        {num('currentWeightKg', 'Peso actual (kg)', '0.1')}
        <Field label="Gimnasio" id="gymId" hint="Si tu gimnasio no aparece, pide a tu entrenador que lo registre.">
          <select id="gymId" className="select" {...register('gymId')}>
            <option value="">Sin gimnasio / independiente</option>
            {gyms.map((g) => <option key={g.id} value={g.id}>{g.name}{g.municipalityName ? ` · ${g.municipalityName}` : ''}</option>)}
          </select>
        </Field>
        {num('yearsExperience', 'Años de experiencia')}
        {num('wins', 'Peleas ganadas')}
        {num('losses', 'Peleas perdidas')}
        {num('draws', 'Empates')}
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? 'Guardando…' : 'Guardar perfil'}</button>
      </div>
    </form>
  )
}

export default function BoxerProfile() {
  const me = useAsync(() => boxerApi.me(), [])
  const gyms = useAsync(() => coachApi.gyms(), [])
  const [viewing, setViewing] = useState(false)

  if (me.loading) return <Spinner />
  if (me.error) return <div className="container page"><div className="alert alert-error">{me.error}</div></div>
  const b = me.data
  const cert = b.birthCertificate

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">Boxeador</div>
          <h1>{b.fullName}</h1>
          <p>{GENDER_LABEL[b.gender]} · {b.age} años · Nacimiento {fmtDate(b.birthDate)}</p>
        </div>
        <Link to="/eventos" className="btn btn-primary">Buscar eventos</Link>
      </div>

      {b.verificationStatus !== 'VERIFIED' && (
        <div className={`alert ${b.verificationStatus === 'REJECTED' ? 'alert-error' : 'alert-dark'} mb`}>
          <strong>{b.verificationStatus === 'REJECTED' ? 'Tu acta fue rechazada' : 'Verifica tu elegibilidad'}</strong>
          {b.verificationStatus === 'REJECTED'
            ? `Motivo: ${cert?.reviewNotes || 'sin observaciones'}. Sube un nuevo documento.`
            : cert ? 'Tu acta está en revisión. Te avisaremos con el cambio de estado.' : 'Sube tu acta de nacimiento para poder ser aceptado en eventos.'}
        </div>
      )}

      <div className="layout-aside">
        <ProfileForm boxer={b} gyms={gyms.data || []} onSaved={me.setData} />
        <div className="stack">
          <div className="card card-navy">
            <div className="eyebrow">Categoría actual</div>
            <h2 style={{ marginBottom: 4 }}>{b.weightCategoryName || 'Sin categoría'}</h2>
            <p style={{ color: 'rgba(255,255,255,.75)', margin: 0 }}>{fmtKg(b.currentWeightKg)} · Récord {record(b)}</p>
          </div>
          <div className="card">
            <div className="card-title"><h3>Acta de nacimiento</h3><StatusBadge kind="verification" value={b.verificationStatus} /></div>
            {cert ? (
              <p className="small">
                <button className="btn btn-ghost btn-sm" onClick={() => setViewing(true)}>{cert.originalName}</button><br />
                Enviada el {fmtDate(cert.uploadedAt)}
              </p>
            ) : <p className="small muted">Aún no has subido tu acta.</p>}
            <DocumentUpload type="BIRTH_CERTIFICATE" label={cert ? 'Reemplazar acta' : 'Subir acta'} onUploaded={() => me.reload()} />
          </div>
        </div>
      </div>
      {viewing && <DocumentViewer documentId={cert.id} title="Acta de nacimiento" onClose={() => setViewing(false)} />}
    </div>
  )
}
