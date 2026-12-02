import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/services'
import { errorMessage, fieldErrors } from '../../api/client'
import { HOME_BY_ROLE, useAuth } from '../../auth/AuthContext'
import AuthShell from '../../components/AuthShell'
import Field from '../../components/Field'
import Icon from '../../components/Icon'
import IconInput from '../../components/IconInput'
import { registerBoxerSchema, registerCoachSchema } from '../../utils/schemas'

function RegisterForm({ role }) {
  const isBoxer = role === 'BOXER'
  const { startSession } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState(null)
  const { register, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(isBoxer ? registerBoxerSchema : registerCoachSchema),
  })

  const onSubmit = async ({ confirmPassword: _confirm, ...values }) => {
    setError(null)
    try {
      const auth = await (isBoxer ? authApi.registerBoxer(values) : authApi.registerCoach(values))
      const u = startSession(auth)
      navigate(HOME_BY_ROLE[u.role], { replace: true })
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setFieldError(k, { message: m }))
      setError(errorMessage(e))
    }
  }

  const f = (name, label, props = {}) => (
    <Field label={label} id={name} error={errors[name]?.message} className={props.full ? 'full' : ''} hint={props.hint}>
      <IconInput id={name} icon={props.icon} aria-invalid={!!errors[name]} {...props.input} {...register(name)} />
    </Field>
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && <div className="alert alert-error mb">{error}</div>}
      <div className="form-grid">
        {f('firstName', 'Nombre', { icon: 'user', input: { autoComplete: 'given-name' } })}
        {f('lastName', 'Apellidos', { icon: 'user', input: { autoComplete: 'family-name' } })}
        {f('email', 'Correo', { full: true, icon: 'mail', input: { type: 'email', autoComplete: 'email', placeholder: 'tu@correo.com' } })}
        {isBoxer ? (
          <>
            {f('birthDate', 'Fecha de nacimiento', { icon: 'calendar', input: { type: 'date' }, hint: 'Debes tener 18 años o más' })}
            <Field label="Rama" id="gender" error={errors.gender?.message}>
              <select id="gender" className="select" aria-invalid={!!errors.gender} defaultValue="" {...register('gender')}>
                <option value="" disabled>Selecciona…</option>
                <option value="MALE">Varonil</option>
                <option value="FEMALE">Femenil</option>
              </select>
            </Field>
          </>
        ) : f('phone', 'Teléfono (opcional)', { full: true, icon: 'phone', input: { type: 'tel', autoComplete: 'tel' } })}
        {f('password', 'Contraseña', { icon: 'lock', input: { type: 'password', autoComplete: 'new-password' }, hint: '8+ caracteres, mayúscula, minúscula y número' })}
        {f('confirmPassword', 'Confirmar contraseña', { icon: 'lock', input: { type: 'password', autoComplete: 'new-password' } })}
      </div>
      <button className="btn btn-primary btn-block btn-lg mt btn-shine" disabled={isSubmitting}>
        {isSubmitting ? 'Creando cuenta…' : <>{isBoxer ? 'Crear cuenta de boxeador' : 'Crear cuenta de entrenador'} <Icon name="arrow" size={18} /></>}
      </button>
    </form>
  )
}

export default function Register() {
  const { user } = useAuth()
  const [role, setRole] = useState('BOXER')
  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />

  const ROLES = [
    ['BOXER', 'glove', 'Boxeador', 'Tengo 18+ y quiero pelear'],
    ['COACH', 'whistle', 'Entrenador', 'Dirijo un gimnasio o roster'],
  ]

  return (
    <AuthShell
      eyebrow="Únete a RingMatch"
      title="Tu próxima pelea"
      accent="empieza aquí"
      text="Los boxeadores se registran a partir de los 18 años. Los menores participan a través de su entrenador, quien los da de alta en su roster."
      points={[
        ['glove', 'Boxeadores', 'Perfil deportivo, récord y postulaciones.'],
        ['users', 'Entrenadores', 'Gimnasio, roster y carteleras propias.'],
        ['bolt', 'Matchmaking', 'Sugerencias con puntaje de compatibilidad.'],
      ]}
    >
      <div className="auth-card auth-card-wide">
        <div className="auth-card-head">
          <span className="auth-badge"><Icon name="trophy" size={22} /></span>
          <div>
            <h2>Crear cuenta</h2>
            <p className="muted">Elige cómo vas a usar RingMatch.</p>
          </div>
        </div>
        <div className="role-picker mb" role="radiogroup" aria-label="Tipo de cuenta">
          {ROLES.map(([value, icon, label, desc]) => (
            <button key={value} type="button" role="radio" aria-checked={role === value}
              className={`role-option${role === value ? ' active' : ''}`} onClick={() => setRole(value)}>
              <span className="role-icon"><Icon name={icon} size={22} /></span>
              <span className="role-text"><strong>{label}</strong><small>{desc}</small></span>
              <span className="role-check"><Icon name="check" size={14} strokeWidth={3} /></span>
            </button>
          ))}
        </div>
        <RegisterForm key={role} role={role} />
        <p className="small muted mt" style={{ textAlign: 'center' }}>¿Ya tienes cuenta? <Link to="/login" className="link-strong">Inicia sesión</Link></p>
      </div>
    </AuthShell>
  )
}
