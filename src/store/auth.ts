import { create } from 'zustand'

interface AuthState {
  token:       string | null
  userIdx:     number | null
  nickname:    string | null
  groupIdx:    number | null
  initialized: boolean
  setAuth: (token: string, userIdx: number, nickname: string, groupIdx: number) => void
  clearAuth: () => void
  initFromStorage: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token:       null,
  userIdx:     null,
  nickname:    null,
  groupIdx:    null,
  initialized: false,

  initFromStorage: () => {
    if (typeof window === 'undefined') return
    const token    = localStorage.getItem('user_token')
    const userIdx  = localStorage.getItem('user_idx')
    const nickname = localStorage.getItem('user_nickname')
    const groupIdx = localStorage.getItem('user_group_idx')
    set({
      token:       token ?? null,
      userIdx:     userIdx  ? Number(userIdx)  : null,
      nickname:    nickname ?? null,
      groupIdx:    groupIdx ? Number(groupIdx) : null,
      initialized: true,
    })
  },

  setAuth: (token, userIdx, nickname, groupIdx) => {
    localStorage.setItem('user_token',     token)
    localStorage.setItem('user_idx',       String(userIdx))
    localStorage.setItem('user_nickname',  nickname)
    localStorage.setItem('user_group_idx', String(groupIdx))
    set({ token, userIdx, nickname, groupIdx, initialized: true })
  },

  clearAuth: () => {
    localStorage.removeItem('user_token')
    localStorage.removeItem('user_idx')
    localStorage.removeItem('user_nickname')
    localStorage.removeItem('user_group_idx')
    set({ token: null, userIdx: null, nickname: null, groupIdx: null })
  },
}))
