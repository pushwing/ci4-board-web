import { create } from 'zustand'

interface AuthState {
  token:        string | null
  refreshToken: string | null
  userIdx:      number | null
  nickname:     string | null
  groupIdx:     number | null
  initialized:  boolean
  setAuth: (token: string, refreshToken: string, userIdx: number, nickname: string, groupIdx: number) => void
  updateToken: (token: string) => void
  clearAuth: () => void
  initFromStorage: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token:        null,
  refreshToken: null,
  userIdx:      null,
  nickname:     null,
  groupIdx:     null,
  initialized:  false,

  initFromStorage: () => {
    if (typeof window === 'undefined') return
    const token        = localStorage.getItem('user_token')
    const refreshToken = localStorage.getItem('user_refresh_token')
    const userIdx      = localStorage.getItem('user_idx')
    const nickname     = localStorage.getItem('user_nickname')
    const groupIdx     = localStorage.getItem('user_group_idx')
    set({
      token:        token ?? null,
      refreshToken: refreshToken ?? null,
      userIdx:      userIdx  ? Number(userIdx)  : null,
      nickname:     nickname ?? null,
      groupIdx:     groupIdx ? Number(groupIdx) : null,
      initialized:  true,
    })
  },

  setAuth: (token, refreshToken, userIdx, nickname, groupIdx) => {
    localStorage.setItem('user_token',         token)
    localStorage.setItem('user_refresh_token', refreshToken)
    localStorage.setItem('user_idx',           String(userIdx))
    localStorage.setItem('user_nickname',      nickname)
    localStorage.setItem('user_group_idx',     String(groupIdx))
    set({ token, refreshToken, userIdx, nickname, groupIdx, initialized: true })
  },

  updateToken: (token) => {
    localStorage.setItem('user_token', token)
    set({ token })
  },

  clearAuth: () => {
    localStorage.removeItem('user_token')
    localStorage.removeItem('user_refresh_token')
    localStorage.removeItem('user_idx')
    localStorage.removeItem('user_nickname')
    localStorage.removeItem('user_group_idx')
    set({ token: null, refreshToken: null, userIdx: null, nickname: null, groupIdx: null })
  },
}))
