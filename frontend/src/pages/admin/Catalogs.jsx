import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { catalogApi } from '../../api/services'
import { errorMessage, fieldErrors } from '../../api/client'
import EmptyState from '../../components/EmptyState'
import Field from '../../components/Field'
import Icon from '../../components/Icon'
import Modal from '../../components/Modal'
import Spinner from '../../components/Spinner'
import { useToast } from '../../components/Toast'
import { useAsync } from '../../components/useAsync'
import { GENDER_LABEL } from '../../utils/format'

const GENDER_OPTIONS = [['MALE', 'Varonil'], ['FEMALE', 'Femenil']]

/** Configuración declarativa de cada catálogo (RF-07 a RF-11). */
const CATALOGS = {
  'weight-categories': {
    label: 'Categorías de peso',
    singular: 'categoría',
    columns: [['name', 'Nombre'], ['gender', 'Rama', (v) => GENDER_LABEL[v]], ['minKg', 'Más de (kg)'], ['maxKg', 'Hasta (kg)']],
    fields: [
      { name: 'name', label: 'Nombre', rules: { required: 'Obligatorio', maxLength: { value: 60, message: 'Máximo 60' } } },
      { name: 'gender', label: 'Rama', type: 'select', options: GENDER_OPTIONS, rules: { required: 'Obligatorio' } },
      { name: 'minKg', label: 'Peso mínimo (exclusivo, kg)', type: 'number', rules: { required: 'Obligatorio', min: { value: 0, message: 'Mínimo 0' } } },
      { name: 'maxKg', label: 'Peso máximo (inclusivo, kg)', type: 'number', rules: { required: 'Obligatorio', min: { value: 1, message: 'Mínimo 1' } } },
    ],
    toBody: (v) => ({ ...v, minKg: Number(v.minKg), maxKg: Number(v.maxKg) }),
  },
  commissions: {
    label: 'Comisiones',
    singular: 'comisión',
    columns: [['acronym', 'Siglas'], ['name', 'Nombre'], ['stateName', 'Estado']],
    fields: [
      { name: 'name', label: 'Nombre', full: true, rules: { required: 'Obligatorio', maxLength: { value: 150, message: 'Máximo 150' } } },
      { name: 'acronym', label: 'Siglas', rules: { required: 'Obligatorio', maxLength: { value: 20, message: 'Máximo 20' } } },
      { name: 'stateId', label: 'Estado (opcional)', type: 'state' },
    ],
    toBody: (v) => ({ ...v, stateId: v.stateId ? Number(v.stateId) : null }),
  },
  states: {
    label: 'Estados',
    singular: 'estado',
    columns: [['code', 'Clave'], ['name', 'Nombre']],
    fields: [
      { name: 'name', label: 'Nombre', rules: { required: 'Obligatorio', maxLength: { value: 80, message: 'Máximo 80' } } },
      { name: 'code', label: 'Clave', rules: { required: 'Obligatorio', maxLength: { value: 10, message: 'Máximo 10' } } },
    ],
    toBody: (v) => v,
  },
  municipalities: {
    label: 'Municipios',
    singular: 'municipio',
    columns: [['name', 'Nombre'], ['stateName', 'Estado']],
    fields: [
      { name: 'name', label: 'Nombre', rules: { required: 'Obligatorio', maxLength: { value: 120, message: 'Máximo 120' } } },
      { name: 'stateId', label: 'Estado', type: 'state', rules: { required: 'Obligatorio' } },
    ],
    toBody: (v) => ({ ...v, stateId: Number(v.stateId) }),
    filterByState: true,
  },
  'document-types': {
    label: 'Tipos de documento',
    singular: 'tipo de documento',
    columns: [['code', 'Clave'], ['name', 'Nombre'], ['description', 'Descripción']],
    fields: [
      { name: 'code', label: 'Clave', hint: 'MAYÚSCULAS_Y_GUIONES', rules: { required: 'Obligatorio', pattern: { value: /^[A-Z_]{3,40}$/, message: 'Usa MAYÚSCULAS y guiones bajos' } } },
      { name: 'name', label: 'Nombre', rules: { required: 'Obligatorio', maxLength: { value: 100, message: 'Máximo 100' } } },
      { name: 'description', label: 'Descripción', full: true, type: 'textarea', rules: { maxLength: { value: 255, message: 'Máximo 255' } } },
    ],
    toBody: (v) => v,
  },
}

function CatalogForm({ config, item, states, onSaved, onClose, catalog }) {
  const notify = useToast()
  const defaults = Object.fromEntries(config.fields.map((f) => [f.name, item?.[f.name] ?? '']))
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: defaults })
  const [error, setFormError] = useState(null)

  const onSubmit = async (values) => {
    setFormError(null)
    try {
      const body = config.toBody(values)
      if (item) await catalogApi.update(catalog, item.id, body)
      else await catalogApi.create(catalog, body)
      notify(item ? 'Registro actualizado.' : 'Registro creado.')
      onSaved()
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, m]) => setError(k, { message: m }))
      setFormError(errorMessage(e))
    }
  }

  return (
    <Modal title={`${item ? 'Editar' : 'Nueva'} ${config.singular}`} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {error && <div className="alert alert-error mb">{error}</div>}
        <div className="form-grid">
          {config.fields.map((f) => {
            const common = { id: f.name, 'aria-invalid': !!errors[f.name], ...register(f.name, f.rules) }
            let control
            if (f.type === 'select') {
              control = <select className="select" {...common}><option value="">Selecciona…</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            } else if (f.type === 'state') {
              control = <select className="select" {...common}><option value="">Sin estado</option>{states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            } else if (f.type === 'textarea') {
              control = <textarea className="textarea" {...common} />
            } else {
              control = <input className="input" type={f.type === 'number' ? 'number' : 'text'} step="0.1" {...common} />
            }
            return (
              <Field key={f.name} label={f.label} id={f.name} hint={f.hint} error={errors[f.name]?.message} className={f.full ? 'full' : ''}>
                {control}
              </Field>
            )
          })}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Catalogs() {
  const [catalog, setCatalog] = useState('weight-categories')
  const [stateFilter, setStateFilter] = useState('')
  const [editing, setEditing] = useState(null) // null | {} (nuevo) | item
  const notify = useToast()
  const config = CATALOGS[catalog]
  const states = useAsync(() => catalogApi.list('states'), [])
  const list = useAsync(
    () => catalogApi.list(catalog, config.filterByState && stateFilter ? { stateId: stateFilter } : undefined),
    [catalog, stateFilter],
  )

  const remove = async (item) => {
    if (!window.confirm(`¿Eliminar "${item.name}"? Esta acción no se puede deshacer.`)) return
    try {
      await catalogApi.remove(catalog, item.id)
      notify('Registro eliminado.')
      list.reload()
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <div className="eyebrow">SuperAdmin</div>
          <h1>Catálogos</h1>
          <p>Datos maestros que usa toda la plataforma.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" /> Nuevo registro</button>
      </div>

      <div className="tabs" role="tablist">
        {Object.entries(CATALOGS).map(([key, c]) => (
          <button key={key} role="tab" aria-selected={catalog === key} className={catalog === key ? 'active' : ''}
            onClick={() => { setCatalog(key); setStateFilter('') }}>{c.label}</button>
        ))}
      </div>

      {config.filterByState && (
        <div className="row mb">
          <label htmlFor="sf" className="small"><strong>Filtrar por estado</strong></label>
          <select id="sf" className="select" style={{ maxWidth: 260 }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="">Todos</option>
            {states.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}

      {list.loading && <Spinner />}
      {list.error && <div className="alert alert-error">{list.error}</div>}
      {list.data && list.data.length === 0 && <div className="card"><EmptyState title="Sin registros">Agrega el primero con “Nuevo registro”.</EmptyState></div>}
      {list.data && list.data.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>{config.columns.map(([k, l]) => <th key={k}>{l}</th>)}<th className="right">Acciones</th></tr>
            </thead>
            <tbody>
              {list.data.map((item) => (
                <tr key={item.id}>
                  {config.columns.map(([k, , fmt]) => <td key={k}>{fmt ? fmt(item[k]) : item[k] ?? '—'}</td>)}
                  <td>
                    <div className="actions">
                      <button className="icon-btn" aria-label={`Editar ${item.name}`} onClick={() => setEditing(item)}><Icon name="edit" size={16} /></button>
                      <button className="icon-btn" aria-label={`Eliminar ${item.name}`} onClick={() => remove(item)} style={{ color: 'var(--red)' }}><Icon name="trash" size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CatalogForm key={catalog + (editing.id || 'new')} catalog={catalog} config={config}
          item={editing.id ? editing : null} states={states.data || []}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload() }} />
      )}
    </div>
  )
}
