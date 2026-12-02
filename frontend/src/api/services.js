import { api } from './client'

const data = (p) => p.then((r) => r.data)

export const authApi = {
  login: (body) => data(api.post('/auth/login', body)),
  registerBoxer: (body) => data(api.post('/auth/register/boxer', body)),
  registerCoach: (body) => data(api.post('/auth/register/coach', body)),
  me: () => data(api.get('/auth/me')),
}

export const catalogApi = {
  list: (name, params) => data(api.get(`/catalogs/${name}`, { params })),
  create: (name, body) => data(api.post(`/catalogs/${name}`, body)),
  update: (name, id, body) => data(api.put(`/catalogs/${name}/${id}`, body)),
  remove: (name, id) => data(api.delete(`/catalogs/${name}/${id}`)),
}

export const adminApi = {
  stats: () => data(api.get('/admin/stats')),
  users: (params) => data(api.get('/admin/users', { params })),
  setActive: (id, active) => data(api.patch(`/admin/users/${id}/active`, { active })),
  documents: (status) => data(api.get('/admin/documents', { params: { status: status || undefined } })),
  review: (id, body) => data(api.patch(`/admin/documents/${id}/review`, body)),
}

export const documentApi = {
  upload: (type, file, boxerId) => {
    const form = new FormData()
    form.append('type', type)
    form.append('file', file)
    if (boxerId) form.append('boxerId', boxerId)
    return data(api.post('/documents', form))
  },
  /** Descarga el archivo protegido como Blob (requiere token). */
  blob: (id) => api.get(`/documents/${id}/file`, { responseType: 'blob' }).then((r) => r.data),
}

export const boxerApi = {
  me: () => data(api.get('/boxers/me')),
  update: (body) => data(api.put('/boxers/me', body)),
}

export const coachApi = {
  me: () => data(api.get('/coaches/me')),
  update: (body) => data(api.put('/coaches/me', body)),
  saveGym: (body) => data(api.put('/coaches/me/gym', body)),
  gyms: () => data(api.get('/gyms')),
  roster: () => data(api.get('/coaches/me/boxers')),
  addBoxer: (body) => data(api.post('/coaches/me/boxers', body)),
  updateBoxer: (id, body) => data(api.put(`/coaches/me/boxers/${id}`, body)),
  removeBoxer: (id) => data(api.delete(`/coaches/me/boxers/${id}`)),
  bulk: (file) => {
    const form = new FormData()
    form.append('file', file)
    return data(api.post('/coaches/me/boxers/bulk', form))
  },
  template: () => api.get('/coaches/me/boxers/template.csv', { responseType: 'blob' }).then((r) => r.data),
}

export const eventApi = {
  list: (params) => data(api.get('/events', { params })),
  get: (id) => data(api.get(`/events/${id}`)),
  mine: () => data(api.get('/events/mine')),
  create: (body) => data(api.post('/events', body)),
  update: (id, body) => data(api.put(`/events/${id}`, body)),
  setStatus: (id, status) => data(api.patch(`/events/${id}/status`, { status })),
  apply: (id, boxerId) => data(api.post(`/events/${id}/applications`, boxerId ? { boxerId } : {})),
  myApplications: () => data(api.get('/applications/mine')),
  withdraw: (id) => data(api.delete(`/applications/${id}`)),
  applications: (id) => data(api.get(`/events/${id}/applications`)),
  setApplicationStatus: (id, status) => data(api.patch(`/applications/${id}`, { status })),
  suggestions: (id) => data(api.get(`/events/${id}/match-suggestions`)),
  bouts: (id) => data(api.get(`/events/${id}/bouts`)),
  createBout: (id, body) => data(api.post(`/events/${id}/bouts`, body)),
  deleteBout: (id) => data(api.delete(`/bouts/${id}`)),
  moveBout: (id, direction) => data(api.patch(`/bouts/${id}/order`, { direction })),
  setResult: (id, result) => data(api.patch(`/bouts/${id}/result`, { result })),
}
