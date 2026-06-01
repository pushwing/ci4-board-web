import { create } from 'zustand'

interface AuthState {
  token: string | null
  userIdx: number | null
  nickname: string | null
  setAuth: (token: string, userIdx: number, nickname: string) => void
  clearAuth: () => void
}

const getToken = () =>
  typeof window !== 'undefined' ? localStorage.getItem('user_token') : null

export const useAuthStore = create<AuthState>((set) => ({
  token:    getToken(),
  userIdx:  null,
  nickname: null,
  setAuth: (token, userIdx, nickname) => {
    localStorage.setItem('user_token', token)
    set({ token, userIdx, nickname })
  },
  clearAuth: () => {
    localStorage.removeItem('user_token')
    set({ token: null, userIdx: null, nickname: null })
  },
}))
