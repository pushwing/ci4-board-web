// 클라이언트 사이드 fetch — localStorage 토큰 사용
const BASE = process.env.NEXT_PUBLIC_API_URL ?? ''

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('user_token') : null
}
function getRefreshToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('user_refresh_token') : null
}

// 토큰 갱신 (동시 요청 중복 방지)
let refreshingPromise: Promise<string | null> | null = null
async function tryRefresh(): Promise<string | null> {
  if (refreshingPromise) return refreshingPromise
  refreshingPromise = (async () => {
    const rt = getRefreshToken()
    if (!rt) return null
    try {
      const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: rt }),
      })
      if (!res.ok) return null
      const json = await res.json()
      const newToken: string = json.data?.access_token
      if (newToken) {
        localStorage.setItem('user_token', newToken)
        return newToken
      }
      return null
    } catch {
      return null
    } finally {
      refreshingPromise = null
    }
  })()
  return refreshingPromise
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const doFetch = (token: string | null) =>
    fetch(`${BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let res = await doFetch(getToken())

  // 401이면 토큰 갱신 후 1회 재시도
  if (res.status === 401) {
    const newToken = await tryRefresh()
    if (newToken) {
      res = await doFetch(newToken)
    }
  }

  const json = await res.json()
  if (!res.ok) throw { ...json, status: res.status }
  return json
}

// ── 인증 ────────────────────────────────────────────────────────────────────

export const login = (login_id: string, password: string) =>
  req<{ success: boolean; data: { access_token: string; refresh_token: string; user: { idx: number; nickname: string; group_idx: number } } }>(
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

// ── 파일 첨부 ────────────────────────────────────────────────────────────────

export const uploadFiles = async (bbsIdx: number, articleIdx: number, files: File[]) => {
  const makeFormData = () => {
    const fd = new FormData()
    fd.append('bbs_idx', String(bbsIdx))
    fd.append('article_idx', String(articleIdx))
    files.forEach((f) => fd.append('attachments[]', f))
    return fd
  }
  const doUpload = (token: string | null) =>
    fetch('/api/v1/files', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: makeFormData(),
    })

  let res = await doUpload(getToken())
  if (res.status === 401) {
    const newToken = await tryRefresh()
    if (newToken) res = await doUpload(newToken)
  }

  const json = await res.json()
  if (!res.ok) throw { ...json, status: res.status }
  return json
}

export const deleteFile = (fileIdx: number) =>
  req('DELETE', `/api/v1/files/${fileIdx}`)

// ── 파일 라이브러리 ──────────────────────────────────────────────────────────

export const getMyLibrary = (page = 1) =>
  req<any>('GET', `/api/v1/cms/library/files?page=${page}`)

export const getPublicLibrary = (page = 1, mime = '', q = '') => {
  const params = new URLSearchParams({ page: String(page) })
  if (mime) params.set('mime', mime)
  if (q)    params.set('q', q)
  return req<any>('GET', `/api/v1/cms/library/files/public?${params}`)
}

export const uploadLibraryFile = async (file: File, isPublic = false): Promise<any> => {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('is_public', isPublic ? '1' : '0')

  const doUpload = (token: string | null) =>
    fetch(`${BASE}/api/v1/cms/library/files`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    })

  let res = await doUpload(getToken())
  if (res.status === 401) {
    const newToken = await tryRefresh()
    if (newToken) res = await doUpload(newToken)
  }

  const json = await res.json()
  if (!res.ok) throw { ...json, status: res.status }
  return json
}

export const updateLibraryFile = (idx: number, alt_text: string | null, is_public?: 0 | 1) =>
  req('PUT', `/api/v1/cms/library/files/${idx}`, { alt_text, ...(is_public !== undefined ? { is_public } : {}) })

export const deleteLibraryFile = (idx: number) =>
  req('DELETE', `/api/v1/cms/library/files/${idx}`)

// ── 댓글 ────────────────────────────────────────────────────────────────────

export const createComment = (bbsId: string, articleIdx: number, comment: string) =>
  req('POST', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments`, { comment })

export const updateComment = (bbsId: string, articleIdx: number, cIdx: number, comment: string) =>
  req('PUT', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments/${cIdx}`, { comment })

export const deleteComment = (bbsId: string, articleIdx: number, cIdx: number) =>
  req('DELETE', `/api/v1/boards/${bbsId}/articles/${articleIdx}/comments/${cIdx}`)
