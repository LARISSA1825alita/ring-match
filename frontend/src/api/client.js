import axios from 'axios'

// Varios ambientes comparten dominio (https://ringmatch.duckdns.org/<ambiente>/ringmatch/):
// la clave incluye la ruta base para que test y prod no compartan sesión.
const BASE = import.meta.env.BASE_URL
const TOKEN_KEY = BASE === '/' ? 'ringmatch.token' : `ringmatch.token:${BASE}`

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const api = axios.create({ baseURL: `${BASE}api`, timeout: 20000 })

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear()
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

/** Mensaje legible a partir de un error de la API. */
export function errorMessage(error, fallback = 'Ocurrió un error. Intenta de nuevo.') {
  if (!error?.response) return 'No se pudo conectar con el servidor.'
  return error.response.data?.message || fallback
}

/** Errores por campo devueltos por la validación del backend. */
export function fieldErrors(error) {
  return error?.response?.data?.fieldErrors || {}
}
