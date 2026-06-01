// 클라이언트 사이드 fetch — localStorage 토큰 사용
const BASE = process.env.NEXT_PUBLIC_API_URL ?? ''

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('user_token') : null
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const json = await res.json()
  if (!res.ok) throw json
  return json
}

// ── 인증 ────────────────────────────────────────────────────────────────────

export const login = (login_id: string, password: string) =>
  req<{ success: boolean; data: { access_token: string; user: { idx: number; nickname: string; group_idx: number } } }>(
    'POST', '/api/v1/auth/login', { login_id, password }
  )

export const logout = () => req('POST', '/api/v1/auth/logout')

export const getMe = () =>
  req<{ success: boolean; data: { idx: number; nickname: string } }>('GET', '/api/v1/auth/me')

// ── 게시글 ──────────────────────────────────────────────────────────────────

export const createArticle = (
  bbsId: string,
  data: { title: string; contents: string; tags?: string[]; is_secret?: number }
) => req<{ success: boolean; data: { idx: number } }>('POST', `/api/v1/boards/${bbsId}/articles`, data)

export const updateArticle = (
  bbsId: string,
  idx: number,
  data: { title: string; contents: string; tags?: string[] }
) => req('PUT', `/api/v1/boards/${bbsId}/articles/${idx}`, data)

export const deleteArticle = (bbsId: string, idx: number) =>
  req('DELETE', `/api/v1/boards/${bbsId}/articles/${idx}`)

// ── 쪽지 ────────────────────────────────────────────────────────────────────

export const getInbox = (page = 1) =>
  req<any>('GET', `/api/v1/messages/inbox?page=${page}`)

export const getSent = (page = 1) =>
  req<any>('GET', `/api/v1/messages/sent?page=${page}`)

export const getMessage = (idx: number) =>
  req<any>('GET', `/api/v1/messages/${idx}`)

export const sendMessage = (to: string, title: string, contents: string) =>
  req('POST', '/api/v1/messages', { to, title, contents })

export const deleteMessage = (idx: number) =>
  req('DELETE', `/api/v1/messages/${idx}`)

// ── 프로필 ──────────────────────────────────────────────────────────────────

export const updateProfile = (data: {
  current_password: string
  nickname: string
  email: string
  new_password?: string
  new_password2?: string
}) => req('PUT', '/api/v1/auth/profile', data)

// ── 댓글 ────────────────────────────────────────────────────────────────────

export const createComment = (bbsId: string, articleIdx: number, comment: string) =>
  req('POST', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments`, { comment })

export const updateComment = (bbsId: string, articleIdx: number, cIdx: number, comment: string) =>
  req('PUT', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments/${cIdx}`, { comment })

export const deleteComment = (bbsId: string, articleIdx: number, cIdx: number) =>
  req('DELETE', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments/${cIdx}`)
