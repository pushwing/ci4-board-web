'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { useAuthStore } from '@/store/auth'
import {
  getMyLibrary, getPublicLibrary,
  uploadLibraryFile, updateLibraryFile, deleteLibraryFile,
} from '@/lib/clientApi'

interface LibraryFile {
  idx: number
  source: 'direct' | 'wysiwyg'
  original_name: string
  file_path: string
  mime_type: string
  file_size: number
  alt_text: string | null
  is_public: 0 | 1
  used_count: number
  timestamp_insert: number
  url: string
}

interface LibraryUsage {
  type: string
  idx: number
  hint: string
}

type Tab = 'mine' | 'public'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileIcon({ mime }: { mime: string }) {
  if (mime.startsWith('image/')) return <span>🖼</span>
  if (mime.includes('pdf')) return <span>📄</span>
  if (mime.includes('zip')) return <span>🗜</span>
  return <span>📁</span>
}

function PublicBadge({ isPublic }: { isPublic: 0 | 1 }) {
  return isPublic === 1
    ? <span className="px-1.5 py-0.5 text-xs rounded bg-green-100 text-green-700">공용</span>
    : <span className="px-1.5 py-0.5 text-xs rounded bg-gray-100 text-gray-500">비공개</span>
}

// ── 파일 행 컴포넌트 ──────────────────────────────────────────────────────────

function FileRow({
  file,
  editable,
  onEdit,
  onDelete,
  onTogglePublic,
}: {
  file: LibraryFile
  editable: boolean
  onEdit: (f: LibraryFile) => void
  onDelete: (f: LibraryFile) => void
  onTogglePublic?: (f: LibraryFile) => void
}) {
  return (
    <tr className="hover:bg-gray-50">
      <td className="px-3 py-2 w-10">
        {file.mime_type.startsWith('image/') ? (
          <img
            src={file.url}
            alt={file.alt_text ?? file.original_name}
            className="w-8 h-8 object-cover rounded border border-gray-200"
          />
        ) : (
          <span className="text-xl leading-none"><FileIcon mime={file.mime_type} /></span>
        )}
      </td>
      <td className="px-3 py-2">
        <a href={file.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all text-sm">
          {file.original_name}
        </a>
      </td>
      <td className="px-3 py-2">
        {file.source === 'wysiwyg'
          ? <span className="px-1.5 py-0.5 text-xs rounded bg-purple-100 text-purple-700">에디터</span>
          : <span className="px-1.5 py-0.5 text-xs rounded bg-gray-100 text-gray-500">직접</span>}
      </td>
      <td className="px-3 py-2">
        <PublicBadge isPublic={file.is_public} />
      </td>
      <td className="px-3 py-2 text-gray-400 text-xs">{formatBytes(file.file_size)}</td>
      <td className="px-3 py-2 text-gray-400 text-xs italic truncate max-w-[120px]">
        {file.alt_text ?? <span className="text-gray-300">—</span>}
      </td>
      <td className="px-3 py-2 text-gray-400 text-xs whitespace-nowrap">
        {dayjs.unix(file.timestamp_insert).format('YYYY-MM-DD')}
      </td>
      {editable && (
        <td className="px-3 py-2">
          <div className="flex gap-1">
            {onTogglePublic && (
              <button
                onClick={() => onTogglePublic(file)}
                title={file.is_public === 1 ? '비공개로 변경' : '공용으로 변경'}
                className="px-2 py-0.5 text-xs border border-gray-300 rounded hover:border-blue-400 hover:text-blue-600"
              >
                {file.is_public === 1 ? '🔒' : '🌐'}
              </button>
            )}
            <button
              onClick={() => onEdit(file)}
              className="px-2 py-0.5 text-xs border border-gray-300 rounded hover:border-blue-400 hover:text-blue-600"
            >
              수정
            </button>
            <button
              onClick={() => onDelete(file)}
              className="px-2 py-0.5 text-xs border border-red-200 text-red-500 rounded hover:bg-red-50"
            >
              삭제
            </button>
          </div>
        </td>
      )}
    </tr>
  )
}

// ── 메인 페이지 ───────────────────────────────────────────────────────────────

export default function LibraryPage() {
  const router = useRouter()
  const { token, initialized, initFromStorage } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [tab, setTab]           = useState<Tab>('mine')
  const [uploadPublic, setUploadPublic] = useState(false)

  const [myFiles, setMyFiles]   = useState<LibraryFile[]>([])
  const [myMeta, setMyMeta]     = useState<any>(null)
  const [myPage, setMyPage]     = useState(1)
  const [myLoading, setMyLoading] = useState(true)

  const [pubFiles, setPubFiles] = useState<LibraryFile[]>([])
  const [pubMeta, setPubMeta]   = useState<any>(null)
  const [pubPage, setPubPage]   = useState(1)
  const [pubQ, setPubQ]         = useState('')
  const [pubLoading, setPubLoading] = useState(false)

  const [uploading, setUploading] = useState(false)

  const [editTarget, setEditTarget] = useState<LibraryFile | null>(null)
  const [editAlt, setEditAlt]       = useState('')
  const [editPublic, setEditPublic] = useState<0 | 1>(0)
  const [editSaving, setEditSaving] = useState(false)

  const [confirmDelete, setConfirmDelete] = useState<LibraryFile | null>(null)
  const [usageConflict, setUsageConflict] = useState<LibraryUsage[] | null>(null)

  useEffect(() => { if (!initialized) initFromStorage() }, [initialized, initFromStorage])

  useEffect(() => {
    if (!initialized) return
    if (!token) { router.replace('/login?redirect=/library'); return }
    loadMyFiles()
  }, [token, initialized, myPage, router])

  useEffect(() => {
    if (!initialized || !token) return
    if (tab === 'public') loadPublicFiles()
  }, [tab, pubPage, pubQ, initialized, token])

  const loadMyFiles = () => {
    setMyLoading(true)
    getMyLibrary(myPage)
      .then((r: any) => { setMyFiles(r.data?.items ?? []); setMyMeta(r.data) })
      .catch(() => {})
      .finally(() => setMyLoading(false))
  }

  const loadPublicFiles = () => {
    setPubLoading(true)
    getPublicLibrary(pubPage, '', pubQ)
      .then((r: any) => { setPubFiles(r.data?.items ?? []); setPubMeta(r.data) })
      .catch(() => {})
      .finally(() => setPubLoading(false))
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (!file) return
    setUploading(true)
    try {
      await uploadLibraryFile(file, uploadPublic)
      setMyPage(1)
      loadMyFiles()
      if (uploadPublic && tab === 'public') loadPublicFiles()
    } catch (err: any) {
      alert(err?.message ?? '업로드에 실패했습니다.')
    } finally {
      setUploading(false)
    }
  }

  const openEdit = (f: LibraryFile) => {
    setEditTarget(f)
    setEditAlt(f.alt_text ?? '')
    setEditPublic(f.is_public)
  }

  const saveEdit = async () => {
    if (!editTarget) return
    setEditSaving(true)
    try {
      await updateLibraryFile(editTarget.idx, editAlt.trim() || null, editPublic)
      setMyFiles((prev) => prev.map((f) =>
        f.idx === editTarget.idx ? { ...f, alt_text: editAlt.trim() || null, is_public: editPublic } : f
      ))
      setEditTarget(null)
    } catch (err: any) {
      alert(err?.message ?? '수정에 실패했습니다.')
    } finally {
      setEditSaving(false)
    }
  }

  const togglePublic = async (f: LibraryFile) => {
    const next: 0 | 1 = f.is_public === 1 ? 0 : 1
    try {
      await updateLibraryFile(f.idx, f.alt_text, next)
      setMyFiles((prev) => prev.map((item) =>
        item.idx === f.idx ? { ...item, is_public: next } : item
      ))
    } catch (err: any) {
      alert(err?.message ?? '변경에 실패했습니다.')
    }
  }

  const doDelete = async () => {
    if (!confirmDelete) return
    try {
      await deleteLibraryFile(confirmDelete.idx)
      setMyFiles((prev) => prev.filter((f) => f.idx !== confirmDelete.idx))
      setConfirmDelete(null)
    } catch (err: any) {
      setConfirmDelete(null)
      if (err?.status === 409 && err?.usages) {
        setUsageConflict(err.usages)
      } else {
        alert(err?.message ?? '삭제에 실패했습니다.')
      }
    }
  }

  if (!initialized || !token) return null

  const tableHeader = (showActions: boolean) => (
    <thead className="bg-gray-50 text-gray-500 text-xs">
      <tr>
        <th className="px-3 py-2 w-10"></th>
        <th className="px-3 py-2 text-left">파일명</th>
        <th className="px-3 py-2 text-left w-14">출처</th>
        <th className="px-3 py-2 text-left w-16">공개</th>
        <th className="px-3 py-2 text-left w-16">크기</th>
        <th className="px-3 py-2 text-left">Alt</th>
        <th className="px-3 py-2 text-left w-24">업로드일</th>
        {showActions && <th className="px-3 py-2 w-28"></th>}
      </tr>
    </thead>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">파일 관리</h2>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={uploadPublic}
              onChange={(e) => setUploadPublic(e.target.checked)}
              className="rounded"
            />
            공용으로 업로드
          </label>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? '업로드 중…' : '파일 업로드'}
          </button>
          <input ref={fileInputRef} type="file" className="hidden" accept="image/*,.pdf,.zip" onChange={handleUpload} />
        </div>
      </div>

      {/* 탭 */}
      <div className="flex gap-1 border-b border-gray-200">
        <button
          onClick={() => setTab('mine')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'mine' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          내 파일
        </button>
        <button
          onClick={() => { setTab('public'); if (pubFiles.length === 0) loadPublicFiles() }}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'public' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          🌐 공용 파일
        </button>
      </div>

      {/* ── 내 파일 탭 ── */}
      {tab === 'mine' && (
        <>
          {myLoading ? (
            <div className="py-12 text-center text-gray-400">로딩 중…</div>
          ) : myFiles.length === 0 ? (
            <div className="py-12 text-center text-gray-400">업로드한 파일이 없습니다.</div>
          ) : (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                {tableHeader(true)}
                <tbody className="divide-y divide-gray-100">
                  {myFiles.map((f) => (
                    <FileRow
                      key={f.idx}
                      file={f}
                      editable={true}
                      onEdit={openEdit}
                      onDelete={setConfirmDelete}
                      onTogglePublic={togglePublic}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination meta={myMeta} page={myPage} onChange={setMyPage} />
        </>
      )}

      {/* ── 공용 파일 탭 ── */}
      {tab === 'public' && (
        <>
          <div className="flex gap-2">
            <input
              type="text"
              value={pubQ}
              onChange={(e) => { setPubQ(e.target.value); setPubPage(1) }}
              placeholder="파일명 검색…"
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          {pubLoading ? (
            <div className="py-12 text-center text-gray-400">로딩 중…</div>
          ) : pubFiles.length === 0 ? (
            <div className="py-12 text-center text-gray-400">공용 파일이 없습니다.</div>
          ) : (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                {tableHeader(false)}
                <tbody className="divide-y divide-gray-100">
                  {pubFiles.map((f) => (
                    <FileRow key={f.idx} file={f} editable={false} onEdit={() => {}} onDelete={() => {}} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination meta={pubMeta} page={pubPage} onChange={setPubPage} />
        </>
      )}

      {/* Alt 수정 모달 */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setEditTarget(null)}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold mb-3">파일 정보 수정</h3>
            <p className="text-sm text-gray-500 mb-3 break-all">{editTarget.original_name}</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Alt 텍스트</label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  placeholder="이미지 대체 텍스트"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editPublic === 1}
                    onChange={(e) => setEditPublic(e.target.checked ? 1 : 0)}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">공용으로 공개 <span className="text-gray-400 text-xs">(다른 사용자가 파일 목록에서 볼 수 있음)</span></span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setEditTarget(null)} className="px-4 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">취소</button>
              <button onClick={saveEdit} disabled={editSaving} className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                {editSaving ? '저장 중…' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmDelete(null)}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold mb-2">파일 삭제</h3>
            <p className="text-sm text-gray-600 mb-4"><strong className="break-all">{confirmDelete.original_name}</strong>을(를) 삭제하시겠습니까?</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50">취소</button>
              <button onClick={doDelete} className="px-4 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700">삭제</button>
            </div>
          </div>
        </div>
      )}

      {/* 사용처 충돌 */}
      {usageConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setUsageConflict(null)}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-semibold text-red-600 mb-2">파일 삭제 불가</h3>
            <p className="text-sm text-gray-600 mb-4">다음 위치에서 이 파일을 사용 중입니다. 참조를 먼저 제거한 후 삭제해주세요.</p>
            <ul className="space-y-2 mb-4">
              {usageConflict.map((u, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className={`mt-0.5 px-1.5 py-0.5 text-xs rounded shrink-0 ${
                    u.type === 'article' ? 'bg-blue-100 text-blue-700' :
                    u.type === 'cms_page' ? 'bg-purple-100 text-purple-700' :
                    'bg-orange-100 text-orange-700'
                  }`}>
                    {u.type === 'article' ? '게시글' : u.type === 'cms_page' ? 'CMS 페이지' : 'CMS 배너'}
                  </span>
                  <span className="text-gray-700">{u.hint}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button onClick={() => setUsageConflict(null)} className="px-4 py-1.5 text-sm bg-gray-700 text-white rounded hover:bg-gray-800">확인</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Pagination({ meta, page, onChange }: { meta: any; page: number; onChange: (p: number) => void }) {
  if (!meta || meta.total <= meta.per_page) return null
  const total = Math.ceil(meta.total / meta.per_page)
  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: total }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`px-3 py-1 text-sm rounded border ${
            p === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:border-blue-400'
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  )
}
