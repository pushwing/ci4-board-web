import { create } from 'zustand'

interface AuthState {
  token: string | null
  userIdx: number | null
  nickname: string | null
  initialized: boolean
  setAuth: (token: string, userIdx: number, nickname: string) => void
  clearAuth: () => void
  initFromStorage: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token:       null,
  userIdx:     null,
  nickname:    null,
  initialized: false,

  initFromStorage: () => {
    if (typeof window === 'undefined') return
    const token    = localStorage.getItem('user_token')
    const userIdx  = localStorage.getItem('user_idx')
    const nickname = localStorage.getItem('user_nickname')
    set({
      token:       token ?? null,
      userIdx:     userIdx ? Number(userIdx) : null,
      nickname:    nickname ?? null,
      initialized: true,
    })
  },

  setAuth: (token, userIdx, nickname) => {
    localStorage.setItem('user_token',    token)
    localStorage.setItem('user_idx',      String(userIdx))
    localStorage.setItem('user_nickname', nickname)
    set({ token, userIdx, nickname, initialized: true })
  },

  clearAuth: () => {
    localStorage.removeItem('user_token')
    localStorage.removeItem('user_idx')
    localStorage.removeItem('user_nickname')
    set({ token: null, userIdx: null, nickname: null })
  },
}))
