import { STATUS } from '../utils/format'

export default function StatusBadge({ kind, value }) {
  const [label, cls] = STATUS[kind]?.[value] || [value, 'badge-muted']
  return <span className={`badge ${cls}`}>{label}</span>
}
