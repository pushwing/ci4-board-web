'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { deleteArticle } from '@/lib/clientApi'

interface Props {
  bbsId: string
  idx: number
  authorIdx: number
}

export default function ArticleActions({ bbsId, idx, authorIdx }: Props) {
  const router = useRouter()
  const { token, userIdx, initialized, initFromStorage } = useAuthStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (!initialized) initFromStorage()
    setMounted(true)
  }, [initialized, initFromStorage])

  // SSR 및 hydration 불일치 방지 — 마운트 전에는 아무것도 렌더하지 않음
  if (!mounted || !initialized) return null

  // 비로그인이거나 본인 글이 아니면 렌더하지 않음
  // Number()로 강제 변환 — CI4 MySQLi가 정수를 문자열로 반환하는 경우 대비
  if (!token || Number(userIdx) !== Number(authorIdx)) return null

  const handleDelete = async () => {
    if (!confirm('정말 삭제하시겠습니까?')) return
    try {
      await deleteArticle(bbsId, idx)
      router.push(`/boards/${bbsId}`)
      router.refresh()
    } catch {
      alert('삭제에 실패했습니다.')
    }
  }

  return (
    <div className="flex gap-2">
      <Link
        href={`/boards/${bbsId}/${idx}/edit`}
        className="text-sm text-gray-600 border border-gray-300 rounded px-4 py-1.5 hover:border-blue-400 transition-colors"
      >
        수정
      </Link>
      <button
        onClick={handleDelete}
        className="text-sm text-red-500 border border-red-200 rounded px-4 py-1.5 hover:border-red-400 transition-colors"
      >
        삭제
      </button>
    </div>
  )
}
