'use client'

import { useState, useEffect, use, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { createArticle, uploadFiles } from '@/lib/clientApi'
import { revalidateArticle } from '@/app/actions'
import TiptapEditor from '@/components/editor/TiptapEditor'

const ACCEPTED = '.jpg,.jpeg,.gif,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.7z,.alz,.rar'

interface Props {
  params: Promise<{ bbsId: string }>
}

export default function WritePage({ params }: Props) {
  const { bbsId } = use(params)
  const router = useRouter()
  const { token } = useAuthStore()

  const [title, setTitle] = useState('')
  const [contents, setContents] = useState('')
  const [tags, setTags] = useState('')
  const [bbsIdx, setBbsIdx] = useState(0)
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!token) {
      router.replace(`/login?redirect=/boards/${bbsId}/write`)
      return
    }
    // 게시판 idx 미리 조회 (파일 업로드 시 필요)
    fetch(`/api/v1/boards/${bbsId}`)
      .then((r) => r.json())
      .then((json) => { if (json.success) setBbsIdx(Number(json.data?.idx ?? 0)) })
      .catch(() => {})
  }, [token, bbsId, router])

  if (!token) return null

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return
    const selected = Array.from(incoming)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setFiles((prev) => {
      const next = [...prev]
      selected.forEach((f) => {
        if (next.length < 5 && !next.find((x) => x.name === f.name && x.size === f.size)) {
          next.push(f)
        }
      })
      return next
    })
  }

  const removeFile = (i: number) => setFiles((prev) => prev.filter((_, idx) => idx !== i))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('제목을 입력해주세요.'); return }
    const stripped = contents.replace(/<[^>]*>/g, '').trim()
    if (!stripped) { setError('내용을 입력해주세요.'); return }

    setError('')
    setSubmitting(true)
    try {
      const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean)
      const res = await createArticle(bbsId, { title, contents, tags: tagList })
      const articleIdx = res.data.idx

      if (files.length > 0 && bbsIdx) {
        await uploadFiles(bbsIdx, articleIdx, files)
        await revalidateArticle(bbsId, articleIdx)
      }

      router.push(`/boards/${bbsId}/${articleIdx}`)
    } catch (err: any) {
      if (err?.message?.includes('토큰') || err?.status === 401) {
        router.push(`/login?redirect=/boards/${bbsId}/write`)
        return
      }
      setError(err?.message ?? '게시글 작성에 실패했습니다.')
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">글쓰기</h1>
        <Link href={`/boards/${bbsId}`} className="text-sm text-gray-500 hover:text-gray-700">
          ← 목록
        </Link>
      </div>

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
              disabled={files.length >= 5}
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
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between text-xs text-gray-700">
              <span className="truncate">📎 {f.name} <span className="text-gray-400">({(f.size / 1024).toFixed(0)}KB)</span></span>
              <button type="button" onClick={() => removeFile(i)} className="ml-2 text-red-400 hover:text-red-600 shrink-0">✕</button>
            </div>
          ))}
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <div className="flex justify-end gap-2">
          <Link
            href={`/boards/${bbsId}`}
            className="px-5 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:border-gray-400"
          >
            취소
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? '등록 중...' : '등록'}
          </button>
        </div>
      </form>
    </div>
  )
}
