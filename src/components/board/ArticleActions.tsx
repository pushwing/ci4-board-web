'use client'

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
  const { token, userIdx } = useAuthStore()

  // 본인 글이 아니면 렌더하지 않음
  if (!token || userIdx !== authorIdx) return null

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
        className="text-sm text-gray-600 border border-gray-300 rounded px-4 py-1.5 hover:border-blue-400"
      >
        수정
      </Link>
      <button
        onClick={handleDelete}
        className="text-sm text-red-500 border border-red-200 rounded px-4 py-1.5 hover:border-red-400"
      >
        삭제
      </button>
    </div>
  )
}
