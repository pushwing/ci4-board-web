'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { updateArticle } from '@/lib/clientApi'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import { revalidateArticle } from '@/app/actions'
import TiptapEditor from '@/components/editor/TiptapEditor'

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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      router.replace(`/login?redirect=/boards/${bbsId}/${idx}/edit`)
      return
    }

    // 기존 게시글 데이터 로드
    fetch(`/api/v1/boards/${bbsId}/articles/${articleIdx}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error()
        const d = json.data
        setTitle(decodeHtml(d.title ?? ''))
        setContents(decodeHtmlContent(d.contents ?? ''))
        setTags((d.tags ?? []).map((t: { tag: string }) => decodeHtml(t.tag)).join(', '))
      })
      .catch(() => setError('게시글을 불러오지 못했습니다.'))
      .finally(() => setLoading(false))
  }, [token, bbsId, idx, articleIdx, router])

  if (!token) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('제목을 입력해주세요.'); return }
    const stripped = contents.replace(/<[^>]*>/g, '').trim()
    if (!stripped) { setError('내용을 입력해주세요.'); return }

    setError('')
    setSubmitting(true)
    try {
      const tagList = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      await updateArticle(bbsId, articleIdx, { title, contents, tags: tagList })
      await revalidateArticle(bbsId, articleIdx)   // Next.js 캐시 즉시 무효화
      router.push(`/boards/${bbsId}/${articleIdx}`)
    } catch (err: any) {
      setError(err?.message ?? '수정에 실패했습니다.')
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
