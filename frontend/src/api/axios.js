import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  withCredentials: true,
})

// Send to login when a session expires (but not for the sign-in checks themselves)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    if (error.response?.status === 401 && !['/auth/me', '/auth/login', '/auth/logout'].includes(url)) {
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
