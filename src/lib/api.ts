const BASE = process.env.API_URL ?? 'http://localhost:8080'

async function apiFetch<T>(path: string, options?: RequestInit & { revalidate?: number }): Promise<T> {
  const { revalidate, cache, ...rest } = options as RequestInit & { revalidate?: number } ?? {}
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    cache: cache ?? (revalidate !== undefined ? undefined : 'no-store'),
    next:  revalidate !== undefined ? { revalidate } : undefined,
  })
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json()
}

// ── 사이트 설정 ──────────────────────────────────────────────────────────────

export const getSiteConfig = () =>
  apiFetch<{ success: boolean; data: { browser_title_fix_value?: string; join_used?: string; site_block_used?: string; site_block_contents?: string } }>(
    '/api/v1/config',
    { revalidate: 60 }
  )

// ── CMS ─────────────────────────────────────────────────────────────────────

export const getBanners = (position?: string) =>
  apiFetch<{ success: boolean; data: import('@/types').Banner[] }>(
    `/api/v1/cms/banners${position ? `?position=${position}` : ''}`,
    { revalidate: 60 }
  )

export const getPopups = () =>
  apiFetch<{ success: boolean; data: import('@/types').Popup[] }>(
    '/api/v1/cms/popups',
    { revalidate: 60 }
  )

export const getMenus = () =>
  apiFetch<{ success: boolean; data: import('@/types').MenuItem[] }>(
    '/api/v1/cms/menus',
    { cache: 'no-store' }   // 어드민 메뉴 변경이 즉시 반영되도록 캐시 비활성화
  )

export const getCmsPage = (slug: string) =>
  apiFetch<{ success: boolean; data: import('@/types').CmsPage }>(
    `/api/v1/cms/pages/${slug}`,
    { revalidate: 60 }
  )

// ── 게시판 ──────────────────────────────────────────────────────────────────

export const getBoards = () =>
  apiFetch<{ success: boolean; data: import('@/types').Board[] }>(
    '/api/v1/boards',
    { revalidate: 300 }
  )

export const getBoard = (bbsId: string) =>
  apiFetch<{ success: boolean; data: { idx: number; bbs_id: string; bbs_name: string } }>(
    `/api/v1/boards/${bbsId}`,
    { revalidate: 300 }
  )

export const getArticles = (bbsId: string, page = 1, keyword = '', perPage = 15) =>
  apiFetch<{ success: boolean; data: import('@/types').Article[]; meta: { page: number; per_page: number; total: number; last_page: number } }>(
    `/api/v1/boards/${bbsId}/articles?page=${page}&per_page=${perPage}${keyword ? `&keyword=${encodeURIComponent(keyword)}` : ''}`,
    { revalidate: 30 }
  )

export const getArticle = (bbsId: string, idx: number) =>
  apiFetch<{ success: boolean; data: import('@/types').ArticleDetail }>(
    `/api/v1/boards/${bbsId}/articles/${idx}`,
    { revalidate: 30 }
  )
