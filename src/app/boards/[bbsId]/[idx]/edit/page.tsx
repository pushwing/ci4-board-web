'use client'

import { useState, useEffect, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { updateArticle, uploadFiles, deleteFile } from '@/lib/clientApi'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import { revalidateArticle } from '@/app/actions'
import TiptapEditor from '@/components/editor/TiptapEditor'

const ACCEPTED = '.jpg,.jpeg,.gif,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.7z,.alz,.rar'

interface ExistingFile {
  idx: number
  original_filename: string
  capacity: number
}

interface Props {
  params: Promise<{ bbsId: string; idx: string }>
}

export default function EditPage({ params }: Props) {
  const { bbsId, idx } = use(params)
  const articleIdx = Number(idx)
  const router = useRouter()
  const { token } = useAuthStore()

  const [title, setTitle] = useState('')
  const [contents, setContents] = useState('')
  const [tags, setTags] = useState('')
  const [bbsIdx, setBbsIdx] = useState(0)
  const [existingFiles, setExistingFiles] = useState<ExistingFile[]>([])
  const [removedFileIds, setRemovedFileIds] = useState<number[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!token) {
      router.replace(`/login?redirect=/boards/${bbsId}/${idx}/edit`)
      return
    }

    fetch(`/api/v1/boards/${bbsId}/articles/${articleIdx}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error()
        const d = json.data
        setTitle(decodeHtml(d.title ?? ''))
        setContents(decodeHtmlContent(d.contents ?? ''))
        setTags((d.tags ?? []).map((t: { tag: string }) => decodeHtml(t.tag)).join(', '))
        setBbsIdx(Number(d.bbs_idx ?? 0))
        setExistingFiles(d.files ?? [])
      })
      .catch(() => setError('게시글을 불러오지 못했습니다.'))
      .finally(() => setLoading(false))
  }, [token, bbsId, idx, articleIdx, router])

  if (!token) return null

  const existingCount = existingFiles.filter((f) => !removedFileIds.includes(f.idx)).length
  const totalFileCount = existingCount + newFiles.length

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return
    // FileList를 즉시 배열로 변환 — input.value='' 이후 FileList가 무효화될 수 있음
    const selected = Array.from(incoming)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setNewFiles((prev) => {
      const next = [...prev]
      // next.length already includes prior newFiles — compare against existingCount only
      selected.forEach((f) => {
        if (existingCount + next.length < 5 && !next.find((x) => x.name === f.name && x.size === f.size)) {
          next.push(f)
        }
      })
      return next
    })
  }

  const markRemove = (fileIdx: number) => setRemovedFileIds((prev) => [...prev, fileIdx])
  const removeNew = (i: number) => setNewFiles((prev) => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('제목을 입력해주세요.'); return }
    const stripped = contents.replace(/<[^>]*>/g, '').trim()
    if (!stripped) { setError('내용을 입력해주세요.'); return }

    if (!bbsIdx) { setError('게시판 정보를 불러오지 못했습니다. 페이지를 새로고침해주세요.'); return }

    setError('')
    setSubmitting(true)
    try {
      const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean)
      await updateArticle(bbsId, articleIdx, { title, contents, tags: tagList })

      if (removedFileIds.length > 0) {
        await Promise.all(removedFileIds.map((fIdx) => deleteFile(fIdx)))
      }
      if (newFiles.length > 0) {
        await uploadFiles(bbsIdx, articleIdx, newFiles)
      }

      await revalidateArticle(bbsId, articleIdx)
      router.push(`/boards/${bbsId}/${articleIdx}`)
    } catch (err: any) {
      const msg = err?.message ?? '수정에 실패했습니다.'
      if (err?.message?.includes('토큰') || err?.status === 401) {
        router.push(`/login?redirect=/boards/${bbsId}/${articleIdx}/edit`)
        return
      }
      setError(msg)
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">게시글 수정</h1>
        <Link href={`/boards/${bbsId}/${idx}`} className="text-sm text-gray-500 hover:text-gray-700">
          ← 본문
        </Link>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
          불러오는 중...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목"
            className="w-full bg-white text-gray-900 border border-gray-300 rounded px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-blue-400"
          />

          <TiptapEditor value={contents} onChange={setContents} minHeight={400} />

          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="태그 (쉼표로 구분: 태그1, 태그2)"
            className="w-full bg-white text-gray-700 border border-gray-300 rounded px-4 py-2 text-sm focus:outline-none focus:border-blue-400"
          />

          {/* 첨부파일 */}
          <div className="border border-gray-300 rounded px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">첨부파일 (최대 5개, 개당 2MB)</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={totalFileCount >= 5}
                className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                + 파일 추가
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED}
              multiple
              className="hidden"
              onChange={(e) => addFiles(e.target.files)}
            />

            {existingFiles.filter((f) => !removedFileIds.includes(f.idx)).map((f) => (
              <div key={f.idx} className="flex items-center justify-between text-xs text-gray-700">
                <span className="truncate">📎 {f.original_filename} <span className="text-gray-400">({(f.capacity / 1024).toFixed(0)}KB)</span></span>
                <button type="button" onClick={() => markRemove(f.idx)} className="ml-2 text-red-400 hover:text-red-600 shrink-0">✕</button>
              </div>
            ))}

            {newFiles.map((f, i) => (
              <div key={i} className="flex items-center justify-between text-xs text-blue-700">
                <span className="truncate">📎 {f.name} <span className="text-gray-400">({(f.size / 1024).toFixed(0)}KB)</span> <span className="text-blue-400">새 파일</span></span>
                <button type="button" onClick={() => removeNew(i)} className="ml-2 text-red-400 hover:text-red-600 shrink-0">✕</button>
              </div>
            ))}
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex justify-end gap-2">
            <Link
              href={`/boards/${bbsId}/${idx}`}
              className="px-5 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:border-gray-400"
            >
              취소
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '수정 중...' : '수정 완료'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
