import { forwardRef, useState } from 'react'
import Icon from './Icon'

/** Input con icono a la izquierda; si es contraseña agrega botón para mostrarla. */
const IconInput = forwardRef(function IconInput({ icon, type = 'text', ...props }, ref) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className={`input-icon${isPassword ? ' has-toggle' : ''}`}>
      {icon && <Icon name={icon} size={18} className="input-icon-lead" />}
      <input ref={ref} type={isPassword && show ? 'text' : type} className="input" {...props} />
      {isPassword && (
        <button type="button" className="input-icon-toggle" onClick={() => setShow((v) => !v)}
          aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={show}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
        </button>
      )}
    </div>
  )
})

export default IconInput
