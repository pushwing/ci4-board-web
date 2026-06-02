'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { useAuthStore } from '@/store/auth'
import { getInbox, deleteMessage } from '@/lib/clientApi'

interface Message {
  idx: number
  title: string | null
  contents: string
  sender_user_id: string
  sender_nickname: string
  is_read: number
  timestamp_send: number
}

const displayTitle = (m: Message) =>
  m.title?.trim() || m.contents?.replace(/<[^>]*>/g, '').trim().slice(0, 15) || '(내용 없음)'

export default function InboxPage() {
  const router = useRouter()
  const { token, initialized, initFromStorage } = useAuthStore()
  const [messages, setMessages] = useState<Message[]>([])
  const [meta, setMeta] = useState<any>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (!initialized) initFromStorage() }, [initialized, initFromStorage])

  useEffect(() => {
    if (!initialized) return
    if (!token) { router.replace('/login?redirect=/messages/inbox'); return }
    setLoading(true)
    getInbox(page)
      .then((r: any) => { setMessages(r.data ?? []); setMeta(r.meta) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token, initialized, page, router])

  const handleDelete = async (idx: number) => {
    if (!confirm('삭제하시겠습니까?')) return
    await deleteMessage(idx)
    setMessages((prev) => prev.filter((m) => m.idx !== idx))
  }

  if (!initialized || !token) return null

  return (
    <div className="space-y-4">
      {/* 탭 */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <span className="px-4 py-1.5 text-sm font-medium bg-blue-600 text-white rounded">받은 쪽지</span>
          <Link href="/messages/sent" className="px-4 py-1.5 text-sm text-gray-600 border border-gray-300 rounded hover:border-blue-400">보낸 쪽지</Link>
        </div>
        <Link href="/messages/write" className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">쪽지 보내기</Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        {loading ? (
          <p className="p-8 text-center text-gray-400 text-sm">불러오는 중...</p>
        ) : messages.length === 0 ? (
          <p className="p-8 text-center text-gray-400 text-sm">받은 쪽지가 없습니다.</p>
        ) : (
          messages.map((m) => (
            <div key={m.idx} className="flex items-center gap-3 px-4 py-3">
              {m.is_read === 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
              )}
              <Link
                href={`/messages/${m.idx}`}
                className={`flex-1 text-sm truncate hover:text-blue-600 ${m.is_read === 0 ? 'font-semibold text-gray-900' : 'text-gray-700'}`}
              >
                {displayTitle(m)}
              </Link>
              <span className="text-xs text-gray-400 shrink-0">{m.sender_nickname}</span>
              <span className="text-xs text-gray-300 shrink-0">{dayjs.unix(m.timestamp_send).format('MM-DD HH:mm')}</span>
              <button
                onClick={() => handleDelete(m.idx)}
                className="text-xs text-gray-300 hover:text-red-400 shrink-0"
              >✕</button>
            </div>
          ))
        )}
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex justify-center gap-1">
          {Array.from({ length: meta.last_page }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3 py-1 text-sm rounded border ${p === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 text-gray-600 hover:border-blue-400'}`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
