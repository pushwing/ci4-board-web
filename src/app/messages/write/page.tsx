'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { sendMessage } from '@/lib/clientApi'

function WriteForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { token, initialized, initFromStorage } = useAuthStore()

  const [to, setTo] = useState(searchParams.get('to') ?? '')
  const [title, setTitle] = useState('')
  const [contents, setContents] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (!initialized) initFromStorage() }, [initialized, initFromStorage])
  useEffect(() => {
    if (initialized && !token) router.replace('/login?redirect=/messages/write')
  }, [initialized, token, router])

  if (!initialized || !token) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!to.trim()) { setError('받는 사람을 입력해주세요.'); return }
    if (!contents.trim()) { setError('내용을 입력해주세요.'); return }
    setError('')
    setSubmitting(true)
    try {
      await sendMessage(to.trim(), title.trim(), contents.trim())
      router.push('/messages/sent')
    } catch (err: any) {
      setError(err?.message ?? '쪽지 전송에 실패했습니다.')
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">쪽지 보내기</h1>
        <Link href="/messages/inbox" className="text-sm text-gray-500 hover:text-gray-700">← 쪽지함</Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        <div className="flex items-center px-4 py-3 gap-3">
          <label className="text-sm text-gray-500 w-16 shrink-0">받는 이</label>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="아이디 또는 닉네임"
            className="flex-1 text-sm focus:outline-none"
          />
        </div>
        <div className="flex items-center px-4 py-3 gap-3">
          <label className="text-sm text-gray-500 w-16 shrink-0">제목</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="(선택)"
            className="flex-1 text-sm focus:outline-none"
          />
        </div>
        <div className="px-4 py-3">
          <textarea
            value={contents}
            onChange={(e) => setContents(e.target.value)}
            placeholder="내용을 입력하세요."
            rows={8}
            className="w-full text-sm focus:outline-none resize-none"
          />
        </div>
        {error && <p className="px-4 py-2 text-xs text-red-500">{error}</p>}
        <div className="flex justify-end gap-2 px-4 py-3">
          <Link href="/messages/inbox" className="px-5 py-2 text-sm border border-gray-300 rounded text-gray-600 hover:border-gray-400">취소</Link>
          <button type="submit" disabled={submitting} className="px-5 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
            {submitting ? '전송 중...' : '전송'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function WriteMessagePage() {
  return <Suspense><WriteForm /></Suspense>
}
