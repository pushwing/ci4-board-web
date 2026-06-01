'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { useAuthStore } from '@/store/auth'
import { createComment, updateComment, deleteComment } from '@/lib/clientApi'
import { decodeHtml, decodeHtmlContent } from '@/lib/decodeHtml'
import type { Comment } from '@/types'

interface Props {
  bbsId: string
  articleIdx: number
  initialComments: Comment[]
  myUserIdx?: number   // 게시글 작성자 idx (사용 안 함 — 본인 댓글 판별은 auth store로)
}

export default function CommentsSection({ bbsId, articleIdx, initialComments }: Props) {
  const router = useRouter()
  const { token, userIdx, nickname, initialized, initFromStorage } = useAuthStore()

  const [comments, setComments]     = useState<Comment[]>(initialComments)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [editText, setEditText]     = useState('')
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')
  const [mounted, setMounted]       = useState(false)

  useEffect(() => {
    if (!initialized) initFromStorage()
    setMounted(true)
  }, [initialized, initFromStorage])

  // ── 댓글 작성 ───────────────────────────────────────────────────────────

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmitting(true)
    setError('')
    try {
      const res = await createComment(bbsId, articleIdx, newComment.trim()) as any

      // 서버 응답을 기다리지 않고 즉시 로컬 상태에 추가
      const optimistic: Comment = {
        idx:               res?.data?.idx ?? Date.now(),
        user_idx:          userIdx!,
        nickname:          nickname ?? '나',
        comment:           newComment.trim(),
        timestamp_insert:  Math.floor(Date.now() / 1000),
      }
      setComments((prev) => [...prev, optimistic])
      setNewComment('')

      // 헤더의 댓글 수를 갱신하기 위해 서버 컴포넌트도 refresh
      router.refresh()
    } catch (err: any) {
      setError(err?.message ?? '댓글 작성에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── 댓글 수정 ───────────────────────────────────────────────────────────

  const startEdit = (c: Comment) => {
    setEditingIdx(c.idx)
    setEditText(c.comment)
  }

  const cancelEdit = () => {
    setEditingIdx(null)
    setEditText('')
  }

  const handleUpdate = async (cIdx: number) => {
    if (!editText.trim()) return
    setSubmitting(true)
    try {
      await updateComment(bbsId, articleIdx, cIdx, editText.trim())
      setComments((prev) =>
        prev.map((c) => c.idx === cIdx ? { ...c, comment: editText.trim() } : c)
      )
      setEditingIdx(null)
    } catch (err: any) {
      setError(err?.message ?? '수정에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── 댓글 삭제 ───────────────────────────────────────────────────────────

  const handleDelete = async (cIdx: number) => {
    if (!confirm('댓글을 삭제하시겠습니까?')) return
    try {
      await deleteComment(bbsId, articleIdx, cIdx)
      setComments((prev) => prev.filter((c) => c.idx !== cIdx))
      router.refresh()
    } catch (err: any) {
      alert(err?.message ?? '삭제에 실패했습니다.')
    }
  }

  // ── 렌더 ────────────────────────────────────────────────────────────────

  return (
    <section className="bg-white rounded-lg border border-gray-200">
      <h2 className="px-4 py-3 text-sm font-semibold text-gray-700 border-b border-gray-100">
        댓글 {comments.length}
      </h2>

      {comments.length === 0 ? (
        <p className="px-4 py-6 text-xs text-gray-300 text-center">첫 번째 댓글을 작성해보세요.</p>
      ) : (
        <ul className="flex flex-col gap-2 p-3">
          {comments.map((c) => {
            const isMine   = mounted && !!token && !!userIdx && Number(userIdx) === Number(c.user_idx)
            const isEditing = editingIdx === c.idx

            return (
              <li key={c.idx} className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-gray-800">{decodeHtml(c.nickname)}</span>
                    <span className="text-gray-400">{dayjs.unix(c.timestamp_insert).format('YYYY-MM-DD HH:mm')}</span>
                  </div>
                  {isMine && !isEditing && (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => startEdit(c)}
                        className="text-xs text-gray-400 hover:text-blue-500 transition-colors"
                      >
                        수정
                      </button>
                      <span className="text-gray-200">|</span>
                      <button
                        onClick={() => handleDelete(c.idx)}
                        className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                      >
                        삭제
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-400 resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={cancelEdit}
                        className="px-3 py-1 text-xs border border-gray-300 rounded text-gray-600 hover:border-gray-400"
                      >
                        취소
                      </button>
                      <button
                        onClick={() => handleUpdate(c.idx)}
                        disabled={submitting}
                        className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        저장
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="text-sm text-gray-800 whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: decodeHtmlContent(c.comment) }}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      {/* 댓글 작성 */}
      {mounted && token ? (
        <form onSubmit={handleCreate} className="border-t border-gray-100 px-4 py-3">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="댓글을 입력하세요."
            rows={3}
            className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-400 resize-none mb-2"
          />
          {error && <p className="text-xs text-red-500 mb-2">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? '등록 중...' : '댓글 등록'}
            </button>
          </div>
        </form>
      ) : mounted ? (
        <div className="border-t border-gray-100 px-4 py-3 text-center text-xs text-gray-400">
          댓글을 작성하려면{' '}
          <a href="/login" className="text-blue-500 hover:underline">로그인</a>
          이 필요합니다.
        </div>
      ) : null}
    </section>
  )
}
