import { create } from 'zustand'

export interface User {
  id: string
  email: string
  name: string
  company: string
  role: 'admin' | 'technician' | 'manager'
  avatar?: string
}

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshToken: () => Promise<void>
  signup: (company: string, email: string, password: string) => Promise<void>
  setUser: (user: User | null) => void
  setToken: (token: string | null) => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token'),
  isLoading: false,

  setUser: (user) => {
    set({ user })
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
    } else {
      localStorage.removeItem('user')
    }
  },

  setToken: (token) => {
    set({ token })
    if (token) {
      localStorage.setItem('token', token)
    } else {
      localStorage.removeItem('token')
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true })
    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `mutation Login($email: String!, $password: String!) {
            login(email: $email, password: $password) {
              token
              user {
                id
                email
                name
                company
                role
                avatar
              }
            }
          }`,
          variables: { email, password },
        }),
      })

      const data = await response.json()
      if (data.data?.login) {
        const { token, user } = data.data.login
        get().setToken(token)
        get().setUser(user)
      } else {
        throw new Error(data.errors?.[0]?.message || 'Login failed')
      }
    } finally {
      set({ isLoading: false })
    }
  },

  signup: async (company: string, email: string, password: string) => {
    set({ isLoading: true })
    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `mutation Signup($company: String!, $email: String!, $password: String!) {
            signup(company: $company, email: $email, password: $password) {
              token
              user {
                id
                email
                name
                company
                role
                avatar
              }
            }
          }`,
          variables: { company, email, password },
        }),
      })

      const data = await response.json()
      if (data.data?.signup) {
        const { token, user } = data.data.signup
        get().setToken(token)
        get().setUser(user)
      } else {
        throw new Error(data.errors?.[0]?.message || 'Signup failed')
      }
    } finally {
      set({ isLoading: false })
    }
  },

  logout: () => {
    get().setToken(null)
    get().setUser(null)
  },

  refreshToken: async () => {
    try {
      const response = await fetch('/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${get().token}`,
        },
        body: JSON.stringify({
          query: `mutation RefreshToken {
            refreshToken {
              token
            }
          }`,
        }),
      })

      const data = await response.json()
      if (data.data?.refreshToken) {
        get().setToken(data.data.refreshToken.token)
      } else {
        get().logout()
      }
    } catch {
      get().logout()
    }
  },

  isAuthenticated: () => {
    const state = get()
    return !!state.token && !!state.user
  },
}))
