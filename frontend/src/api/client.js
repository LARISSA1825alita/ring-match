import axios from 'axios'

const TOKEN_KEY = 'ringmatch.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Relativo a la ruta de la app (/ringmatch/api/...): funciona detrás del proxy con prefijo y en la raíz.
export const api = axios.create({ baseURL: `${import.meta.env.BASE_URL}api`, timeout: 20000 })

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
