'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { useAuthStore } from '@/store/auth'
import { getMessage, deleteMessage } from '@/lib/clientApi'

interface MessageDetail {
  idx: number
  title: string | null
  contents: string
  sender_user_id: string
  sender_nickname: string
  receiver_user_id: string
  receiver_nickname: string
  is_read: number
  is_sender: boolean
  timestamp_send: number
}

export default function MessagePage({ params }: { params: Promise<{ idx: string }> }) {
  const { idx } = use(params)
  const router = useRouter()
  const { token, initialized, initFromStorage } = useAuthStore()
  const [msg, setMsg] = useState<MessageDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (!initialized) initFromStorage() }, [initialized, initFromStorage])

  useEffect(() => {
    if (!initialized) return
    if (!token) { router.replace('/login?redirect=/messages/inbox'); return }
    getMessage(Number(idx))
      .then((r: any) => setMsg(r.data))
      .catch(() => router.replace('/messages/inbox'))
      .finally(() => setLoading(false))
  }, [token, initialized, idx, router])

  const handleDelete = async () => {
    if (!confirm('삭제하시겠습니까?')) return
    await deleteMessage(Number(idx))
    router.push('/messages/inbox')
  }

  if (!initialized || !token || loading) {
    return <p className="text-center text-gray-400 text-sm py-16">불러오는 중...</p>
  }
  if (!msg) return null

  const backHref = msg.is_sender ? '/messages/sent' : '/messages/inbox'

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <Link href={backHref} className="text-sm text-gray-500 hover:text-gray-700">← 목록</Link>
        <div className="flex gap-2">
          {!msg.is_sender && (
            <Link
              href={`/messages/write?to=${encodeURIComponent(msg.sender_user_id)}`}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded text-gray-600 hover:border-blue-400"
            >
              답장
            </Link>
          )}
          <button
            onClick={handleDelete}
            className="px-3 py-1.5 text-sm border border-red-200 rounded text-red-500 hover:border-red-400"
          >
            삭제
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100 space-y-1">
          <h1 className="font-semibold text-gray-900">{msg.title || '(제목 없음)'}</h1>
          <div className="flex gap-4 text-xs text-gray-400">
            <span>보낸이: <span className="text-gray-600">{msg.sender_nickname}</span></span>
            <span>받는이: <span className="text-gray-600">{msg.receiver_nickname}</span></span>
            <span>{dayjs.unix(msg.timestamp_send).format('YYYY-MM-DD HH:mm')}</span>
          </div>
        </div>
        <div className="px-6 py-5 text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
          {msg.contents}
        </div>
      </div>
    </div>
  )
}
