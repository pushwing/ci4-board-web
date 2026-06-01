'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { createArticle } from '@/lib/clientApi'
import TiptapEditor from '@/components/editor/TiptapEditor'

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
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!token) {
      router.replace(`/login?redirect=/boards/${bbsId}/write`)
    }
  }, [token, bbsId, router])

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

      const res = await createArticle(bbsId, { title, contents, tags: tagList })
      router.push(`/boards/${bbsId}/${res.data.idx}`)
    } catch (err: any) {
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
