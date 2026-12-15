import axios from 'axios'

export const AUTH_STORAGE_KEY = 'fooddash_auth'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config) => {
  const saved = localStorage.getItem(AUTH_STORAGE_KEY)
  if (saved) {
    const { token } = JSON.parse(saved)
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// An expired or invalid token on a protected call logs the user out (AuthContext listens for this event).
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/')
    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event('fooddash:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export default client
