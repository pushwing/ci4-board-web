'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { getMe, updateProfile } from '@/lib/clientApi'

interface Me {
  idx: number
  user_id: string
  nickname: string
  email: string
}

export default function ProfilePage() {
  const router = useRouter()
  const { token, groupIdx, initialized, initFromStorage, setAuth } = useAuthStore()

  const [me, setMe] = useState<Me | null>(null)
  const [form, setForm] = useState({ current_password: '', nickname: '', email: '', new_password: '', new_password2: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (!initialized) initFromStorage() }, [initialized, initFromStorage])

  useEffect(() => {
    if (!initialized) return
    if (!token) { router.replace('/login?redirect=/profile'); return }
    getMe()
      .then((r: any) => {
        setMe(r.data)
        setForm((f) => ({ ...f, nickname: r.data.nickname, email: r.data.email }))
      })
      .catch(() => router.replace('/'))
      .finally(() => setLoading(false))
  }, [token, initialized, router])

  if (!initialized || !token || loading) {
    return <p className="text-center text-gray-400 text-sm py-16">불러오는 중...</p>
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (form.new_password && form.new_password !== form.new_password2) {
      setError('새 비밀번호가 일치하지 않습니다.')
      return
    }
    setSubmitting(true)
    try {
      await updateProfile({
        current_password: form.current_password,
        nickname:         form.nickname,
        email:            form.email,
        new_password:     form.new_password || undefined,
        new_password2:    form.new_password2 || undefined,
      })
      // 닉네임 변경 시 store 동기화
      if (me && form.nickname !== me.nickname) {
        setAuth(token, localStorage.getItem('user_refresh_token') ?? '', me.idx, form.nickname, groupIdx ?? 0)
      }
      setSuccess('정보가 수정되었습니다.')
      setForm((f) => ({ ...f, current_password: '', new_password: '', new_password2: '' }))
    } catch (err: any) {
      setError(err?.message ?? '수정에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-lg font-bold text-gray-900">정보수정</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">

        {/* 읽기 전용 */}
        <div className="flex items-center px-4 py-3 gap-3">
          <label className="text-sm text-gray-500 w-24 shrink-0">아이디</label>
          <span className="text-sm text-gray-400">{me?.user_id}</span>
        </div>

        {/* 수정 가능 */}
        {([
          { key: 'nickname', label: '닉네임', type: 'text', required: true },
          { key: 'email',    label: '이메일', type: 'email', required: true },
        ] as const).map(({ key, label, type, required }) => (
          <div key={key} className="flex items-center px-4 py-3 gap-3">
            <label className="text-sm text-gray-500 w-24 shrink-0">{label}</label>
            <input
              type={type}
              value={form[key]}
              onChange={set(key)}
              required={required}
              className="flex-1 text-sm border-b border-gray-200 focus:outline-none focus:border-blue-400 pb-0.5"
            />
          </div>
        ))}

        <div className="px-4 py-3">
          <p className="text-xs text-gray-400 mb-2">비밀번호 변경 (변경하지 않으려면 비워두세요)</p>
          {([
            { key: 'current_password' as const, label: '현재 비밀번호', required: true },
            { key: 'new_password'     as const, label: '새 비밀번호',   required: false },
            { key: 'new_password2'    as const, label: '새 비밀번호 확인', required: false },
          ]).map(({ key, label, required }) => (
            <div key={key} className="flex items-center gap-3 mb-2">
              <label className="text-sm text-gray-500 w-32 shrink-0">{label}</label>
              <input
                type="password"
                value={form[key]}
                onChange={set(key)}
                required={required}
                className="flex-1 text-sm border-b border-gray-200 focus:outline-none focus:border-blue-400 pb-0.5"
              />
            </div>
          ))}
        </div>

        {error   && <p className="px-4 py-2 text-xs text-red-500">{error}</p>}
        {success && <p className="px-4 py-2 text-xs text-green-600">{success}</p>}

        <div className="flex justify-end px-4 py-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? '저장 중...' : '저장'}
          </button>
        </div>
      </form>
    </div>
  )
}
