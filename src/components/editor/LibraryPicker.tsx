'use client'

import { useEffect, useState } from 'react'
import { getPublicLibrary, getMyLibrary } from '@/lib/clientApi'

interface LibFile {
  idx: number
  original_name: string
  mime_type: string
  file_size: number
  alt_text: string | null
  url: string
}

type Tab = 'public' | 'mine'

function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function FileIcon({ mime }: { mime: string }) {
  if (mime.includes('pdf'))  return <span className="text-3xl">📄</span>
  if (mime.includes('zip'))  return <span className="text-3xl">🗜</span>
  if (mime.includes('word') || mime.includes('msword')) return <span className="text-3xl">📝</span>
  return <span className="text-3xl">📁</span>
}

interface Props {
  open: boolean
  onClose: () => void
  onSelect: (url: string, name: string, mime: string) => void
}

export default function LibraryPicker({ open, onClose, onSelect }: Props) {
  const [tab, setTab]       = useState<Tab>('public')
  const [keyword, setKeyword] = useState('')
  const [page, setPage]     = useState(1)
  const [files, setFiles]   = useState<LibFile[]>([])
  const [total, setTotal]   = useState(0)
  const [perPage, setPerPage] = useState(20)
  const [loading, setLoading] = useState(false)

  const token = typeof window !== 'undefined' ? localStorage.getItem('user_token') : null

  useEffect(() => {
    if (!open) return
    load()
  }, [open, tab, page])

  // 키워드 디바운스
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => { setPage(1); load() }, 300)
    return () => clearTimeout(t)
  }, [keyword])

  const load = () => {
    setLoading(true)
    const fetch = tab === 'public'
      ? getPublicLibrary(page, '', keyword)
      : getMyLibrary(page)
    fetch
      .then((r: any) => {
        const d = r.data
        setFiles(d?.items ?? [])
        setTotal(d?.total ?? 0)
        setPerPage(d?.per_page ?? 20)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  const handleSelect = (f: LibFile) => {
    onSelect(f.url, f.original_name, f.mime_type)
    onClose()
  }

  const switchTab = (t: Tab) => { setTab(t); setPage(1); setKeyword('') }

  if (!open) return null

  const totalPages = Math.ceil(total / perPage)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 flex flex-col"
        style={{ maxHeight: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <span className="font-semibold text-sm">파일 라이브러리에서 삽입</span>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
        </div>

        {/* 탭 + 검색 */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-100">
          <div className="flex rounded-md border border-gray-200 overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => switchTab('public')}
              className={`px-3 py-1.5 transition-colors ${tab === 'public' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              🌐 공용 파일
            </button>
            {token && (
              <button
                type="button"
                onClick={() => switchTab('mine')}
                className={`px-3 py-1.5 border-l border-gray-200 transition-colors ${tab === 'mine' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                🗂 내 파일
              </button>
            )}
          </div>
          {tab === 'public' && (
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="파일명 검색…"
              className="flex-1 border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-400"
            />
          )}
        </div>

        {/* 파일 그리드 */}
        <div className="flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">로딩 중…</div>
          ) : files.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">파일이 없습니다.</div>
          ) : (
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))' }}>
              {files.map((f) => (
                <button
                  key={f.idx}
                  type="button"
                  onClick={() => handleSelect(f)}
                  className="group flex flex-col items-center gap-1 p-2 border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition-all text-left"
                >
                  <div className="w-full aspect-square flex items-center justify-center overflow-hidden rounded bg-gray-50">
                    {f.mime_type.startsWith('image/') ? (
                      <img
                        src={f.url}
                        alt={f.alt_text ?? f.original_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileIcon mime={f.mime_type} />
                    )}
                  </div>
                  <span
                    className="w-full text-center text-xs text-gray-600 truncate group-hover:text-blue-600"
                    title={f.original_name}
                  >
                    {f.original_name}
                  </span>
                  <span className="text-xs text-gray-400">{formatBytes(f.file_size)}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-1 px-4 py-2 border-t border-gray-100">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`w-7 h-7 text-xs rounded border ${
                  p === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:border-blue-400 text-gray-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
