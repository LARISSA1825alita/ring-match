import { AxiosError } from 'axios'
import { ApiError, handle } from './server'

const latency = () => new Promise((r) => setTimeout(r, 120 + Math.random() * 180))

/** Adaptador de Axios que atiende las peticiones con el backend simulado en lugar de la red. */
export async function demoAdapter(config) {
  await latency()
  const url = new URL(config.url, 'http://demo.local')
  const query = { ...Object.fromEntries(url.searchParams), ...(config.params || {}) }
  Object.keys(query).forEach((k) => query[k] === undefined && delete query[k])
  let body = config.data
  if (typeof body === 'string' && body) body = JSON.parse(body)
  const headers = typeof config.headers?.toJSON === 'function' ? config.headers.toJSON() : config.headers
  try {
    const { status, data } = await handle({ method: config.method.toUpperCase(), path: url.pathname, query, body, headers })
    return { data, status, statusText: 'OK', headers: {}, config, request: {} }
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError(500, 'Error inesperado en la demo.')
    if (!(e instanceof ApiError)) console.error(e)
    const response = {
      data: { status: err.status, message: err.message, fieldErrors: err.fieldErrors || {} },
      status: err.status, statusText: err.message, headers: {}, config, request: {},
    }
    throw new AxiosError(err.message, String(err.status), config, {}, response)
  }
}
