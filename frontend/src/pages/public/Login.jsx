import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/services'
import { errorMessage } from '../../api/client'
import { HOME_BY_ROLE, useAuth } from '../../auth/AuthContext'
import AuthShell from '../../components/AuthShell'
import Field from '../../components/Field'
import Icon from '../../components/Icon'
import IconInput from '../../components/IconInput'
import { loginSchema } from '../../utils/schemas'

export default function Login() {
  const { user, startSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) })

  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />

  const onSubmit = async (values) => {
    setError(null)
    try {
      const u = startSession(await authApi.login(values))
      navigate(location.state?.from || HOME_BY_ROLE[u.role], { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <AuthShell
      eyebrow="Bienvenido de vuelta"
      title="Sube al"
      accent="ring"
      text="Tu esquina te espera: revisa postulaciones, administra tu roster y arma carteleras parejas."
      points={[
        ['scale', 'Peleas parejas', 'Emparejamos por peso, edad y experiencia.'],
        ['trophy', 'Torneos en un lugar', 'Postúlate y sigue la cartelera en vivo.'],
        ['shield', 'Datos protegidos', 'Documentos verificados y acceso por rol.'],
      ]}
    >
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="auth-card-head">
          <span className="auth-badge"><Icon name="user" size={22} /></span>
          <div>
            <h2>Iniciar sesión</h2>
            <p className="muted">Ingresa con tu correo y contraseña.</p>
          </div>
        </div>
        {error && <div className="alert alert-error mb">{error}</div>}
        <div className="stack">
          <Field label="Correo" id="email" error={errors.email?.message}>
            <IconInput id="email" icon="mail" type="email" autoComplete="email" placeholder="tu@correo.com" aria-invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Contraseña" id="password" error={errors.password?.message}>
            <IconInput id="password" icon="lock" type="password" autoComplete="current-password" placeholder="••••••••" aria-invalid={!!errors.password} {...register('password')} />
          </Field>
        </div>
        <button className="btn btn-primary btn-block btn-lg mt btn-shine" disabled={isSubmitting}>
          {isSubmitting ? 'Entrando…' : <>Entrar <Icon name="arrow" size={18} /></>}
        </button>
        <div className="auth-divider"><span>¿Nuevo en RingMatch?</span></div>
        <Link to="/registro" className="btn btn-outline btn-block">Crear una cuenta</Link>
      </form>
    </AuthShell>
  )
}
