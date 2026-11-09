import { defineStore } from 'pinia'
import { getAdminInfoApi, loginApi, logoutApi } from '@/api/auth'
import type { AdminProfile, LoginCredentials } from '@/types/api'

const TOKEN_KEY = 'mall_admin_token'
const PROFILE_KEY = 'mall_admin_profile'

function readStoredProfile(): AdminProfile | null {
  const value = localStorage.getItem(PROFILE_KEY)

  if (!value) {
    return null
  }

  try {
    return JSON.parse(value) as AdminProfile
  } catch {
    localStorage.removeItem(PROFILE_KEY)
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || '',
    profile: readStoredProfile(),
    profileLoaded: Boolean(readStoredProfile())
  }),
  getters: {
    isAuthenticated: state => Boolean(state.token),
    displayName: state => state.profile?.username || 'Admin',
    isDemoViewer: state =>
      state.profile?.username === 'demo_viewer' ||
      Boolean(state.profile?.roles?.includes('Demo Viewer')),
    isReadOnly(): boolean {
      return this.isDemoViewer
    }
  },
  actions: {
    setToken(token: string) {
      this.token = token
      localStorage.setItem(TOKEN_KEY, token)
    },
    setProfile(profile: AdminProfile | null) {
      this.profile = profile
      this.profileLoaded = Boolean(profile)

      if (profile) {
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
      } else {
        localStorage.removeItem(PROFILE_KEY)
      }
    },
    clearSession() {
      this.token = ''
      this.profile = null
      this.profileLoaded = false
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(PROFILE_KEY)
    },
    async login(credentials: LoginCredentials) {
      const result = await loginApi(credentials)
      const loginData = result.data || {}
      const token = `${loginData.tokenHead || ''}${loginData.token || ''}`

      if (!token) {
        throw new Error('Login succeeded but no token was returned')
      }

      this.setToken(token)
      await this.loadProfile()
    },
    async loadProfile() {
      const result = await getAdminInfoApi()
      this.setProfile(result.data || null)
    },
    async logout() {
      try {
        if (this.token) {
          await logoutApi()
        }
      } finally {
        this.clearSession()
      }
    }
  }
})
