import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,  setUser]  = useState(null)
  const [loading, setLoading] = useState(true)

  // The session lives in an httpOnly cookie, so ask the server who is signed in
  useEffect(() => {
    localStorage.removeItem('reflectai_token') // left over from the old login system
    localStorage.removeItem('reflectai_user')
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    setUser(data.user)
    return data.user
  }

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password })
    setUser(data.user)
    return data.user
  }

  const updateName = async (name) => {
    const { data } = await api.patch('/auth/me', { name })
    setUser(data.user)
  }

  // If the server can't be reached this throws, and the user stays signed in
  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch (err) {
      if (err.response?.status !== 401) throw err
    }
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateName, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
